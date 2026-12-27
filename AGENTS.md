# AGENTS.md — ポカツール

AI エージェント（Claude Code など）がこのリポジトリで作業する際のガイドです。

---

## プロジェクト概要

ポーカープレイヤー向けの Web ツール集。サーバーを使わない静的サイトで、計算もすべてブラウザ内で行う。

- **言語**: TypeScript（Node.js のバージョンは `.node-version`）
- **フロントエンド**: React + Vite + React Router、Tailwind CSS v3、日本語 UI
- **インフラ**: S3 + CloudFront

2026-12-27 に Flask + Lambda 版から移行し、旧版のコードと AWS 環境は削除済み。旧コードは Git の履歴（`c9fb788` 以前）にある。

---

## ディレクトリ構造

```
poker_tools/
├── .github/workflows/ci.yml      # テスト・型チェック・ビルド
├── .node-version
└── frontend/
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

---

## 実装済み機能

| 機能 | ルート | 概要 |
|------|--------|------|
| スタック計算機 | `/stack-calculator` | BB 換算・M 値 |
| エクイティ計算機 | `/equity-calculator` | モンテカルロ、レンジ vs レンジ、結果の画像保存 |

---

## ローカル開発

```bash
cd frontend
npm ci
npm run dev      # 開発サーバー (ポート 5173)
npm test
npm run build    # 型チェックとビルド (dist/)
```

`vite build --mode dev` でビルドすると、DEV バッジと noindex が付く。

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

## エクイティ計算（`frontend/src/equity/`）

- `cards.ts`: カード文字列・レンジキーと card_id の変換
- `evaluator.ts`: 7 枚の役判定。スコア = `(category << 20) | tiebreak`（category 0=ハイカード〜8=ストレートフラッシュ）
- `calculator.ts`: モンテカルロ計算
  - 200,000 試行（常時。網羅探索なし）
  - 対戦相手のハンドが衝突した試行は、衝突がなくなるまで全員分をまとめて再抽選する（後の相手だけを引き直すと分布が偏る）
  - レンジが空のときは `EMPTY_RANGE`、全員に重複なく配れないときは `IMPOSSIBLE_DEAL` の `EquityError`
- `worker.ts`: 画面を止めないよう、計算を Web Worker で実行する

---

## 画面設計

スマホでの利用を主とし、PC でも使えるようにする。切り替えの境目は `md`（768px）。

- **名称**: 画面の表示名は「ポカツール」。AWS リソース名・パッケージ名は `poker-tools` のまま変えない
- **共通**: アプリ名とツールの切り替えは、画面幅によらずヘッダーに常時表示する。配色は `frontend/tailwind.config.js` の `brand` / `ground` / `ink` / `muted` / `line` / `zone` を使う。ボタンは高さ 44px 以上（13×13 のレンジ表とカード選択のマスを除く）
- **スタック計算機**: スマホは結果を上部に固定した 1 カラム、PC は左に入力・右に結果と調整。入力値は端末内（localStorage の `stack-calculator`）に保存し、次に開いたときに復元する（最後の操作から 6 時間で破棄）
- **エクイティ計算機**: スマホは結果と計算ボタンを下部に固定し、レンジ編集は `<dialog>` のシートで開く。PC は左に条件と結果、右にレンジ表。レンジ表は `RangeEditor` 1 つを、画面幅に応じて右カラムかシートに描画する
- **結果の画像保存**: 条件と結果を Canvas で 1 枚に描き（`resultImage.ts`）、シートで表示する。タッチ端末は OS の共有メニュー、PC と共有できない環境はダウンロード。アプリ内ブラウザ（LINE など）ではどの方法でも保存できないことがあるため、Chrome や Safari で開くよう案内する。画面とは別の描画なので、表示項目や配色を変えたら画像側も合わせる。CSP のため表示は `data:` を使う（`blob:` は不可）
- 入力を変えた後の古い計算結果は薄く表示し、再計算を促す
- 状態管理は React 標準の機能だけを使う

---

## セキュリティ

`frontend/infra/site.yaml` で全レスポンスに付与:

- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Content-Security-Policy`（外部は Google Fonts のみ許可。インラインの script / style は禁止）

配信した JS は誰でも読めるため、秘密情報をコードに含めない。

---

## デプロイ

```bash
frontend/deploy.sh dev     # 開発環境
frontend/deploy.sh prod    # 本番環境（確認プロンプトあり。未コミットの変更があると中断）
```

- 任意のタイミングでスクリプトから実行する（push では公開されない）
- `develop` → `main` → `production` の順にマージし、本番は `production` からデプロイする
- 以前の版に戻すときは、そのコミットをチェックアウトして再実行する
- CloudFront 用の証明書は us-east-1 に置く（`infra/certificate.yaml`）。Route 53 にある所有確認用の CNAME は自動更新に使うため削除しない

---

## 作業完了前のレンダリング確認（必須）

画面に影響し得る変更（`frontend/src/`・`index.html`・`infra/site.yaml` のヘッダーなど）をしたら、完了を報告する前に必ず実ブラウザでレンダリングして確認する。テストの成功だけで完了としない。

1. `npm run build` が成功することを確認する
2. `npm run dev` で起動し、全ページを幅 320 / 360 / 390 / 768 / 1200px で表示する
3. 初期表示だけでなく、操作後の状態も確認する
   - 共通: ヘッダーのツール切り替え（現在のページの表示）
   - スタック計算機: 数値入力、スタック調整、M 値の表示
   - エクイティ計算機: カード選択シート、レンジ選択（スマホ幅ではシート）、相手 3 人での計算結果、結果の画像、エラー表示
4. 次の不具合がないかを、スクリーンショットの目視とブラウザのコンソールで確認する
   - 横はみ出し、要素の重なり、文字切れ、意図しない折り返し
   - JS エラー、CSP 違反、読み込み失敗（404 など）。CSP は開発サーバーでは付かないため、開発環境へのデプロイ後に確認する
5. 問題があれば修正して再確認し、確認した範囲と結果を報告する。確認できなかった項目も明記する

スクリーンショットや確認用スクリプトはリポジトリに含めない。

---

## コーディング規約

- **コメントはすべて日本語**で記述する
- セキュリティ上の懸念（コマンドインジェクション・XSS など）がある変更は行わない
