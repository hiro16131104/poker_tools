# ポカツール

ポーカープレイヤーのための便利ツール集です。

## 機能

### スタック計算機
- BB換算・M値をリアルタイムで計算
- SB / BB / アンティ単位でのスタック増減ボタン
- 結果を画面上部に固定表示（スマホ）
- M値に応じたゾーン表示（通常 / 要アグレッション / プッシュフォールド / 危機的）
- アンティのON/OFF切り替え
- 入力値を端末内（localStorage）に保存し、次に開いたときに復元（最後の操作から6時間を過ぎた値は復元しない）

### エクイティ計算機
- ヒーローハンド vs 相手レンジのエクイティを計算（組み合わせが 100 万通り以下なら全通り、超える場合はモンテカルロ法）
- 1〜3人の相手に対応
- フロップ・ターン・リバーのボードカード指定可能
- 13×13レンジマトリクスでドラッグ操作によるレンジ選択（スマホは下から開くシート、PCは右カラムに常時表示）
- 勝率・チョップ率・エクイティを表示
- 計算条件と結果を1枚の画像にまとめて保存・共有

### POKER Jam ポイント計算機
- POKER Jam Ranking（Season 3 以降）の獲得ポイントを、順位ごとに一覧で表示
- 延べエントリー数・自分のエントリー回数・プレイ時間から計算（入賞人数は自動計算、手入力も可）
- 公式に確認できていない端数処理などは仮のルールによる目安

## 技術スタック

サーバーを使わない静的サイトです。計算もすべてブラウザ内で行います。

| 項目 | 内容 |
|------|------|
| 言語 | TypeScript |
| フロントエンド | React, React Router, Tailwind CSS v3 |
| 計算 | Web Worker（全通りの計算、またはモンテカルロ法 100 万回） |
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
frontend/deploy.sh prod    # 本番環境（確認の入力あり。production にない版や、未コミットの変更があると中断）
```

本番環境へは、`develop` → `main` → `production` の順にマージした後、`production` ブランチからデプロイします。以前の版に戻すときは、そのコミットをチェックアウトして再実行します。

## プロジェクト構成

```
poker_tools/
├── .github/workflows/      # CI
└── frontend/
    ├── src/
    │   ├── components/     # 共通レイアウト・シートなど
    │   ├── equity/         # エクイティ計算
    │   └── pages/          # 画面
    ├── tests/
    ├── infra/              # CloudFormation テンプレート
    └── deploy.sh           # デプロイスクリプト
```

## ライセンス

[MIT](LICENSE)
