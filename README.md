# ポカツール

ポーカープレイヤーのための便利ツール集です。

## 機能

### スタック計算機
- BB換算・M値をリアルタイムで計算
- SB / BB / アンティ単位でのスタック増減ボタン
- 結果を画面上部に固定表示（スマホ）
- M値に応じたゾーン表示（通常 / 要アグレッション / プッシュフォールド / 危機的）
- アンティのON/OFF切り替え
- 入力値を端末内（localStorage）に保存し、次に開いたときに復元（最後の操作から6時間で初期状態に戻る）

### エクイティ計算機
- ヒーローハンド vs 相手レンジのエクイティをモンテカルロ法で計算
- 1〜3人の相手に対応
- フロップ・ターン・リバーのボードカード指定可能
- 13×13レンジマトリクスでドラッグ操作によるレンジ選択（スマホは下から開くシート、PCは右カラムに常時表示）
- 勝率・チョップ率・エクイティを表示

## 技術スタック

サーバーを使わない静的サイトです。計算もすべてブラウザ内で行います。

| 項目 | 内容 |
|------|------|
| 言語 | TypeScript |
| フロントエンド | React, React Router, Tailwind CSS v3 |
| 計算 | Web Worker（モンテカルロ法、20 万回） |
| ビルド / テスト | Vite / Vitest |
| インフラ | Amazon S3 + CloudFront |
| IaC | AWS CloudFormation |

## ローカル開発

Node.js が必要です（バージョンは `.node-version` を参照）。コマンドは `frontend/` で実行してください。

```bash
cd frontend
npm ci
npm run dev      # http://localhost:5173
npm test
npm run build    # 型チェックとビルド（dist/）
```

スマホの実機で確認するときは、`npm run dev -- --host` で起動し、表示された `Network` の URL を同じ Wi-Fi から開きます。

## デプロイ

AWS CLI（設定済み）が必要です。テストとビルドの後に、S3 へファイルを転送します。

```bash
frontend/deploy.sh dev     # 開発環境
frontend/deploy.sh prod    # 本番環境（確認の入力あり。未コミットの変更があると中断）
```

本番環境へは、`develop` → `main` → `production` の順にマージした後、`production` ブランチからデプロイします。以前の版に戻すときは、そのコミットをチェックアウトして再実行します。

## プロジェクト構成

```
poker_tools/
├── frontend/               # 公開中のサイト（React 版）
│   ├── src/
│   │   ├── components/     # 共通レイアウト・シートなど
│   │   ├── equity/         # エクイティ計算
│   │   └── pages/          # 画面
│   ├── tests/
│   ├── infra/              # CloudFormation テンプレート
│   └── deploy.sh           # デプロイスクリプト
└── （その他）              # 旧 Flask 版
```

## 旧 Flask 版

2026-12-27 に React 版へ切り替えました。問題が起きたときに戻せるよう、コードと AWS 環境（Lambda + API Gateway）を当面残しています。React 版の安定を確認した後に削除します。

直下の `deploy.sh` は旧 Flask 版用で、実行しても公開中のサイトには反映されません。

### ローカル開発

#### 前提条件
- Python 3.12+
- Poetry
- Node.js / npm（Tailwind CSS のビルド用）
- Docker

#### セットアップ

```bash
# 依存関係のインストール
poetry install
npm ci

# 開発サーバー起動（Flask built-in）
poetry run flask run
```

ブラウザで `http://localhost:5000` を開いてください。

#### CSS のビルド

テンプレートや JS で Tailwind のクラスを追加・変更したら、CSS を再ビルドしてコミットしてください。

```bash
npm run build:css
```

#### Docker でローカル起動

```bash
./deploy.sh local
```

`http://localhost:8080` で確認できます。

### テスト

```bash
poetry run pytest
```

### デプロイ

#### 前提条件
- AWS CLI（設定済み）
- AWS SAM CLI
- Docker

#### コマンド

```bash
# 開発環境へデプロイ
./deploy.sh dev

# 本番環境へデプロイ
./deploy.sh prod
```

デプロイ前に CSS のビルド、フォーマット・リントのチェック（isort / black / flake8）、テストが実行されます。ソースの自動整形は行いません。

本番環境では、未コミットの変更がある場合と `--skip-tests` を付けた場合は中断します。

### コードスタイル

[Black](https://github.com/psf/black)・[isort](https://pycqa.github.io/isort/)・[Flake8](https://flake8.pycqa.org/) を使用しています。設定は `pyproject.toml` にまとめています。

```bash
# フォーマット
poetry run isort .
poetry run black .

# リント
poetry run flake8 .
```

## ライセンス

[MIT](LICENSE)
