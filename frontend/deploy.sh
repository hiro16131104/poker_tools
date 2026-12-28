#!/usr/bin/env bash
# ==============================================================
# ポカツール（React 版）デプロイスクリプト
#
# Usage:
#   ./deploy.sh dev     # 開発環境へデプロイ
#   ./deploy.sh prod    # 本番環境へデプロイ（production にない版や、未コミットの変更があると中断）
#
# 以前の版に戻すときは、そのコミットをチェックアウトして再実行する。
#
# 前提条件: Node.js（.node-version の版）、AWS CLI（設定済み）
# ==============================================================

set -euo pipefail
cd "$(dirname "$0")"

ENV="${1:-}"
case "$ENV" in
    dev)
        DOMAIN="poker-tools-dev.hirohiro-web-app.net"
        BUILD_MODE="dev" # DEV バッジと noindex を付ける
        ;;
    prod)
        DOMAIN="poker-tools.hirohiro-web-app.net"
        BUILD_MODE="production"
        ;;
    *)
        echo "Usage: $0 <dev|prod>" >&2
        exit 1
        ;;
esac

REGION="ap-northeast-1"
CERT_REGION="us-east-1" # CloudFront の証明書を置けるのは us-east-1 だけ
CERT_STACK="poker-tools-certificate-${ENV}"
SITE_STACK="poker-tools-site-${ENV}"

# コミット済みの内容だけを本番へ出す
if [[ "$ENV" == "prod" && -n "$(git status --porcelain)" ]]; then
    echo "Error: 未コミットの変更があります。コミットしてから本番へデプロイしてください。" >&2
    git status --short >&2
    exit 1
fi

# production にマージ済みの版だけを本番へ出す（以前の版に戻すときも、この条件を満たす）
if [[ "$ENV" == "prod" ]] && ! git merge-base --is-ancestor HEAD refs/heads/production; then
    echo "Error: このコミットは production ブランチに含まれていません。マージしてから本番へデプロイしてください。" >&2
    exit 1
fi

# スタックの出力値を取得する: stack_output <リージョン> <スタック名> <出力名>
stack_output() {
    aws cloudformation describe-stacks \
        --region "$1" \
        --stack-name "$2" \
        --query "Stacks[0].Outputs[?OutputKey=='$3'].OutputValue" \
        --output text
}

echo "[1/4] テスト・ビルド (${ENV})"
npm ci --no-audit --no-fund
npm test
npm run build -- --mode "$BUILD_MODE"

ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
echo ""
echo "  デプロイ先     : ${ENV} (https://${DOMAIN})"
echo "  AWS アカウント : ${ACCOUNT_ID}"
if [[ "$ENV" == "prod" ]]; then
    read -rp "本番環境へデプロイします。続行しますか？ (yes/N): " CONFIRM
    if [[ "$CONFIRM" != "yes" ]]; then
        echo "デプロイをキャンセルしました。"
        exit 0
    fi
fi

echo ""
echo "[2/4] 証明書 (${CERT_STACK})"
aws cloudformation deploy \
    --region "$CERT_REGION" \
    --stack-name "$CERT_STACK" \
    --template-file infra/certificate.yaml \
    --parameter-overrides "DomainName=${DOMAIN}" \
    --no-fail-on-empty-changeset
CERT_ARN=$(stack_output "$CERT_REGION" "$CERT_STACK" CertificateArn)

echo ""
echo "[3/4] S3・CloudFront (${SITE_STACK})  ※初回は数分かかります"
aws cloudformation deploy \
    --region "$REGION" \
    --stack-name "$SITE_STACK" \
    --template-file infra/site.yaml \
    --parameter-overrides \
        "Environment=${ENV}" \
        "DomainName=${DOMAIN}" \
        "CertificateArn=${CERT_ARN}" \
    --no-fail-on-empty-changeset
BUCKET=$(stack_output "$REGION" "$SITE_STACK" BucketName)
CLOUDFRONT_DOMAIN=$(stack_output "$REGION" "$SITE_STACK" DistributionDomain)

echo ""
echo "[4/4] ファイルの転送"
# assets/ は内容が変わるとファイル名も変わるので、長期間キャッシュさせる。
# 開いたままの画面が古いファイルを読み込めるよう、以前の版は削除しない
aws s3 cp dist/assets "s3://${BUCKET}/assets" \
    --region "$REGION" --recursive \
    --cache-control "public, max-age=31536000, immutable"
aws s3 cp dist "s3://${BUCKET}" \
    --region "$REGION" --recursive --exclude "assets/*" --exclude index.html \
    --cache-control "public, max-age=86400"
# 参照先が揃ってから最後に index.html を置き換える。
# 毎回更新を確認させるので、CloudFront のキャッシュ削除は不要
aws s3 cp dist/index.html "s3://${BUCKET}/index.html" \
    --region "$REGION" \
    --cache-control "no-cache"

echo ""
echo "デプロイ完了"
echo "  CloudFront : https://${CLOUDFRONT_DOMAIN}"
echo "  独自ドメイン: https://${DOMAIN}（DNS の切り替え後に有効）"
