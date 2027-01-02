const DEFAULT_KIDS_SITE_URL = 'https://third-grade-book-report-kids.omega-playground.workers.dev/';

/** 子ども向けサイトのセクションアンカー */
export type KidsSectionHash = 'secrets' | 'steps' | 'feelings' | 'memo' | 'games';

/** 子ども向けサイトの公開URLを返す（PUBLIC_KIDS_SITE_URL があれば優先） */
export function getKidsSiteUrl(hash?: KidsSectionHash): string {
  const configured = import.meta.env['PUBLIC_KIDS_SITE_URL'];
  const raw =
    typeof configured === 'string' && configured.trim().length > 0
      ? configured.trim()
      : DEFAULT_KIDS_SITE_URL;
  const base = raw.endsWith('/') ? raw : `${raw}/`;
  return hash ? `${base}#${hash}` : base;
}
