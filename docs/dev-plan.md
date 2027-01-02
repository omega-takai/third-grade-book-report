# 小学3年生の読書感想文ガイド（子ども向け・保護者向け）開発計画書

- **作成日**: 2026年12月30日
- **対象リポジトリ**: `omega-takai/third-grade-book-report`（実装済み・本番公開済み）
- **参照資料（実ファイル確認済み）**:
  - `3.md`（小学3年生の読書感想文 上達法レポート）
  - `gemini-code-1798622546853.html`（子ども向けHTMLプロトタイプ／約31KB）
  - `gemini-code-1798622552686.html`（保護者向けHTMLプロトタイプ／約34KB）

---

## 1. エグゼクティブサマリー

### コア価値

**小学3年生の子どもが自分の言葉で読書感想文を書き切れるようになり、保護者が親子げんかせずに伴走できる2つのWebガイド（子ども向け・保護者向け）を、個人情報を外部送信しない完全ブラウザ完結の静的サイトとして提供する。**

### 参照資料3点の差分整理とMVPスコープ

3資料を比較した結果、既存HTMLプロトタイプ2点は原典レポート（`3.md`）を土台にしつつ有用な拡張（「きもちことばずかん」6カテゴリ化、「反対ことばハンター」追記など）を含んでいる一方、子ども向けプロトタイプのみ **800字／1,200字切替** と **設計図コピー機能** が欠落している。これを補完した以下をMVPとする。

#### 子ども向けサイト（`apps/kids`）MVP機能

1. **ガチ・ドパガキ エディション（`apps/kids`）**（`KidsQuestApp` / `DopaControls` / `DopaSplitCanvas` / `DopaStage` / `dopa-gacha`：ダークネオン＆スプリットスクリーン［🏃 爆走ランナー／🫧 ぷるぷるスライム／🧱 オート・ブロック崩し］、1画面＝1ミッションの全8ステージ、スクリーンシェイク＆フローティング文字、`FEVER TIME` パワー2倍、ドパ・ガチャ全12種、Web Audio 合成効果音、5種の学習ボーナス。`ひかえめ` 1発でクリーム表示へ即復帰、外部動画・外部通信ゼロ）
2. **さいしょに知っておこう！3つのひみつ**（静的：原典4マインドセットのうち「友達におしゃべり」をステップ3へ統合した3項目）
3. **5ステップ ぼうけんマップ**（Svelte Island：チェックリスト5項目、進捗バー、達成数に応じた3段階応援メッセージ、付箋3〜5枚限定法［入れ替え制］＋王さま1枚選抜ヒント、`localStorage` 自動保存）
4. **きもちことば ずかん**（Svelte Island：**6カテゴリ全採用**［うれしい／かなしい／おこる・くやしい／こわい・はずかしい／からだのかんじ／まざったきもち］、タップで選択リストへ追加・再タップで削除、`localStorage` 自動保存）
5. **「3つの はこメモ」メーカー＆4段落設計図**（Svelte Island：本のタイトル・あらすじ［400字なら1行・800字なら1〜2行・1,200字なら3行まで］・箱①〜③の入力＋自動保存、**400字（1まい・かるめ）／800字（2まい）／1,200字（3まい・コンクール上限）の中立切替**、選択済み「きもちことば」を第2段落ヒントへ連動反映、4段落設計図の動的生成＋スムーズスクロール［`prefers-reduced-motion`対応］、**設計図生成後の書き出しスターター3種・折りたたみ「げんこう用紙 3つのルール」・A4ワークシート印刷ボタン**、**ひらがな統一の設計図テキストコピー機能**、ネイティブ`<dialog>`確認付きクリア［`pickedWords`保持を明示］。入力ガイドに「おうちの人に打ってもらったり、音声入力を使ってもOK」の導線を明記）
6. **ふだんからできる！ことばあそび**（Svelte Island：「たのしかった」なしチャレンジの5お題ランダム抽選［直前お題の連続回避付き］＋静的「3行にっき」例文カード）

#### 保護者向けサイト（`apps/parents`）MVP機能

1. **なぜ小学3年生で急に書けなくなるのか？**（静的：800字→1,200字比較バー［宿題により400字〜1,200字と注記］、あらすじ沼の構造的理由、4つのマインドセット、**合理的配慮枠［第72回コンクール特例規定・マルチメディアDAISY教科書・令和4年文科省調査8.8%/3.5%の読み方］**）
2. **5ステップ伴走スケジュール**（Svelte Island：「めやす3〜5日」チェックリスト5項目［ステップ1〜5］、中断ルールカード、子ども側のやること＆連動リンク、`localStorage` 自動保存。『マジック・ツリーハウス』目安・付箋3〜5枚限定法［入れ替え制］＋王さま1枚選抜を反映＋試行ツール区分明示）
3. **親子インタビュー・メモ帳**（Svelte Island：ステップ3連動・Q1〜Q4テキストエリア＋子ども版対応バッジ＋自動保存＋空入力時フォールバック抑止＋構造化テキストのまとめてコピー＋コピー失敗時フォールバック＋ネイティブ`<dialog>`確認付きクリア）
4. **4段落構成 配分ガイド**（Svelte Island：ステップ4連動・1,200字［200/300/400/300］／800字［150/200/250/200］／400字［60/100/140/100］モード切替スイッチ＋子ども版対応バッジ＋バランス確認コールアウト）
5. **開いた質問＆OK/NG声かけ集**（Svelte Island：ステップ1〜5対応・8カード＋場面別フィルター5ボタン［すべて／本選び・読書／「面白かった」「わからない」／体験につなぐ／下書き・添削］）
6. **「適切なサポート」と「代筆」の境界線**（静的：4工程比較表＋「直すより聞く」コールアウト＋スマホ横スクロールヒント）
7. **普段からできる！低負荷なトレーニング**（静的：4タイミング表、「反対ことばハンター」採用＋試行ツールバッジ）
8. **参考文献・公的根拠・試行ツール区分・制作スタンス**（静的：`<details>` 折りたたみ `#references`、HTTP 200確認済み一次資料リンク＋学術研究＋制作スタンス）
9. **理論・根拠の検証ガイド（`/theory/` ハブ＋4ページ）**（`writing-development` / `writing-instruction` / `parent-involvement` / `accommodations-and-tools`：原典の定義・本サイトでの応用・誤用／限界チェックポイント・対象学年注意を明記）

### やらないこと（削ぎ落とした機能と理由：YAGNI）

敵対的レビュー（ロール10）を踏まえ、過剰設計と保守負荷を避けるため以下を明示的に除外する。

| 除外項目                                                                              | 除外理由                                                                                                                                                                       |
| :------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| バックエンドAPI・DB・認証・AI自動作文                                                 | 仕様スコープ外。プライバシー配慮（外部送信ゼロ）と運用コスト0円を死守するため。                                                                                                |
| 共通UIパッケージ（`packages/ui`）と文言・コピーの共通化                               | 子ども向けと保護者向けは配色・フォント・文体・機能が別物であり、UI抽象化は保守コストだけを増やすため。                                                                         |
| URLフラグメント（`#data=`）による別ドメイン間データ引き継ぎ                           | ブラウザ履歴・スクショへの内容露出リスク、URL長制限、および「親スマホ→子iPad」の別端末利用では機能しないため。クリップボードコピー強化で割り切る。                             |
| Astro Content Collections 化・ふりがなの構造化トークン配列化                          | コンテンツ件数が小規模・固定順序であり、TSデータモジュールと静的HTML `<ruby>` 直書きの方がシンプルで堅牢なため。                                                               |
| PDF出力・原稿用紙プレビュー・リアルタイム字数カウンター・未生成時の空ワークシート印刷 | 最後は手書き清書が前提でありWeb上で清書させない方針のため（v2では子ども版の設計図生成後のみA4モノクロ印刷ワークシートCSS、保護者版のテーブル印刷最適化`@media print`を提供）。 |
| 保護者版への進捗バー追加                                                              | 保護者版はチェックリストで十分であり、子ども版のゲーム性を不要に持ち込まないため。                                                                                             |

---

## 2. 技術スタック・アーキテクチャ

### 採用技術とバージョン方針（2026年12月時点・公式仕様確認済み）

初期セットアップ時に最新安定版へ固定し、`pnpm-workspace.yaml` の `catalog:` でモノレポ全体のバージョンを一元管理する。

| カテゴリ                   | 採用技術                                        | バージョン方針・根拠と注意点                                                                                                                                                                                                                                                                                              |
| :------------------------- | :---------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| フレームワーク             | **Astro（SSG）**                                | **v7系**（`astro: ^7.5.0`、組み込み `security.csp` 対応）。                                                                                                                                                                                                                                                               |
| インタラクティブUI         | **Svelte 5** + `@astrojs/svelte`                | Svelte **v5.63.x** / `@astrojs/svelte` **v9.1.7+**（CVE-2026-126362修正済み。[svelte releases](https://github.com/sveltejs/svelte/releases), [OX Radar](https://www.ox.security/ox-radar/npm/astrojs-svelte/)）。                                                                                                         |
| スタイリング               | **Tailwind CSS v4** + `@tailwindcss/vite`       | **v4.3.x**。旧 `@astrojs/tailwind` は使用せず Vite プラグインとして登録し、`@import "tailwindcss";` で読み込む。                                                                                                                                                                                                          |
| 型チェック                 | **TypeScript 6.0系固定**                        | **重要**: Goネイティブ版の TypeScript 7.x（7.1.x）は `svelte-check` 等と非互換のため **意図的に `~6.0` 系へ固定**する（[sveltejs/language-tools#3063](https://github.com/sveltejs/language-tools/issues/3063)）。                                                                                                         |
| ランタイム／パッケージ管理 | **Node.js 26 LTS** + **pnpm 12系**              | Node v26 Active LTS（EOL 2029-04、Corepack非同梱に注意。保守的に24 LTSも選択可）。pnpm v12は `.npmrc` の `engine-strict` を無視するため `pnpm-workspace.yaml` に `engineStrict: true` を記載する（[Node.js/pnpm管理ベストプラクティス](https://zenn.dev/gekal/articles/nodejs-pnpm-version-management-best-practices)）。 |
| テスト／品質               | **Vitest** + **Playwright** + ESLint / Prettier | 単体テスト（Vitest）＋実ブラウザスモーク（Playwright）＋ `astro check` / `tsc` / `pnpm audit`。                                                                                                                                                                                                                           |

### モノレポのディレクトリ構成（最小3パッケージ構成）

`packages/shared` は事前ビルド不要の内部TSパッケージ（`workspace:*` + `exports` で `.ts` 直接公開、Vite/Astroがバンドル時にトランスパイル）とし、依存方向を **`apps/* -> packages/shared` の単方向のみ** に固定する。

```text
third-grade-book-report/
├── pnpm-workspace.yaml          # apps/*, packages/*, catalog:, engineStrict: true
├── package.json                 # packageManager: pnpm@12.x, ルート共通scripts
├── tsconfig.base.json           # moduleResolution: "bundler", strict: true
├── .node-version                # 26（または 24）
├── apps/
│   ├── kids/                    # 子ども向けサイト（独立デプロイ）
│   │   ├── astro.config.mjs     # site: 本番URL, @astrojs/svelte, @tailwindcss/vite, sitemap
│   │   ├── wrangler.jsonc       # assets: { directory: "./dist" }, traces.enabled: false
│   │   ├── public/              # _headers, favicon.*, og-image.png
│   │   └── src/
│   │       ├── styles/global.css # 子ども向け @theme トークン + A4設計図 @media print
│   │       ├── layouts/Layout.astro
│   │       ├── pages/           # index.astro, robots.txt.ts（SITE_URL 動的連動）
│   │       ├── data/            # feelings.ts, challenges.ts, steps-kids.ts（子ども固有コピー）
│   │       ├── lib/             # kids-state-core.ts, kids-state.svelte.ts, blueprint.ts
│   │       └── components/      # StepMap.svelte, FeelingDict.svelte, MemoMaker.svelte, BlueprintPreview.svelte, ClearConfirmDialog.svelte, WordGame.svelte
│   └── parents/                 # 保護者向けサイト（独立デプロイ）
│       ├── astro.config.mjs
│       ├── wrangler.jsonc       # assets: { directory: "./dist" }, traces.enabled: false
│       ├── public/              # _headers, favicon.*, og-image.png
│       └── src/
│           ├── styles/global.css # 保護者向け @theme トークン + 印刷テーブル最適化 @media print
│           ├── layouts/Layout.astro
│           ├── pages/           # index.astro, robots.txt.ts（SITE_URL 動的連動）
│           ├── data/            # paragraphs-parents.ts, qa-items.ts, boundary.ts, training.ts, steps-parents.ts
│           ├── lib/             # parents-state-core.ts, parents-state.svelte.ts
│           └── components/      # ParentSteps.svelte, ParagraphGuide.svelte, QaFilter.svelte, InterviewMemo.svelte, ClearConfirmDialog.svelte
└── packages/
    └── shared/                  # 純粋TSのみ（UI・CSS・DOM依存・長文コピー禁止）
        ├── package.json         # name: "@bookreport/shared", exports: { ".": "./src/index.ts" }
        └── src/
            ├── index.ts
            ├── types/           # domain.ts, storage.ts
            ├── constants/       # paragraphs.ts（1200/800/400字配分定数）, steps.ts（5ステップID）, limits.ts（入力上限）
            └── utils/           # storage.ts（バックアップ退避・v>1保護・上限正規化）, persisted-controller.ts, clipboard.ts, text.ts
```

#### 共通化 vs 分離の厳格な境界線

- **共通化するもの（`packages/shared`・ルート）**: 5ステップID定義、4段落構成の字数配分定数（1,200字／800字）、`localStorage` 安全読み書き・スキーマ検証ユーティリティ、クリップボード処理ユーティリティ、TS/Lint/Format設定。
- **分離するもの（各 `apps/*`）**: Astro/Svelteコンポーネント一式、Tailwind CSS v4 `@theme` トークン、フォント・配色、文言コピー・ふりがな、SEO/OGPメタデータ、`wrangler.jsonc`。アプリ間相互参照と相対パス越境（`../../`）はESLint `no-restricted-imports` で禁止する。

### 2ドメイン独立デプロイ構成（確定）

- **ホスティング＆CI/CD**: **Cloudflare Workers Static Assets + GitHub Actions**。Cloudflare公式が新規静的サイトに Workers を推奨しており（[Cloudflare Pages Framework guides](https://developers.cloudflare.com/pages/framework-guides/)）、静的アセットへのリクエストは**無料・無制限**（[Static Assets Billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)）。GitHub Actions は `ci.yml`（5並列ジョブ、E2E除外）とアプリ別デプロイ `deploy-kids.yml` / `deploy-parents.yml`（差分判定＋`environment: production`＋SHAピン留め）の3ワークフロー＋Composite Actions（`setup` / `deploy-worker`）で構成する。
- **設定方針**:
  - `apps/kids/wrangler.jsonc` と `apps/parents/wrangler.jsonc` にそれぞれ `assets.directory: "./dist"` を定義（Worker JSスクリプト不要）。
  - 初期公開は **仮の `*.workers.dev` サブドメイン** で2つの独立した Workers プロジェクトとしてデプロイし、独自ドメイン・DNSは後から追加する。
  - URL規約は **`trailingSlash: 'always'`** に統一する。
  - **保護者版 → 子ども版の一方向リンクを配置**（`PUBLIC_KIDS_SITE_URL` が未設定時は本番 `workers.dev` URL へフォールバック。子ども版からは保護者版へリンクしない）。

---

## 3. データモデル・インターフェース定義

### 共通ドメイン型・定数（`packages/shared`）

全マスタデータは `as const satisfies` と `readonly` で不変性を保証する。

```ts
// packages/shared/src/types/domain.ts
export type StepId = 0 | 1 | 2 | 3 | 4;
export type TargetLength = 400 | 800 | 1200;
export type ParagraphNumber = 1 | 2 | 3 | 4;

export interface ParagraphAllocation {
  readonly number: ParagraphNumber;
  readonly chars: number;
  readonly ratioLabel: string; // 例: "約17%", "25%", "約33%"
  readonly isMain: boolean; // 第3段落のみ true
}

// packages/shared/src/constants/paragraphs.ts
export const PARAGRAPH_ALLOCATIONS = {
  1200: [
    { number: 1, chars: 200, ratioLabel: '約17%', isMain: false },
    { number: 2, chars: 300, ratioLabel: '25%', isMain: false },
    { number: 3, chars: 400, ratioLabel: '約33%', isMain: true },
    { number: 4, chars: 300, ratioLabel: '25%', isMain: false },
  ],
  800: [
    { number: 1, chars: 150, ratioLabel: '約19%', isMain: false },
    { number: 2, chars: 200, ratioLabel: '25%', isMain: false },
    { number: 3, chars: 250, ratioLabel: '約31%', isMain: true },
    { number: 4, chars: 200, ratioLabel: '25%', isMain: false },
  ],
  400: [
    { number: 1, chars: 60, ratioLabel: '15%', isMain: false },
    { number: 2, chars: 100, ratioLabel: '25%', isMain: false },
    { number: 3, chars: 140, ratioLabel: '35%', isMain: true },
    { number: 4, chars: 100, ratioLabel: '25%', isMain: false },
  ],
} as const satisfies Record<TargetLength, readonly ParagraphAllocation[]>;
```

### アプリ固有データ型（各 `apps/*/src/data/`）

- **子ども向け（`apps/kids/src/data/`）**:
  - `FeelingCategoryId = 'happy' | 'sad' | 'angry' | 'scared' | 'body' | 'mixed'`
  - `FeelingCategory`: `{ readonly id: FeelingCategoryId; readonly label: string; readonly words: readonly { readonly word: string; readonly desc: string }[] }`
  - `ChallengeItem`: `readonly { readonly id: string; readonly prompt: string }[]`
  - **ふりがな方針**: データ駆動の語彙・お題は原則ひらがな主体（既存プロトタイプ準拠）とし、静的ガイド本文の難しい漢字（例：`表紙`、`設計図`、`原稿用紙`）は Astro コンポーネント内に `<ruby>表紙<rt aria-hidden="true">ひょうし</rt></ruby>` として記述する（読み上げ重複を防止）。
- **保護者向け（`apps/parents/src/data/`）**:
  - `QaCategory = 'all' | 'select' | 'stuck' | 'deep' | 'edit'`
  - `QaItem`: `{ readonly id: string; readonly cat: Exclude<QaCategory, 'all'>; readonly scene: string; readonly ng: string; readonly ok: string }`
  - `BoundaryRow`: `{ readonly stage: string; readonly ok: string; readonly ng: string }`
  - `TrainingRow`: `{ readonly timing: string; readonly method: string; readonly detail: string }`

### `localStorage` 永続化フォーマット

既存プロトタイプのキー名を維持しつつ、`version: 1` と型ガードによる安全復元・旧形式（`version` なし＝v0）マイグレーションを組み込む。

```ts
// 子ども向けキー: 'sho3_kids_bookreport_v1'
export interface KidsStoredState {
  version: 1;
  steps: [boolean, boolean, boolean, boolean, boolean];
  pickedWords: string[];
  targetLength: 400 | 800 | 1200; // MVP追加（既定値: 800）
  bookTitle: string;
  bookSummary: string;
  box1: string;
  box2: string;
  box3: string;
}

// 保護者向けキー: 'sho3_parent_guide_v1'
export interface ParentStoredState {
  version: 1;
  psteps: [boolean, boolean, boolean, boolean, boolean];
  iv1: string;
  iv2: string;
  iv3: string;
  iv4: string;
}
```

- **保存タイミング**: チェックボックス・語彙選択・字数モード切替は即時保存。テキスト入力欄は **300msデバウンス保存** とし、`pagehide` イベントで未保存バッファを即時フラッシュする。

---

## 4. 機能・UI/IA設計

### 画面構成と Svelte Islands 分割

説明文・見出し・静的表はすべて Astro 静的HTML（配信JS 0バイト）に留め、操作を伴う8機能のみ Svelte 5 Island とする。

| サイト | セクション                                                                 | 実装方式      | ハイドレーション                           | 主な責務・状態                                                             |
| :----- | :------------------------------------------------------------------------- | :------------ | :----------------------------------------- | :------------------------------------------------------------------------- |
| 子ども | ヘッダー／ピルナビ／3つのひみつ／3行日記例                                 | Astro静的     | なし                                       | セマンティックHTML＋`<ruby>`                                               |
| 子ども | 5ステップぼうけんマップ                                                    | Svelte Island | `client:load`                              | 進捗チェック5件、進捗率`$derived`、応援文変化                              |
| 子ども | きもちことばずかん                                                         | Svelte Island | `client:visible={{ rootMargin: '200px' }}` | 6タブ切替、語彙追加・削除（共有state更新）                                 |
| 子ども | 3つの箱メモメーカー＆設計図                                                | Svelte Island | `client:visible={{ rootMargin: '200px' }}` | 5入力欄、800/1200字切替、共有`pickedWords`反映、設計図生成・コピー・クリア |
| 子ども | たのしかったなしチャレンジ                                                 | Svelte Island | `client:visible={{ rootMargin: '200px' }}` | ランダムお題抽選（直前ID記憶で連続回避）                                   |
| 保護者 | ヘッダー／スティッキーナビ／つまずき理由／境界線表／普段のトレ表／参考文献 | Astro静的     | なし                                       | 比較バー・静的表・コールアウト・折りたたみ参考文献                         |
| 保護者 | 5ステップ伴走チェック                                                      | Svelte Island | `client:load`                              | チェック5件＋自動保存＋中断ルール                                          |
| 保護者 | 4段落構成配分ガイド                                                        | Svelte Island | `client:visible={{ rootMargin: '200px' }}` | 1,200字／800字タブ切替                                                     |
| 保護者 | 開いた質問＆OK/NG声かけ集                                                  | Svelte Island | `client:visible={{ rootMargin: '200px' }}` | 5ボタン場面フィルター（`$derived`で絞り込み）                              |
| 保護者 | 親子インタビュー・メモ帳                                                   | Svelte Island | `client:visible={{ rootMargin: '200px' }}` | Q1〜Q4自動保存、構造化コピー＋フォールバック、クリア                       |

> ※ ファーストビュー（`StepMap` / `ParentSteps`）のみ `client:load`、下部6コンポーネントは `client:visible={{ rootMargin: '200px' }}` による先読み段階ハイドレーションを採用（v2 最適化）。

### 子ども向け Island 間の状態共有（Svelte 5 Runes）

子ども向けサイトでは「きもちことばずかん」で選択した `pickedWords` が「3つの箱メモメーカー」の4段落設計図（第2段落ヒント）へ連動する。

- **採用方式**: `apps/kids/src/lib/kids-state.svelte.ts` に **`export const kidsDraft = $state<KidsStoredState>(...)`** の単一モジュール状態（`const` オブジェクト）を置き、両 Island から参照する（Svelte 5単一構成のため Nano Stores 追加不要、かつ両セクションを1つの巨大Islandに統合してHTML/JSが肥大化する弊害も回避）。
- **Hydration Mismatch & CLS 防止**: SSR時はデフォルト空値で骨格DOMを描画し、クライアントマウント後の `$effect` 内で `localStorage` から復元する。復元による急激な高さ変動を防ぐため、各Islandに適切な `min-height` を確保する。

### デザインシステム分離とアクセシビリティ（WCAG 2.1 AA）

各アプリの `src/styles/global.css` にて Tailwind CSS v4 `@theme` を独立定義する。

- **子ども向け配色改善（既存プロトタイプのコントラスト不足修正・確定）**:
  - 既存プロトタイプはオレンジ（`#FF8A3D`: 白文字比 2.35:1）や空色（`#38BDF8`: 2.14:1）の上に白文字を載せており WCAG 2.1 AA（4.5:1）未達。
  - **決定**: ポップで明るい子ども向けトーンを維持するため、CTAボタン・選択中タブ・バッジを含め **濃色文字 `#1F2937` ＋ 現行オレンジ `#FF8A3D`（6.26:1）／空色 `#38BDF8`／ピンク `#FB7185`（5.45:1）** に統一し、オレンジ／パステル背景上の白文字を禁止する。`placeholder` も `#4B5563` 以上に統一。
- **保護者向け配色・視認性**:
  - 既存プロトタイプのネイビー `#1E3A5F`（11.50:1）・ブルー `#2563EB`（5.17:1）・ティール `#0F766E`（5.47:1）・ローズ `#BE123C`（6.29:1）は全色 AA 準拠のためそのまま踏襲。
  - スティッキーナビ（`position: sticky`）のアンカー遷移でセクション見出しが隠れないよう `scroll-margin-top`（ナビ実測高＋16px）を設定し、`@media print` ではナビ・ボタン非表示と `break-inside: avoid` を適用。
- **操作性・支援技術**:
  - 全ボタン・タブ・チェックボックスのタップ領域は **`min-h-[44px] min-w-[44px]`**。
  - タブUIは `role="tablist"` / `role="tab"` / `aria-selected` と矢印キー移動を実装し、全操作要素に 2px 以上の `focus-visible` リングを付与。
  - 進捗更新・コピー完了・お題抽選の動的変更は `aria-live="polite"` 領域で通知。
  - フィルター切替時のレイアウトジャンプ防止に `scrollbar-gutter: stable` とリスト領域の最小高さを確保。

### エッジケース・エラーハンドリング方針

1. **iOS Safari 入力ズーム＆ソフトキーボード対策**: 全 `input` / `textarea` のフォントサイズを **`16px` 以上**（子ども向けは 16px〜18px）に固定。画面下部の `position: fixed` バーは配置せず通常フローとする。日本語IME変換中の誤発火を防ぐため、Enter系ハンドラを使う場合は `event.isComposing || event.keyCode === 229` で二重ガードする。
2. **`localStorage` 無効・容量超過・破損JSON**: 起動時の読み書きテストに失敗または `QuotaExceededError` 発生時は **インメモリ保持へ自動退避** し、画面上部に非破壊バナー（「このブラウザでは自動保存できない状態です。メモはコピーして残してね」）を表示。破損JSONは `try/catch`＋スキーマ検証で既定値へ安全リセット。Safari ITP の7日間自動削除リスクに備え、コピー利用を促す案内を併記。
3. **クリップボードAPI失敗フォールバック**: `navigator.clipboard.writeText()` はクリックハンドラ内で非同期処理を挟まず即座に呼び出す。非HTTPS環境や権限拒否で失敗した場合は、**全選択状態の読み取り専用テキストエリアを含むフォールバック領域**を表示し「長押し／Ctrl+Cでコピー」へ誘導する。
4. **誤操作・連打・長文対策**: お題抽選や追加ボタンに300msスロットルを設定。長文・連続英数字の横はみ出しを `min-w-0` + `overflow-wrap: anywhere` で防止。文字数処理が必要な場合は `Array.from()` / `Intl.Segmenter` を使用。**「ぜんぶけす／メモをクリア」は `window.confirm()` を廃止し、ネイティブ `<dialog>`（`showModal()`）による2段階確認モーダル**（子ども版は `pickedWords` を残す旨を明記）で誤消去事故を防ぐ。

---

## 5. リスク一覧と対策

| 分類                     | リスク内容                                                            | 発生時の影響                                                                                                 | 具体的な回避策                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| :----------------------- | :-------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **技術（最重要）**       | TypeScript 7.x（Goネイティブ版）が意図せず導入される                  | `svelte-check` がクラッシュし型チェックが通らない                                                            | `package.json` / `catalog:` で **`typescript: "~6.0.3"`** に明示固定し、`--frozen-lockfile` を徹底。                                                                                                                                                                                                                                                                                                                                                                                                         |
| **運用・アーキテクチャ** | 2ドメイン独立運用による設定二重管理・ドメイン取り違え                 | OGPや `canonical` に相手サイトURLが混入、またはビルド設定漏れ                                                | 各 `apps/*` で `site` と `wrangler.jsonc` を分離し、ビルド後スクリプトで `dist/` 内の `canonical` / `sitemap-0.xml` のドメイン一致を機械検査。                                                                                                                                                                                                                                                                                                                                                               |
| **UX・親子実態**         | 別ドメインで `localStorage` 非共有＋親スマホ→子iPadの別端末分断       | 親のメモが子ども側へ自動反映されず二度手間になる                                                             | 別ドメイン同期は追いかけず、保護者側「構造化テキストコピー」＋子ども側「親の代筆／音声入力推奨」の現実的運用に割り切る（※1ドメイン統合の選択肢は第7章で判断）。                                                                                                                                                                                                                                                                                                                                              |
| **移植漏れ**             | 再構築時にプロトタイプの細部が抜け落ちる                              | 教育的価値（付箋3〜5枚限定法、`マジック・ツリーハウス`目安、応援文変化、設計図への気持ちことば反映等）が劣化 | 実装前に既存HTML2点から「移植必須チェックリスト」を抽出し、Playwright＋目視受入テストで全項目照合。                                                                                                                                                                                                                                                                                                                                                                                                          |
| **セキュリティ**         | 自由入力の設計図生成でXSS混入、またはCSPによるAstro/Svelteブロック    | 入力文字列によるスクリプト実行、または本番でJSが動かなくなる                                                 | Svelteの `{@html}` と `innerHTML` をESLintで全面禁止。Astro v7 の `security.csp: true`（`<meta>` CSP）と競合しないよう `public/_headers` の CSP は `frame-ancestors 'none'` に留め、拡張 `Permissions-Policy`（`payment=(), usb=(), magnetometer=(), gyroscope=()` 等）と `Cross-Origin-Opener-Policy: same-origin` を設定。`wrangler.jsonc` の `observability.traces.enabled: false`、`src/pages/robots.txt.ts` 動的生成でプライバシーと移行性を両立し、Playwrightで `securitypolicyviolation` ゼロを確認。 |
| **ビルド環境**           | Node 25+/pnpm 11+ の仕様変更トラップ・Cloudflare無料同時ビルド上限(1) | CIで `corepack enable` や `.npmrc` が効かず失敗、またはデプロイ待ち増加                                      | Corepack非依存で `pnpm-workspace.yaml` の `engineStrict: true` を使用し、Build watch paths で不要ビルドを除外。                                                                                                                                                                                                                                                                                                                                                                                              |

---

## 6. 実装ステップと検証・完了条件

### 実装順序（段階的ビルド＆検証）

1. **Step 0: モノレポ基盤＆ツールチェーン疎通**
   - `pnpm-workspace.yaml`（`catalog:`、`engineStrict: true`）、`tsconfig.base.json`、ESLint/Prettier、`.node-version` を構築。
   - `packages/shared`・`apps/kids`・`apps/parents` の最小スケルトンを作成し、`pnpm install --frozen-lockfile` → `pnpm audit` → Lint → `astro check` / `tsc` → 両アプリビルドが **ゼロエラー・ゼロ警告** で通ることを確認。
2. **Step 1: `packages/shared` 実装と単体テスト**
   - 5ステップID、4段落配分定数（1,200/800字）、`localStorage` 安全ラッパー（v0→v1移行・破損耐性・インメモリ退避）、クリップボードヘルパーを実装し、Vitest でカバレッジ確保。
3. **Step 2: 子ども向けサイト（`apps/kids`）移植・拡張**
   - テーマCSS（WCAG改善配色）、静的セクション（`<ruby>`対応）、4つの Svelte 5 Islands、`kids-state.svelte.ts` 状態共有、800/1,200字切替、設計図コピー、Undoクリアを実装。
4. **Step 3: 保護者向けサイト（`apps/parents`）移植・拡張**
   - テーマCSS（`@media print` 含む）、静的セクション、4つの Svelte 5 Islands、構造化コピー＋フォールバック、Undoクリアを実装。
5. **Step 4: SEO/OGP・セキュリティヘッダー・品質検証**
   - `canonical`、`og:*`（1200×630 PNG）、`favicon` / PNGアイコン、`JSON-LD`、`robots.txt`（`Sitemap:` 付き）、`@astrojs/sitemap`、`public/_headers`（HSTS・`frame-ancestors 'none'` 含む）を整備（2サイト完全独立・相互リンクなし）。
6. **Step 5: 実環境（2ドメイン）デプロイ＆実機通し確認**
   - Cloudflare Workers Static Assets へ2プロジェクト登録・Build watch paths 設定・プレビュー確認→本番デプロイ。

### テスト戦略

- **単体テスト（Vitest）**: `packages/shared` の全純粋関数（4段落配分データ整合性、`localStorage` 正常/破損退避/`version > 1` 保護/上限切り詰め/旧形式/例外時退避、テキスト整形・乱数境界・連続お題回避）に加え、`apps/kids`（`blueprint.test.ts`, `kids-state.test.ts`）および `apps/parents`（`parents-state.test.ts`）の状態管理・設計図ロジックを検証。
- **スモークE2Eテスト（Playwright：ローカル実行専用・CI除外）**:
  - 子ども向け：ステップチェック→進捗バー変化→リロード永続化→きもち単語選択→3つの箱入力→800/1,200字切替→設計図生成＆きもち反映確認→コピー＆クリア（Undo）。
  - 保護者向け：ステップチェック永続化→4段落800/1,200字切替→OK/NG場面フィルター切替→インタビューメモ入力・リロード復元・コピー＆クリア。
  - 共通：コンソールエラー0、`securitypolicyviolation` 0、404 0、OGP/`canonical` 出力と本番ドメイン一致。

### 出荷前品質ゲート（完了条件）

以下をすべてクリアして完了とする：

- [ ] `pnpm install --frozen-lockfile` 成功
- [ ] `pnpm audit --audit-level=high` で脆弱性ゼロ
- [ ] Lint（`{@html}` / `innerHTML` / 越境import禁止ルール含む）・Format チェックがゼロエラー／ゼロ警告
- [ ] `astro check` および `tsc --noEmit` が両アプリ・shared ともにゼロエラー
- [ ] Vitest 全テストパス、Playwright スモークテスト全パス
- [ ] `dist/` 静的検査：`localhost`・`example.com`・`TODO`・未置換プレースホルダが残存していないこと、両サイトの `canonical` / `sitemap-0.xml` が各自の本番ドメインと一致すること
- [ ] **プロトタイプ移植照合**：ふりがな、付箋3〜5枚限定法（入れ替え制）＋王さま1枚選抜、`マジック・ツリーハウス`目安、応援メッセージ変化、設計図への気持ちことば反映、反対ことばハンターが漏れなく動作すること
- [ ] **実機確認**：iPhone（Safari）と iPad または Android Chrome で入力ズームなし・キーボード表示崩れなし・タップしやすさ・クリップボードコピー・印刷プレビュー（保護者版）を1往復確認

---

## 7. 確定済みの意思決定事項（未確定事項ゼロ）

以下の全項目が確定済みであり、即座に設計確定・実装フェーズへ着手可能。

| 項目                           | 決定事項                                                                                                  |
| :----------------------------- | :-------------------------------------------------------------------------------------------------------- |
| サイト構成・ドメイン分離       | **2ドメイン独立運用**（`apps/kids`・`apps/parents`・`packages/shared` のモノレポ、`localStorage` 非共有） |
| ホスティング＆CI/CD            | **Cloudflare Workers Static Assets + GitHub Actions**（並列ビルド・CI品質ゲート一元化・Secrets管理）      |
| 本番ドメインの扱い             | 初期公開は **仮の `*.workers.dev` サブドメイン**（独自ドメイン・DNS設定は後から追加）                     |
| 2サイト間のリンク方針          | **保護者版 → 子ども版の一方向リンクのみ**（子ども版は独立維持、`localStorage` 非共有）                    |
| URL末尾スラッシュ規約          | **`trailingSlash: 'always'`** に統一                                                                      |
| Node.js バージョン             | **Node.js 26 LTS**（pnpm v12、Corepack非同梱）                                                            |
| 子ども向け設計図デフォルト字数 | **800字**（400字・1,200字へワンタップ切替可）                                                             |
| クリアボタン誤操作防止         | **カスタム2段階確認モーダル**（「ほんとうにけす？」等）                                                   |
| 子ども向けCTA・バッジ配色      | **濃色文字 `#1F2937` ＋ 現行オレンジ `#FF8A3D`**（WCAG 2.1 AA 6.26:1達成、明るいトーン維持）              |
| OGP画像（1200×630）            | **各サイト専用のシンプルな静的OGP画像をSVG/PNGで同梱**                                                    |
| フッター・JSON-LD運営者表記    | **運営者名またはGitHubリポジトリリンク（`omega-takai/third-grade-book-report`）を表記**                   |
