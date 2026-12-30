import { expect, test } from '@playwright/test';

const KIDS_ORIGIN = ['http:/', '127.0.0.1:44321'].join('/');
const KIDS_URL = `${KIDS_ORIGIN}/`;

test.describe('子ども向けサイト主要フロー', () => {
  test('ステップ進捗・リロード復元・きもちことば・3つの箱・800/1200切替・設計図生成＆コピー・2段階クリアが通しで動く', async ({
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
    await page.goto(KIDS_URL, { waitUntil: 'networkidle' });

    // OGP画像の200確認
    const ogRes = await page.request.get(`${KIDS_URL}og-image.png`);
    expect(ogRes.status()).toBe(200);

    // JSON-LD が未エスケープの有効なJSONとして出力されていること
    const jsonLdRaw = await page.locator('script[type="application/ld+json"]').textContent();
    expect(jsonLdRaw).not.toBeNull();
    const jsonLdData = JSON.parse(jsonLdRaw!);
    expect(jsonLdData['@context']).toBe('https://schema.org');
    expect(jsonLdData['@type']).toBe('WebSite');
    expect(jsonLdData.url).toBe(
      'https://third-grade-book-report-kids.omega-playground.workers.dev/'
    );

    // ステップチェック → 進捗バー変化
    await page.getByTestId('kids-step-0').check();
    await expect(page.getByTestId('progress-text')).toContainText('1 / 5 くりあ！');
    await expect(page.getByTestId('progress-bar')).toHaveClass(/w-1\/5/);

    // リロード復元確認
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByTestId('kids-step-0')).toBeChecked();
    await expect(page.getByTestId('progress-text')).toContainText('1 / 5 くりあ！');

    // きもちことば選択
    const feelingBtn = page.getByTestId('word-chip-ほっとした');
    await feelingBtn.scrollIntoViewIfNeeded();
    await feelingBtn.click();
    await expect(page.getByTestId('picked-list')).toContainText('ほっとした');

    // デフォルト800字確認 → 1,200字へ切替
    await expect(page.getByTestId('kids-length-800')).toHaveAttribute('aria-selected', 'true');
    await page.getByTestId('kids-length-1200').click();
    await expect(page.getByTestId('kids-length-1200')).toHaveAttribute('aria-selected', 'true');

    // 3つの箱入力
    await page.locator('#bookTitle').fill('ルドルフとイッパイアッテナ');
    await page.locator('#bookSummary').fill('まいごのくろねこが家をさがすお話');
    await page.locator('#box1').fill('きゅうしょくをひとりで食べた場面');
    await page.locator('#box2').fill('2年生のクラスがえでさびしかった経験');
    await page.locator('#box3').fill('あしたは自分からあいさつしてみる');

    // 設計図生成＆きもちことば反映確認
    await page.getByTestId('build-blueprint-btn').click();
    const blueprint = page.getByTestId('kids-blueprint');
    await expect(blueprint).toBeVisible();
    await expect(blueprint).toContainText('1,200字');
    await expect(blueprint).toContainText('400字くらい');
    await expect(page.getByTestId('blueprint-feelings')).toContainText('ほっとした');

    // 設計図コピー確認
    await page.getByTestId('kids-copy-blueprint-btn').click();
    await expect(page.getByTestId('kids-copy-status')).toBeVisible();

    // カスタム2段階確認モーダルでクリア（キャンセル→確定）
    await page.getByTestId('kids-clear-btn').click();
    await expect(page.getByTestId('kids-clear-modal')).toBeVisible();
    await page.getByTestId('kids-clear-cancel').click();
    await expect(page.locator('#bookTitle')).toHaveValue('ルドルフとイッパイアッテナ');

    await page.getByTestId('kids-clear-btn').click();
    await page.getByTestId('kids-clear-confirm').click();
    await expect(page.locator('#bookTitle')).toHaveValue('');
    await expect(blueprint).toBeHidden();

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
