import { expect, test } from '@playwright/test';

const PARENTS_ORIGIN = ['http:/', '127.0.0.1:44322'].join('/');
const PARENTS_URL = `${PARENTS_ORIGIN}/`;

test.describe('保護者向けサイト主要フロー', () => {
  test('ステップ復元・4段落800/1200切替・OK/NGフィルター再クリック復帰とY座標安定・インタビューメモ復元＆コピー・2段階クリアが通しで動く', async ({
    page,
    context,
  }) => {
    const consoleErrors: string[] = [];
    const failed404: string[] = [];
    const cspViolations: string[] = [];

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

    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(PARENTS_URL, { waitUntil: 'networkidle' });

    // OGP画像の200確認
    const ogRes = await page.request.get(`${PARENTS_URL}og-image.png`);
    expect(ogRes.status()).toBe(200);

    // JSON-LD が未エスケープの有効なJSONとして出力されていること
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
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByTestId('parent-step-0')).toBeChecked();

    // 4段落 1,200字 ↔ 800字 切替
    await expect(page.getByTestId('parents-para-grid')).toContainText('400字');
    await page.getByTestId('parents-mode-800').click();
    await expect(page.getByTestId('parents-para-grid')).toContainText('250字');
    await page.getByTestId('parents-mode-1200').click();
    await expect(page.getByTestId('parents-para-grid')).toContainText('400字');

    // OK/NG場面フィルター切替 → 再クリックで全件復帰＋Y座標ガタつきなし確認
    const filterBar = page.getByTestId('qa-filter-bar');
    await filterBar.scrollIntoViewIfNeeded();
    const yBefore = (await filterBar.boundingBox())!.y;

    await page.getByTestId('qa-filter-select').click();
    await expect(page.locator('[data-testid^="qa-card-"]')).toHaveCount(2);
    const yAfterFilter = (await filterBar.boundingBox())!.y;
    expect(Math.abs(yAfterFilter - yBefore)).toBeLessThanOrEqual(2);

    // 選択中ボタンを再クリックして全7件に復帰
    await page.getByTestId('qa-filter-select').click();
    await expect(page.locator('[data-testid^="qa-card-"]')).toHaveCount(7);

    // インタビューメモ入力 → デバウンス保存 → リロード復元
    await page.locator('#iv1').fill('給食をひとりで食べる場面');
    await page.locator('#iv3').fill('2年生のクラス替えで不安だった');
    await page.waitForTimeout(450);

    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('#iv1')).toHaveValue('給食をひとりで食べる場面');
    await expect(page.locator('#iv3')).toHaveValue('2年生のクラス替えで不安だった');

    // コピー確認
    await page.getByTestId('parents-copy-btn').click();
    await expect(page.getByTestId('parents-copy-status')).toBeVisible();

    // カスタム2段階確認モーダルでクリア（キャンセル→確定）
    await page.getByTestId('parents-clear-btn').click();
    await expect(page.getByTestId('parents-clear-modal')).toBeVisible();
    await page.getByTestId('parents-clear-cancel').click();
    await expect(page.locator('#iv1')).toHaveValue('給食をひとりで食べる場面');

    await page.getByTestId('parents-clear-btn').click();
    await page.getByTestId('parents-clear-confirm').click();
    await expect(page.locator('#iv1')).toHaveValue('');
    await expect(page.locator('#iv3')).toHaveValue('');

    // フォントサイズ16px以上・横はみ出しゼロ確認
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

    cspViolations.push(...uiCheck.violations);
    expect(uiCheck.minFontSize).toBeGreaterThanOrEqual(16);
    expect(uiCheck.overflow).toBe(false);
    expect(consoleErrors).toEqual([]);
    expect(failed404).toEqual([]);
    expect(cspViolations).toEqual([]);
  });
});
