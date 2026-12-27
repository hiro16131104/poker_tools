# AGENTS.md — ポカツール

AI エージェント（Claude Code など）がこのリポジトリで作業する際のガイドです。

---

## プロジェクト概要

ポーカープレイヤー向けの Web ツール集。  
公開中のサイトは、ブラウザだけで動く React 版（`frontend/`）。旧 Flask 版は、戻せるように残してあるだけで公開していない。

| | React 版（公開中） | 旧 Flask 版 |
|---|---|---|
| 場所 | `frontend/` | リポジトリ直下 |
| 言語 | TypeScript | Python 3.12 |
| パッケージ管理 | npm | Poetry |
| フロントエンド | React、Tailwind CSS v3 | Jinja2、Tailwind CSS v3（`npm run build:css` で生成した `static/css/tailwind.css` を配信） |
| インフラ | S3 + CloudFront | AWS Lambda（Lambda Web Adapter）+ API Gateway REST、Docker イメージ |

UI はどちらも日本語。

---

## ディレクトリ構造（Flask 版）

```
poker_tools/
├── app.py                    # Flask アプリ本体・ルート定義
├── equity/
│   ├── __init__.py
│   ├── calculator.py         # モンテカルロ エクイティ計算 (200,000 試行)
│   ├── evaluator.py          # NumPy 一括 7 枚評価 (batch_evaluate_7)
│   └── range_parser.py       # レンジキー解析 (card_str_to_id, expand_range_keys)
├── templates/
│   ├── base.html             # 全テンプレートの親 (Jinja2 継承)
│   ├── index.html
│   ├── stack_calculator.html
│   └── equity_calculator.html
├── static/                   # 静的ファイル
├── tests/
│   ├── test_app.py
│   ├── test_calculator.py
│   ├── test_evaluator.py
│   └── test_range_parser.py
├── Dockerfile                # マルチステージビルド (python:3.12-slim + LWA 0.9.1)
├── template.yaml             # AWS SAM テンプレート
├── samconfig.toml            # SAM デプロイ設定 (dev / prod)
├── deploy.sh                 # デプロイ / ローカル起動スクリプト
└── pyproject.toml            # Poetry 依存関係定義
```

---

## React 版（公開中）

2026-12-27 に、Flask + Lambda からブラウザだけで動く静的サイト（`frontend/`）へ切り替えた。

- **現状**: 開発・本番とも React 版を公開中。Flask 版の AWS 環境は、戻せるように残してある（戻すときは Route 53 の A レコードを API Gateway のカスタムドメインに向ける）
- **配信先**: S3 + CloudFront。`frontend/deploy.sh <dev|prod>` で任意のタイミングでデプロイする。直下の `deploy.sh` は Flask 版用で、公開中のサイトには反映されない
- **ブランチ**: `develop` → `main` → `production` の順にマージし、本番は `production` からデプロイする
- **セキュリティヘッダー**: `infra/site.yaml` で付与する。値は Flask 版の `set_security_headers` と同じ
- **証明書**: CloudFront 用は us-east-1 に置く（`infra/certificate.yaml`）。Route 53 にある所有確認用の CNAME は自動更新に使うため削除しない
- **Flask 版のコードと AWS 環境は、ユーザーの指示があるまで削除しない**。画面や計算を変更するときは `frontend/` だけを対象とする

```
frontend/
├── deploy.sh                 # デプロイスクリプト
├── infra/                    # CloudFormation テンプレート（証明書 / S3・CloudFront）
├── index.html
├── src/
│   ├── main.tsx              # ルート定義
│   ├── components/           # 共通レイアウト・シートなど
│   ├── equity/               # エクイティ計算（画面に依存しない。Web Worker で実行）
│   └── pages/                # 画面（stack/ と equity/ は計算機ごとの部品）
└── tests/                    # 計算・保存処理のテスト
```

- React + TypeScript + Vite + React Router。状態管理は React 標準の機能だけを使う
- `src/equity/evaluator.ts` のスコアは `equity/evaluator.py` と同じ値になる
- レンジ表は `RangeEditor` 1 つを、画面幅に応じて右カラムかシートに描画する
- CSP を維持するため、インラインの script / style は使わない
- `vite build --mode dev` でビルドすると、DEV バッジと noindex が付く

```bash
cd frontend
npm ci
npm run dev      # 開発サーバー (ポート 5173)
npm test
npm run build    # 型チェックとビルド (dist/)
```

以降の章は、特に断りがなければ Flask 版の説明。「画面設計」「作業完了前のレンダリング確認」「コーディング規約」のコメントの言語は `frontend/` にも適用する。

---

## 実装済み機能

| 機能 | ルート | 概要 |
|------|--------|------|
| スタック計算機 | `/stack-calculator` | クライアントサイド JS のみ |
| エクイティ計算機 | `/equity-calculator` | モンテカルロ、レンジ vs レンジ |

---

## API

### `POST /equity-calculator/calculate`

**リクエスト (JSON)**

```json
{
  "hero_hand": ["Ah", "Kd"],
  "board": ["2s", "7h", "Tc"],
  "opponents": [
    { "range_keys": ["AA", "KK", "AKs", "AKo"] }
  ]
}
```

- `hero_hand`: 必ず 2 枚
- `board`: 0 / 3 / 4 / 5 枚
- `opponents`: 1〜3 エントリ、各エントリに `range_keys` 必須（最大 169 個）
- リクエストボディは最大 16 KB（超過時は 413）

**レスポンス (JSON)**

```json
{ "equity": 42.3, "win_rate": 39.8, "chop_rate": 2.5 }
```

全値は `[0, 100]` の `float`（小数点以下 1 桁）。

---

## カード・レンジの表現

| 概念 | 形式 | 例 |
|------|------|----|
| カード文字列 | `ランク文字 + スート文字` | `"Ah"`, `"2c"`, `"Ts"` |
| ランク | `AKQJT98765432` | rank_index: 2=0 … A=12 |
| スート | `shdc` | suit_index: s=0, h=1, d=2, c=3 |
| card_id | `rank_index * 4 + suit_index` | `0–51` |
| ポケットペア | `"XX"` (2 文字同ランク) | `"AA"` (6 コンボ) |
| スーテッド | `"XYs"` | `"AKs"` (4 コンボ) |
| オフスート | `"XYo"` | `"AKo"` (12 コンボ) |

---

## 主要モジュール詳細

### `equity/evaluator.py`

- `batch_evaluate_7(hands: ndarray(N,7)) → ndarray(N,) int64`
- スコア = `(category << 20) | tiebreak`（category 0=ハイカード〜8=ストレートフラッシュ）
- `_STRAIGHT_TOP_LUT[8192]`: 13 ビットのランクビットマスク → ストレート最上位ランク

### `equity/range_parser.py`

- `card_str_to_id(s)` / `card_id_to_str(cid)`: 文字列 ↔ card_id
- `expand_range_key(key)` / `expand_range_keys(keys)`: レンジキー → `(id1, id2)` リスト

### `equity/calculator.py`

- `calculate_equity(hero_hand, board, opponents) → (equity%, win_rate%, chop_rate%)`
- 200,000 試行モンテカルロ（常時。網羅探索なし）
- 対戦相手のハンドが衝突した試行は、衝突がなくなるまで全員分をまとめて再抽選（分布の偏りを防ぐ）
- 全員に重複なく配れない組み合わせは `ValueError`（API は 400）
- ボード補充は `np.argsort(rand)` 順列 + `cumsum` トリックで除外カードをスキップ

---

## 画面設計

スマホでの利用を主とし、PC でも使えるようにする。切り替えの境目は `md`（768px）。

- **名称**: 画面の表示名は「ポカツール」。AWS リソース名・パッケージ名は `poker-tools` のまま変えない
- **共通**: アプリ名とツールの切り替えは、画面幅によらずヘッダーに常時表示する。配色は `tailwind.config.js` の `brand` / `ground` / `ink` / `muted` / `line` / `zone` を使う。ボタンは高さ 44px 以上（13×13 のレンジ表とカード選択のマスを除く）
- **スタック計算機**: スマホは結果を上部に固定した 1 カラム、PC は左に入力・右に結果と調整。入力値は端末内（localStorage の `stack-calculator`）に保存し、次に開いたときに復元する（最後の操作から 6 時間で破棄）
- **エクイティ計算機**: スマホは結果と計算ボタンを下部に固定し、レンジ編集は `<dialog>` のシートで開く。PC は左に条件と結果、右にレンジ表。レンジ編集の DOM（`#range-editor`）は 1 つだけで、画面幅に応じて `#range-host` と `#range-dialog` の間を移動する
- 入力を変えた後の古い計算結果は薄く表示し、再計算を促す

---

## セキュリティ

`app.py` の `set_security_headers` で全レスポンスに付与:

- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Content-Security-Policy`（Google Fonts のみ許可。インラインの script / style / `onclick` は禁止）
- `Server` ヘッダーを削除（バージョン情報の秘匿）

---

## 環境変数

| 変数 | 値 | 説明 |
|------|----|------|
| `APP_ENV` | `dev` / `prod` | `dev` のとき Flask デバッグモード ON、UI に DEV バッジ表示 |
| `PORT` | `8080` | gunicorn / LWA がバインドするポート |
| `AWS_LWA_READINESS_CHECK_PATH` | `/` | LWA ヘルスチェックパス |

---

## インフラ・デプロイ

### Lambda 設定 (`template.yaml`)

- **アーキテクチャ**: arm64
- **メモリ**: 1770 MB
- **タイムアウト**: 30 秒
- **ウォームアップ**: EventBridge が 5 分ごとに Lambda を呼び出す（prod のみ ENABLED）
- **スロットリング**: API Gateway で 20 リクエスト/秒、バースト 40（`MethodSettings`）
- **ログ保持**: prod=90 日 / dev=14 日

### デプロイコマンド

```bash
# ローカル起動 (Docker, ポート 8080)
./deploy.sh local

# 開発環境デプロイ
./deploy.sh dev

# 本番環境デプロイ（確認プロンプトあり）
./deploy.sh prod

# テストをスキップしてデプロイ
./deploy.sh dev --skip-tests  # prod では使用不可
```

`deploy.sh` は CSS ビルド → isort / black / flake8 のチェック → pytest を実行してからデプロイする（自動整形はしない）。
prod は未コミットの変更があると中断する。

### Dockerfile

- マルチステージビルド（`python:3.12-slim`）
- Lambda Web Adapter 0.9.1 を `/opt/extensions/lambda-adapter` にコピー
- gunicorn: `--workers 1 --threads 8 --timeout 28`

---

## ローカル開発

```bash
# 依存関係インストール
poetry install
npm ci

# Flask 開発サーバー起動 (ポート 5050)
python app.py

# CSS の再ビルド（Tailwind のクラスを追加・変更したら実行してコミットする）
npm run build:css

# テスト
poetry run pytest

# フォーマット・lint
poetry run isort .
poetry run black .
poetry run flake8 .
```

---

## 作業完了前のレンダリング確認（必須）

画面に影響し得る変更（`templates/`・`static/`・`app.py`・API のレスポンスなど）をしたら、完了を報告する前に必ず実ブラウザでレンダリングして確認する。テストの成功だけで完了としない。

1. Tailwind のクラスを変更した場合は、先に `npm run build:css` を実行する
2. アプリを起動し、全ページを幅 320 / 360 / 390 / 768 / 1200px で表示する
3. 初期表示だけでなく、操作後の状態も確認する
   - 共通: ヘッダーのツール切り替え（現在のページの表示）
   - スタック計算機: 数値入力、スタック調整、M 値の表示
   - エクイティ計算機: カード選択モーダル、レンジ選択（スマホ幅ではモーダル）、相手 3 人での計算結果、エラー表示
4. 次の不具合がないかを、スクリーンショットの目視とブラウザのコンソールで確認する
   - 横はみ出し、要素の重なり、文字切れ、意図しない折り返し
   - JS エラー、CSP 違反、読み込み失敗（404 など）
5. 問題があれば修正して再確認し、確認した範囲と結果を報告する。確認できなかった項目も明記する

スクリーンショットや確認用スクリプトはリポジトリに含めない。

---

## コーディング規約

- **コメントはすべて日本語**で記述する
- Black (line-length=88) / isort (profile=black) / flake8 に準拠
- `E203` は ignore、`.venv` は flake8 対象外
- 新しいテンプレートは必ず `templates/base.html` を継承する
- セキュリティ上の懸念（コマンドインジェクション・XSS・SQLi など）がある変更は行わない
