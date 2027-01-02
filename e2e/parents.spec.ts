import { expect, test, type Page } from '@playwright/test';

const PARENTS_ORIGIN = ['http:/', '127.0.0.1:44322'].join('/');
const PARENTS_URL = `${PARENTS_ORIGIN}/`;
const PARENTS_STORAGE_KEY = 'sho3_parent_guide_v1';

async function attachErrorCollectors(page: Page) {
  const consoleErrors: string[] = [];
  const failed404: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    consoleErrors.push(err.message);
  });
  page.on('response', (res) => {
    if (res.status() === 404) {
      failed404.push(res.url());
    }
  });
  await page.addInitScript(() => {
    window.addEventListener('securitypolicyviolation', (e) => {
      (window as unknown as { __cspViolations?: string[] }).__cspViolations = [
        ...((window as unknown as { __cspViolations?: string[] }).__cspViolations ?? []),
        `${e.violatedDirective}: ${e.blockedURI}`,
      ];
    });
  });

  return { consoleErrors, failed404 };
}

async function scrollAndWaitHydrated(page: Page, sectionSelector: string): Promise<void> {
  const section = page.locator(sectionSelector);
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator('astro-island:not([ssr])')).toBeAttached();
}

test.describe('保護者向けサイト', () => {
  test('ステップ復元・合理的配慮・中断ルール・4段落切替・OK/NG・参考文献・JSON-LD/robotsが正しい', async ({
    page,
  }) => {
    const { consoleErrors, failed404 } = await attachErrorCollectors(page);
    await page.goto(PARENTS_URL, { waitUntil: 'load' });
    await expect(page.getByTestId('parents-accommodations')).toBeVisible();
    await expect(page.getByTestId('parents-stop-rule')).toBeVisible();
    await expect(page.getByTestId('parents-kids-site-link')).toHaveAttribute(
      'href',
      'https://third-grade-book-report-kids.omega-playground.workers.dev/'
    );
    const sectionOrder = await page.evaluate(() =>
      Array.from(document.querySelectorAll('main > section[id]')).map((el) => el.id)
    );
    expect(sectionOrder.indexOf('interview')).toBeLessThan(sectionOrder.indexOf('structure'));
    expect(sectionOrder.indexOf('structure')).toBeLessThan(sectionOrder.indexOf('questions'));

    const ogRes = await page.request.get(`${PARENTS_URL}og-image.png`);
    expect(ogRes.status()).toBe(200);

    const robotsRes = await page.request.get(`${PARENTS_URL}robots.txt`);
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain('Sitemap:');

    const jsonLdRaw = await page.locator('script[type="application/ld+json"]').textContent();
    if (jsonLdRaw === null) {
      throw new Error('JSON-LD script text is null');
    }
    const jsonLdData = JSON.parse(jsonLdRaw);
    expect(jsonLdData['@context']).toBe('https://schema.org');
    expect(jsonLdData['@type']).toBe('WebSite');
    expect(jsonLdData.url).toBe(
      'https://third-grade-book-report-parents.omega-playground.workers.dev/'
    );

    // ステップチェック → リロード復元
    await page.getByTestId('parent-step-0').check();
    await page.reload({ waitUntil: 'load' });
    await expect(page.getByTestId('parent-step-0')).toBeChecked();

    // 4段落 1,200字 ↔ 800字 ↔ 400字 切替 & 見出し h3 & aria-controls 確認
    await scrollAndWaitHydrated(page, '#structure');
    await expect(page.getByTestId('parents-para-grid').locator('h3')).toHaveCount(4);
    await expect(page.getByTestId('parents-mode-1200')).toHaveAttribute(
      'aria-controls',
      'parents-panel-1200'
    );
    await expect(page.getByTestId('parents-para-grid')).toContainText('400字');
    await page.getByTestId('parents-mode-800').click();
    await expect(page.getByTestId('parents-para-grid')).toContainText('250字');
    await page.getByTestId('parents-mode-400').click();
    await expect(page.getByTestId('parents-mode-400')).toHaveAttribute(
      'aria-controls',
      'parents-panel-400'
    );
    await expect(page.getByTestId('parents-para-grid')).toContainText('140字');

    // OK/NG場面フィルター切替 → 再クリックで全8件復帰
    await scrollAndWaitHydrated(page, '#questions');
    await page.getByTestId('qa-filter-select').click();
    await expect(page.locator('[data-testid^="qa-card-"]')).toHaveCount(3);
    await page.getByTestId('qa-filter-select').click();
    await expect(page.locator('[data-testid^="qa-card-"]')).toHaveCount(8);

    // 参考文献折りたたみ開閉
    const refs = page.getByTestId('parents-references-details');
    await refs.scrollIntoViewIfNeeded();
    await expect(refs).not.toHaveAttribute('open', '');
    await refs.locator('summary').click();
    await expect(refs).toHaveAttribute('open', '');

    // UI品質チェック
    const uiCheck = await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input[type="text"], textarea'));
      const minFontSize = Math.min(
        ...inputs.map((el) => parseFloat(window.getComputedStyle(el).fontSize))
      );
      const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
      const violations =
        (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [];
      return { minFontSize, overflow, violations };
    });

    expect(uiCheck.minFontSize).toBeGreaterThanOrEqual(16);
    expect(uiCheck.overflow).toBe(false);
    expect(consoleErrors).toEqual([]);
    expect(failed404).toEqual([]);
    expect(uiCheck.violations).toEqual([]);
  });

  test('インタビューメモ空コピー抑止・自動保存・復元・コピー本文・dialogのEscape閉じ', async ({
    page,
    context,
  }) => {
    const { consoleErrors, failed404 } = await attachErrorCollectors(page);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`${PARENTS_URL}#interview`, { waitUntil: 'load' });
    await expect(page.locator('#interview astro-island:not([ssr])')).toBeAttached();
    await expect(page.locator('#iv1')).toBeVisible();

    // 空入力時のコピーでは手動フォールバック欄を出さない
    await page.getByTestId('parents-copy-btn').click();
    await expect(page.getByTestId('parents-copy-status')).toContainText(
      'まずメモを入力してください'
    );
    await expect(page.getByTestId('parents-copy-fallback')).toBeHidden();

    await page.locator('#iv1').fill('給食をひとりで食べる場面');
    await page.locator('#iv3').fill('2年生のクラス替えで不安だった');

    await expect
      .poll(async () => {
        const raw = await page.evaluate(
          (key) => window.localStorage.getItem(key),
          PARENTS_STORAGE_KEY
        );
        return raw ? (JSON.parse(raw).iv3 as string) : '';
      })
      .toBe('2年生のクラス替えで不安だった');

    await page.reload({ waitUntil: 'load' });
    await scrollAndWaitHydrated(page, '#interview');
    await expect(page.locator('#iv1')).toHaveValue('給食をひとりで食べる場面');
    await expect(page.locator('#iv3')).toHaveValue('2年生のクラス替えで不安だった');

    await page.getByTestId('parents-copy-btn').click();
    await expect(page.getByTestId('parents-copy-status')).toBeVisible();
    const copiedText = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiedText).toContain('① 心に残った場面：給食をひとりで食べる場面');
    expect(copiedText).toContain('③ 自分に似た経験：2年生のクラス替えで不安だった');

    // ネイティブ <dialog> Escape 閉じ → 確定クリア
    await page.getByTestId('parents-clear-btn').click();
    const modal = page.getByTestId('parents-clear-modal');
    await expect(modal).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
    await expect(page.locator('#iv1')).toHaveValue('給食をひとりで食べる場面');

    await page.getByTestId('parents-clear-btn').click();
    await page.getByTestId('parents-clear-confirm').click();
    await expect(page.locator('#iv1')).toHaveValue('');
    await expect(page.locator('#iv3')).toHaveValue('');

    expect(consoleErrors).toEqual([]);
    expect(failed404).toEqual([]);
  });

  test('ストレージ異常バナー（Steps/InterviewMemo）とコピー失敗フォールバックが表示される', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const origSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (...args) {
        if (args[0]?.startsWith('sho3_parent_guide_v1')) {
          throw new DOMException('Quota exceeded', 'QuotaExceededError');
        }
        return origSetItem.apply(this, args);
      };
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async () => {
            throw new DOMException('Denied', 'NotAllowedError');
          },
        },
        configurable: true,
      });
    });

    await page.goto(PARENTS_URL, { waitUntil: 'load' });
    await expect(page.getByTestId('parents-storage-warning')).toBeVisible();
    await scrollAndWaitHydrated(page, '#interview');
    await expect(page.getByTestId('interview-storage-warning')).toBeVisible();

    await page.locator('#iv1').fill('フォールバック確認メモ');
    await page.getByTestId('parents-copy-btn').click();
    await expect(page.getByTestId('parents-copy-fallback')).toBeVisible();
    await expect(page.locator('#parentsFallbackCopy')).toHaveValue(/【親子インタビューメモ】/);
  });

  test('理論・根拠の説明ページ（ハブ＋詳細4ページ）が正常表示・遷移できエラーゼロ', async ({
    page,
  }) => {
    const { consoleErrors, failed404 } = await attachErrorCollectors(page);
    await page.goto(PARENTS_URL, { waitUntil: 'load' });
    await page.getByTestId('parents-theory-link').click();
    await expect(page).toHaveURL(/\/theory\/$/);

    const theoryPaths = [
      '/theory/',
      '/theory/writing-development/',
      '/theory/writing-instruction/',
      '/theory/parent-involvement/',
      '/theory/accommodations-and-tools/',
    ];

    for (const theoryPath of theoryPaths) {
      const res = await page.goto(`${PARENTS_ORIGIN}${theoryPath}`, { waitUntil: 'load' });
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('nav[aria-label="パンくずリスト"]')).toBeVisible();
      const layoutCheck = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        violations: (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
      }));
      expect(layoutCheck.overflow).toBe(false);
      expect(layoutCheck.violations).toEqual([]);
    }

    expect(consoleErrors).toEqual([]);
    expect(failed404).toEqual([]);
  });
});
