/** 理論・根拠解説ページのメタ情報 */
export interface TheoryPageMeta {
  readonly slug: string;
  readonly href: string;
  readonly shortTitle: string;
  readonly title: string;
  readonly badge: string;
  readonly summary: string;
  readonly checkPoint: string;
  readonly primarySources: readonly string[];
}

/** 理論・根拠の検証ハブページ情報 */
export const THEORY_HUB_PAGE = {
  slug: 'index',
  href: '/theory/',
  shortTitle: '理論ハブ（全体）',
  title: '理論・根拠の検証ガイド｜小学3年生の読書感想文 サポートナビ',
  badge: '根拠・限界チェック',
  summary:
    '本ガイドが参照する書く発達モデル・ライティング指導メタ分析・保護者関与研究・公的調査・合理的配慮規定が、原典どおり正しく扱われているかを検証できるページ群です。',
} as const;

/** テーマ別 理論解説4ページ一覧 */
export const THEORY_DETAIL_PAGES: readonly TheoryPageMeta[] = [
  {
    slug: 'writing-development',
    href: '/theory/writing-development/',
    shortTitle: '① 書く発達・9歳の壁',
    title: '① 書く発達モデル・「9歳の壁」・公的調査の読み方',
    badge: '発達・公的調査',
    summary:
      'Scardamalia & Bereiter (1987) の知識陳述／知識変換モデル、いわゆる「9歳の壁」、学習指導要領および全国学力・学校読書調査の対象学年と限界を整理します。',
    checkPoint: '全国学力は小6・学校読書調査は小4〜6対象（小3の直接数値ではない）',
    primarySources: [
      'Scardamalia & Bereiter (1987)',
      '小学校学習指導要領（平成29年告示）解説 国語編',
      '令和8年度全国学力・学習状況調査',
      '第71回学校読書調査（2026年）',
    ],
  },
  {
    slug: 'writing-instruction',
    href: '/theory/writing-instruction/',
    shortTitle: '② ライティング指導メタ分析',
    title: '② ライティング指導メタ分析（Graham et al., 2012）',
    badge: '指導効果量',
    summary:
      '小学生（Grades 1–6）を対象としたメタ分析の主要効果量（方略指導・協働・成果目標・書く前の準備・ワープロ活用）と、日本語環境・時間区切りへ応用する際の限界を検証します。',
    checkPoint: 'ES = 0.76 は「成果目標」の効果量であり、1日1工程の時間区切りそのものではない',
    primarySources: ['Graham, McKeown, Kiuhara, & Harris (2012)'],
  },
  {
    slug: 'parent-involvement',
    href: '/theory/parent-involvement/',
    shortTitle: '③ 保護者関与・認識ギャップ',
    title: '③ 保護者関与の質と宿題研究（Pomerantz / Patall）',
    badge: '関わり方の質',
    summary:
      '「関わる量」ではなく「自律支援・プロセス志向・肯定的感情」という質を重視する知見と、小学生における構造化された伴走・親向けトレーニングの効果を整理します。',
    checkPoint: '「放任すべき」ではなく「どう関わるか」の学年差・質の違いが核心',
    primarySources: ['Pomerantz, Moorman, & Litwack (2007)', 'Patall, Cooper, & Robinson (2008)'],
  },
  {
    slug: 'accommodations-and-tools',
    href: '/theory/accommodations-and-tools/',
    shortTitle: '④ 合理的配慮・試行ツール',
    title: '④ 合理的配慮・公的規定と「試行ツール（経験則）」の区分',
    badge: '制度・区分',
    summary:
      '全国コンクール応募要項（第72回等）の特例規定、文科省の音声教材制度、令和4年通常学級調査の正しい読み方、および査読未確認の試行ツール6項目を明確に区別します。',
    checkPoint:
      '8.8% / 3.5% は確定診断率ではなく担任回答に基づく推定値。試行ツールは合わなければ不要',
    primarySources: [
      '青少年読書感想文全国コンクール応募要項',
      '文部科学省 音声教材（マルチメディアDAISY教科書）',
      '文部科学省 令和4年通常学級調査（2022年12月公表）',
    ],
  },
] as const;

/** サブナビゲーション用の全5ページ一覧 */
export const THEORY_NAV_ITEMS = [
  { href: THEORY_HUB_PAGE.href, shortTitle: THEORY_HUB_PAGE.shortTitle, slug: 'index' },
  ...THEORY_DETAIL_PAGES.map((page) => ({
    href: page.href,
    shortTitle: page.shortTitle,
    slug: page.slug,
  })),
] as const;
