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

test.describe('保護者向けサイト', () => {
  test('ステップ復元・4段落切替（h3階層）・OK/NGフィルター・JSON-LD/OGP・UI品質が正しい', async ({
    page,
  }) => {
    const { consoleErrors, failed404 } = await attachErrorCollectors(page);
    await page.goto(PARENTS_URL, { waitUntil: 'load' });
    await expect(page.getByTestId('parents-para-grid')).toBeVisible();

    const ogRes = await page.request.get(`${PARENTS_URL}og-image.png`);
    expect(ogRes.status()).toBe(200);

    const jsonLdRaw = await page.locator('script[type="application/ld+json"]').textContent();
    expect(jsonLdRaw).not.toBeNull();
    const jsonLdData = JSON.parse(jsonLdRaw!);
    expect(jsonLdData['@context']).toBe('https://schema.org');
    expect(jsonLdData['@type']).toBe('WebSite');
    expect(jsonLdData.url).toBe(
      'https://third-grade-book-report-parents.omega-playground.workers.dev/'
    );

    // ステップチェック → リロード復元
    await page.getByTestId('parent-step-0').check();
    await page.reload({ waitUntil: 'load' });
    await expect(page.getByTestId('parent-step-0')).toBeChecked();

    // 4段落 1,200字 ↔ 800字 切替 & 見出し h3 確認
    await expect(page.getByTestId('parents-para-grid').locator('h3')).toHaveCount(4);
    await expect(page.getByTestId('parents-para-grid')).toContainText('400字');
    await page.getByTestId('parents-mode-800').click();
    await expect(page.getByTestId('parents-para-grid')).toContainText('250字');
    await page.getByTestId('parents-mode-1200').click();
    await expect(page.getByTestId('parents-para-grid')).toContainText('400字');

    // OK/NG場面フィルター切替 → 再クリックで全7件復帰
    await page.getByTestId('qa-filter-select').click();
    await expect(page.locator('[data-testid^="qa-card-"]')).toHaveCount(2);
    await page.getByTestId('qa-filter-select').click();
    await expect(page.locator('[data-testid^="qa-card-"]')).toHaveCount(7);

    // フォントサイズ16px以上・横はみ出しゼロ・CSP違反ゼロ確認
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

  test('インタビューメモの自動保存・リロード復元・コピー本文・dialogのEscape閉じ＆クリアが動く', async ({
    page,
    context,
  }) => {
    const { consoleErrors, failed404 } = await attachErrorCollectors(page);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(PARENTS_URL, { waitUntil: 'load' });
    await expect(page.locator('#iv1')).toBeVisible();

    await page.locator('#iv1').fill('給食をひとりで食べる場面');
    await page.locator('#iv3').fill('2年生のクラス替えで不安だった');

    // 固定待機ではなく localStorage への反映をポーリング確認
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
    await expect(page.locator('#iv1')).toHaveValue('給食をひとりで食べる場面');
    await expect(page.locator('#iv3')).toHaveValue('2年生のクラス替えで不安だった');

    // コピー本文を検証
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
    await expect(page.getByTestId('interview-storage-warning')).toBeVisible();

    await page.getByTestId('parents-copy-btn').click();
    await expect(page.getByTestId('parents-copy-fallback')).toBeVisible();
    await expect(page.locator('#parentsFallbackCopy')).toHaveValue(/【親子インタビューメモ】/);
  });
});
