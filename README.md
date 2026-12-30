# 小学3年生の読書感想文ガイド

小学3年生の子どもが自分の言葉で読書感想文を書き切れるようになり、保護者が親子げんかせずに伴走できる2つのWebガイド（子ども向け・保護者向け）です。  
個人情報を外部送信しない、完全ブラウザ完結（`localStorage` 保存）の静的サイトとして構築しています。

## 公開URL

- **子ども向けサイト**: https://third-grade-book-report-kids.omega-playground.workers.dev/
- **保護者向けサイト**: https://third-grade-book-report-parents.omega-playground.workers.dev/

※ 2サイトは独立した Cloudflare Workers Static Assets プロジェクトとして運用しており、データはブラウザごとに分離されています。

## 主な機能

### 子ども向け（`apps/kids`）

- 5ステップ ぼうけんマップ（進捗チェック・応援メッセージ・3色付箋タグ）
- きもちことば ずかん（6カテゴリ・タップで選択リストへ追加／削除）
- 「3つの はこメモ」メーカー＆4段落設計図（800字／1,200字切替・コピー・誤操作防止クリア）
- ことばあそび（「たのしかった」禁止チャレンジ・3行にっき例文）

### 保護者向け（`apps/parents`）

- なぜ小学3年生で急に書けなくなるのか（800字→1,200字比較・4つのマインドセット）
- 5ステップ伴走スケジュール（日割りチェックリスト）
- 4段落構成 配分ガイド（1,200字／800字切替）
- 開いた質問＆OK/NG声かけ集（場面別フィルター）
- 親子インタビュー・メモ帳（自動保存・構造化テキストコピー・誤操作防止クリア）
- 「適切なサポート」と「代筆」の境界線／低負荷な日常トレーニング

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
- `mise run test-e2e` — Playwright E2Eテスト

## CI / CD・デプロイ

GitHub Actions は CI と CD の2つのワークフローに分かれています。

- **CI（`.github/workflows/ci.yml`）**: `main` への push / PR で品質ゲート（`audit` / `lint` / `check` / `test` / `build` / `test:e2e`）を実行
- **CD（`.github/workflows/cd.yml`）**: `main` 上の CI 成功後（または手動実行 `workflow_dispatch`）に `apps/kids` と `apps/parents` を Cloudflare Workers Static Assets へデプロイ

CD の自動デプロイには以下の GitHub Secrets が必要です。

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
