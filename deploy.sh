#!/usr/bin/env bash
# ==============================================================
# Poker Tools デプロイ / ローカル起動スクリプト
#
# Usage:
#   ./deploy.sh local        # Docker でローカル起動（ポート 8080）
#   ./deploy.sh dev          # 開発環境へデプロイ
#   ./deploy.sh prod         # 本番環境へデプロイ（未コミットの変更があると中断）
#
# 前提条件:
#   - Docker が起動済み
#   - Node.js / npm がインストール済み（Tailwind CSS のビルド用）
#   - AWS CLI がインストール・設定済み（dev/prod のみ）
#   - SAM CLI がインストール済み（dev/prod のみ）
# ==============================================================

set -euo pipefail

# ── 引数チェック ────────────────────────────────────────────────
ENV="${1:-}"
SKIP_TESTS=false

# オプション解析（--skip-tests）
for arg in "$@"; do
    if [[ "$arg" == "--skip-tests" ]]; then
        SKIP_TESTS=true
    fi
done

if [[ "$ENV" != "local" && "$ENV" != "dev" && "$ENV" != "prod" ]]; then
    echo "Error: 環境を指定してください。"
    echo ""
    echo "Usage: $0 <local|dev|prod> [--skip-tests]"
    echo "  例:  $0 local"
    echo "  例:  $0 dev"
    echo "  例:  $0 dev --skip-tests"
    echo "  例:  $0 prod"
    exit 1
fi

# ── 本番デプロイの前提条件 ───────────────────────────────────────
if [[ "$ENV" == "prod" && "$SKIP_TESTS" == "true" ]]; then
    echo "Error: 本番環境では --skip-tests を使用できません。"
    exit 1
fi

# ── CSS ビルド・コードチェック ───────────────────────────────────
# ソースの自動整形は行わない（意図しない変更がデプロイに混入するのを防ぐ）
echo "======================================================"
echo "  CSS ビルド・コードチェック"
echo "======================================================"
echo ""
echo "[0/2] Tailwind CSS をビルド..."
npm ci --no-audit --no-fund
npm run build:css
echo "      OK"
echo ""

# コミット済みの内容だけを本番へ出す（CSS の再ビルド漏れもここで検出する）
if [[ "$ENV" == "prod" && -n "$(git status --porcelain)" ]]; then
    echo "Error: 未コミットの変更があります。コミットしてから本番へデプロイしてください。"
    git status --short
    exit 1
fi

echo "[0/2] isort & black & flake8 でチェック..."
poetry run isort --check-only .
poetry run black --check .
poetry run flake8 .
echo "      OK"
echo ""
if [[ "$SKIP_TESTS" == "true" ]]; then
    echo "[0/2] pytest をスキップ（--skip-tests）"
else
    echo "[0/2] pytest を実行..."
    poetry run pytest
    echo "      OK"
fi
echo ""

# ── ローカル起動 ─────────────────────────────────────────────────
if [[ "$ENV" == "local" ]]; then
    IMAGE_NAME="poker-tools-local"
    PORT=8080

    echo "======================================================"
    echo "  ローカル起動モード"
    echo "  イメージ名 : ${IMAGE_NAME}"
    echo "  URL        : http://localhost:${PORT}"
    echo "======================================================"
    echo ""
    echo "[1/2] Docker イメージをビルド..."
    docker build -t "${IMAGE_NAME}" .

    echo ""
    echo "[2/2] コンテナを起動..."
    echo "      停止するには Ctrl+C を押してください。"
    echo ""
    # --rm: 停止時にコンテナを自動削除
    docker run --rm -p "${PORT}:${PORT}" "${IMAGE_NAME}"
    exit 0
fi

# ── 設定（dev / prod 共通）──────────────────────────────────────
REGION="${AWS_DEFAULT_REGION:-ap-northeast-1}"
STACK_NAME="poker-tools-${ENV}"
ECR_REPO_NAME="poker-tools-${ENV}"

# AWS アカウント ID を取得
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ECR_URI="${AWS_ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com/${ECR_REPO_NAME}"

# ── ヘッダー表示 ────────────────────────────────────────────────
echo "======================================================"
echo "  デプロイ先  : ${ENV}"
echo "  スタック名  : ${STACK_NAME}"
echo "  リージョン  : ${REGION}"
echo "  ECR URI     : ${ECR_URI}"
echo "======================================================"

# ── 本番環境の確認プロンプト ────────────────────────────────────
if [[ "$ENV" == "prod" ]]; then
    echo ""
    echo "警告: 本番環境へのデプロイです。"
    read -rp "続行しますか？ (yes/N): " CONFIRM
    if [[ "$CONFIRM" != "yes" ]]; then
        echo "デプロイをキャンセルしました。"
        exit 0
    fi
fi

# ── Step 1: ECR リポジトリの確認・作成 ──────────────────────────
echo ""
echo "[1/4] ECR リポジトリの確認・作成..."

aws ecr describe-repositories \
    --repository-names "${ECR_REPO_NAME}" \
    --region "${REGION}" \
    --output text > /dev/null 2>&1 \
|| \
aws ecr create-repository \
    --repository-name "${ECR_REPO_NAME}" \
    --region "${REGION}" \
    --image-scanning-configuration scanOnPush=true \
    --output text > /dev/null

echo "      OK: ${ECR_REPO_NAME}"

# ── Step 2: ECR へログイン ───────────────────────────────────────
echo ""
echo "[2/4] ECR へログイン..."

aws ecr get-login-password --region "${REGION}" | \
    docker login \
        --username AWS \
        --password-stdin \
        "${AWS_ACCOUNT_ID}.dkr.ecr.${REGION}.amazonaws.com"

# ── Step 3: SAM ビルド（Docker イメージのビルド）────────────────
echo ""
echo "[3/4] SAM ビルド..."

sam build

# ── Step 4: SAM デプロイ ────────────────────────────────────────
echo ""
echo "[4/4] SAM デプロイ (${ENV})..."
# prod は samconfig.toml の confirm_changeset=true によりチェンジセット確認あり

sam deploy \
    --config-env "${ENV}" \
    --image-repositories "PokerToolsFunction=${ECR_URI}" \
    --no-fail-on-empty-changeset

# ── 完了メッセージ ───────────────────────────────────────────────
echo ""
echo "======================================================"
echo "  デプロイ完了: ${STACK_NAME}"

# API エンドポイントを出力
API_URL=$(aws cloudformation describe-stacks \
    --stack-name "${STACK_NAME}" \
    --region "${REGION}" \
    --query "Stacks[0].Outputs[?OutputKey=='ApiEndpoint'].OutputValue" \
    --output text 2>/dev/null || echo "(取得できませんでした)")

echo "  API URL: ${API_URL}"
echo "======================================================"

# ── ウォームアップ ───────────────────────────────────────────────
# デプロイ直後のコールドスタートを防ぐため、Lambdaを即時呼び出す
FUNCTION_NAME="poker-tools-${ENV}"
echo ""
echo "Lambda をウォームアップ中: ${FUNCTION_NAME}..."

aws lambda invoke \
    --function-name "${FUNCTION_NAME}" \
    --region "${REGION}" \
    --payload '{"version":"1.0","resource":"/","path":"/","httpMethod":"GET","headers":{},"queryStringParameters":null,"body":null,"isBase64Encoded":false}' \
    --cli-binary-format raw-in-base64-out \
    /dev/null > /dev/null

echo "      OK"
