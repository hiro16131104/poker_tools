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

| 項目 | 内容 |
|------|------|
| 言語 | Python 3.12 |
| フレームワーク | Flask 3.x |
| フロントエンド | Tailwind CSS v3（ビルド済み CSS を配信）, Vanilla JS |
| パッケージ管理 | Poetry |
| インフラ | AWS Lambda + API Gateway (Lambda Web Adapter) |
| コンテナ | Docker (multi-stage build) |
| IaC | AWS SAM |

## React 版（移行中）

サーバーを使わず、計算もブラウザ内で行う React 版を `frontend/` で開発しています。公開中のサイトは、まだ Flask 版です。

```bash
cd frontend
npm ci
npm run dev      # http://localhost:5173
npm test
npm run build
```

## ローカル開発

### 前提条件
- Python 3.12+
- Poetry
- Node.js / npm（Tailwind CSS のビルド用）
- Docker

### セットアップ

```bash
# 依存関係のインストール
poetry install
npm ci

# 開発サーバー起動（Flask built-in）
poetry run flask run
```

ブラウザで `http://localhost:5000` を開いてください。

### CSS のビルド

テンプレートや JS で Tailwind のクラスを追加・変更したら、CSS を再ビルドしてコミットしてください。

```bash
npm run build:css
```

### Docker でローカル起動

```bash
./deploy.sh local
```

`http://localhost:8080` で確認できます。

## テスト

```bash
poetry run pytest
```

## デプロイ

### 前提条件
- AWS CLI（設定済み）
- AWS SAM CLI
- Docker

### コマンド

```bash
# 開発環境へデプロイ
./deploy.sh dev

# 本番環境へデプロイ
./deploy.sh prod
```

デプロイ前に CSS のビルド、フォーマット・リントのチェック（isort / black / flake8）、テストが実行されます。ソースの自動整形は行いません。

本番環境では、未コミットの変更がある場合と `--skip-tests` を付けた場合は中断します。

## プロジェクト構成

```
poker_tools/
├── app.py                  # Flask アプリ・ルーティング
├── equity/
│   ├── calculator.py       # モンテカルロ法によるエクイティ計算
│   ├── evaluator.py        # 7枚手札のハンド評価（NumPy ベクトル化）
│   └── range_parser.py     # レンジキーのパース・展開
├── templates/
│   ├── base.html           # 共通レイアウト
│   ├── index.html          # トップページ
│   ├── stack_calculator.html
│   └── equity_calculator.html
├── static/
│   ├── css/
│   │   ├── equity_calculator.css
│   │   └── tailwind.css    # ビルド生成物（直接編集しない）
│   └── js/
│       ├── stack_calculator.js
│       └── equity_calculator.js
├── tests/
│   ├── test_app.py
│   ├── test_calculator.py
│   ├── test_evaluator.py
│   └── test_range_parser.py
├── Dockerfile
├── template.yaml           # SAM テンプレート
├── samconfig.toml          # SAM デプロイ設定
├── deploy.sh               # デプロイ / ローカル起動スクリプト
└── pyproject.toml
```

## コードスタイル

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
