# 小学3年生の読書感想文ガイド

小学3年生の子どもが自分の言葉で読書感想文を書き切れるようになり、保護者が親子げんかせずに伴走できる2つのWebガイド（子ども向け・保護者向け）です。  
個人情報を外部送信しない、完全ブラウザ完結（`localStorage` 保存）の静的サイトとして構築しています。

## 公開URL

- **子ども向けサイト**: https://third-grade-book-report-kids.omega-playground.workers.dev/
- **保護者向けサイト**: https://third-grade-book-report-parents.omega-playground.workers.dev/

※ 2サイトは独立した Cloudflare Workers Static Assets プロジェクトとして運用しており、データはブラウザごとに分離されています。保護者版からは子ども版の該当セクションを別タブで開く一方向リンクを備えています（子ども版からは保護者版へリンクしません）。

## 主な機能

### 子ども向け（`apps/kids`）— ガチ・ドパガキ エディション（スプリットスクリーン＆1画面クエスト型）

- **ダークネオン＆スプリットスクリーン**（上/左：1画面＝1ミッションの全8ステージ、下/右：入力＆タップ連動の60fps中毒ループ画面［🏃 爆走ランナー / 🫧 ぷるぷるスライム / 🧱 オート・ブロック崩し］）
- **脳汁演出フル装備**（`+100!` `CRITICAL!!` `神!!` フローティング文字・スクリーンシェイク・視線直近ドデカコンボ・10秒間 `FEVER TIME!!` パワー2倍＆集中線・Web Audio 合成効果音）
- **ドパ・ガチャ（N/R/SR/虹色SSR 全12種）**＆ワンタップおたすけチップ・選んだきもちことば挿入チップ・相棒キャラリアクション・5種の学習ボーナス
- ワンタップで **`🌙 ひかえめ`**（明るいクリーム色＆下画面OFF）と **`🔇 ミュート`** へ即切替可。おまけタブ（5ステップ・3つのひみつ・ことばあそび）＆保護者確認用の「ぜんぶ見る」一覧モード付き
- きもちことば ずかん（6カテゴリ・タップで選択リストへ追加／削除）
- 「3つの はこメモ」メーカー＆4段落設計図（400字／800字／1,200字切替・書き出しスターター・原稿用紙ルール・A4印刷対応・コピー・誤操作防止クリア）
- ことばあそび（「たのしかった」なしチャレンジ・3行にっき例文）

### 保護者向け（`apps/parents`）

- なぜ小学3年生で急に書けなくなるのか（800字→1,200字比較・合理的配慮／特例規定・4つのマインドセット）
- 5ステップ伴走スケジュール（めやす3〜5日チェックリスト・中断ルール・子ども版との1対1連動＆リンク）
- 親子インタビュー・メモ帳（ステップ3連動・自動保存・構造化テキストコピー・誤操作防止クリア）
- 4段落構成 配分ガイド（ステップ4連動・1,200字／800字／400字切替）
- 開いた質問＆OK/NG声かけ集（ステップ1〜5対応・場面別フィルター）
- 「適切なサポート」と「代筆」の境界線／低負荷な日常トレーニング／参考文献・制作スタンス（折りたたみ）
- 理論・根拠の検証ガイド（`/theory/` ハブ＋テーマ別4ページ：書く発達・9歳の壁／ライティング指導メタ分析／保護者関与・認識ギャップ／合理的配慮・試行ツール区分）

## ディレクトリ構成

```text
third-grade-book-report/
├── apps/
│   ├── kids/          # 子ども向けサイト（Astro + Svelte 5 + Tailwind CSS v4）
│   └── parents/       # 保護者向けサイト（Astro + Svelte 5 + Tailwind CSS v4）
├── packages/
│   └── shared/        # 共通型・定数・ユーティリティ（純粋TS）
├── e2e/               # Playwright E2Eテスト
└── docs/
    └── dev-plan.md    # 開発計画書
```

## 開発コマンド

`mise` と `pnpm`（Node.js 26 LTS / pnpm 12）を使用します。

### 初回セットアップ

```bash
mise install
pnpm install
# ローカルでE2Eテストを実行する場合のみ
pnpm exec playwright install chromium
```

### 日常コマンド

```bash
# 子ども向け開発サーバー
mise run dev-kids

# 保護者向け開発サーバー
mise run dev-parents

# 品質ゲート一式（install / audit / lint / check / test / build / e2e）
mise run verify
```

個別コマンド:

- `mise run lint` — ESLint（警告ゼロ）＆ Prettier フォーマット検査
- `mise run format` — Prettier 整形
- `mise run check` — TypeScript / Astro / Svelte 型チェック
- `mise run test` — Vitest 単体テスト
- `mise run build` — 両サイトのビルド
- `mise run test-e2e` — Playwright E2Eテスト（ローカル実行専用・CIには含めません）

## CI / CD・デプロイ

GitHub Actions は共通の Composite Action（`.github/actions/setup`・`.github/actions/deploy-worker`）と、3つのワークフローで構成されています。全サードパーティ Action はコミットSHAで固定し、デプロイはワークスペース固定の `wrangler`（`pnpm exec wrangler deploy`）を使用します。

- **CI（`.github/workflows/ci.yml`）**: `main` への push / PR で `audit` / `lint` / `typecheck` / `test` / `build` を並列実行（E2Eは含まない）
- **Deploy Kids（`.github/workflows/deploy-kids.yml`）**: 関連ファイル変更時または手動実行（`workflow_dispatch`）に子ども向けサイトのみビルド＆デプロイ（`environment: production`）
- **Deploy Parents（`.github/workflows/deploy-parents.yml`）**: 関連ファイル変更時または手動実行（`workflow_dispatch`）に保護者向けサイトのみビルド＆デプロイ（`environment: production`）

デプロイワークフローには以下の GitHub Secrets が必要です。

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
