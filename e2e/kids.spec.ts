import { expect, test, type Page } from '@playwright/test';

const KIDS_ORIGIN = ['http:/', '127.0.0.1:44321'].join('/');
const KIDS_URL = `${KIDS_ORIGIN}/`;
const KIDS_STORAGE_KEY = 'sho3_kids_bookreport_v1';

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

test.describe('子ども向けサイト', () => {
  test('ステップ進捗・きもちことば選択/解除のリロード復元とJSON-LD/OGP/robotsが正しい', async ({
    page,
  }) => {
    const { consoleErrors, failed404 } = await attachErrorCollectors(page);
    await page.goto(KIDS_URL, { waitUntil: 'load' });
    await expect(page.getByTestId('progress-text')).toBeVisible();

    const ogRes = await page.request.get(`${KIDS_URL}og-image.png`);
    expect(ogRes.status()).toBe(200);

    const robotsRes = await page.request.get(`${KIDS_URL}robots.txt`);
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
      'https://third-grade-book-report-kids.omega-playground.workers.dev/'
    );

    // ステップチェック → きもちことば選択 → リロード復元
    await page.getByTestId('kids-step-0').check();
    await expect(page.getByTestId('progress-text')).toContainText('1 / 5 くりあ！');
    await expect(page.getByTestId('progress-bar')).toHaveClass(/w-1\/5/);

    await scrollAndWaitHydrated(page, '#feelings');
    const feelingBtn = page.getByTestId('word-chip-ほっとした');
    await feelingBtn.click();
    await expect(page.getByTestId('picked-list')).toContainText('ほっとした');

    await page.reload({ waitUntil: 'load' });
    await expect(page.getByTestId('kids-step-0')).toBeChecked();
    await scrollAndWaitHydrated(page, '#feelings');
    await expect(page.getByTestId('picked-list')).toContainText('ほっとした');

    // 再タップで解除 → リロード後も解除維持
    await page.getByTestId('word-chip-ほっとした').click();
    await expect(page.getByTestId('picked-list')).not.toContainText('ほっとした');
    await page.reload({ waitUntil: 'load' });
    await scrollAndWaitHydrated(page, '#feelings');
    await expect(page.getByTestId('picked-list')).not.toContainText('ほっとした');

    // UI基本チェック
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

  test('3つの箱メモの自動保存・リロード復元・スターター・原稿用紙ルール・コピー本文が正しい', async ({
    page,
    context,
  }) => {
    const { consoleErrors, failed404 } = await attachErrorCollectors(page);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`${KIDS_URL}#memo`, { waitUntil: 'load' });
    await expect(page.locator('#memo astro-island:not([ssr])')).toBeAttached();
    await expect(page.getByTestId('kids-length-800')).toBeVisible();
    await expect(page.getByTestId('kids-length-1200')).toContainText('コンクール上限');

    await scrollAndWaitHydrated(page, '#feelings');
    await page.getByTestId('word-chip-ほっとした').click();
    await scrollAndWaitHydrated(page, '#memo');
    await page.locator('#bookTitle').fill('ルドルフとイッパイアッテナ');
    await page.locator('#bookSummary').fill('まいごのくろねこが家をさがすお話');
    await page.locator('#box1').fill('きゅうしょくをひとりで食べた場面');
    await page.locator('#box2').fill('2年生のクラスがえでさびしかった経験');
    await page.locator('#box3').fill('あしたは自分からあいさつしてみる');

    await expect
      .poll(async () => {
        const raw = await page.evaluate(
          (key) => window.localStorage.getItem(key),
          KIDS_STORAGE_KEY
        );
        return raw ? (JSON.parse(raw).box2 as string) : '';
      })
      .toBe('2年生のクラスがえでさびしかった経験');

    await page.reload({ waitUntil: 'load' });
    await scrollAndWaitHydrated(page, '#memo');
    await expect(page.locator('#bookTitle')).toHaveValue('ルドルフとイッパイアッテナ');
    await expect(page.locator('#box2')).toHaveValue('2年生のクラスがえでさびしかった経験');

    // 設計図生成・スターター・原稿用紙ルール折りたたみ
    await expect(page.getByTestId('kids-length-800')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('build-blueprint-btn').click();
    const blueprint = page.getByTestId('kids-blueprint');
    await expect(blueprint).toBeVisible();
    await expect(blueprint).toContainText('1〜2行まで');
    await expect(page.getByTestId('kids-starters')).toBeVisible();

    const rules = page.getByTestId('kids-manuscript-rules');
    await expect(rules).not.toHaveAttribute('open', '');
    await rules.locator('summary').click();
    await expect(rules).toHaveAttribute('open', '');

    await page.getByTestId('kids-length-1200').click();
    await expect(blueprint).toContainText('1,200字');
    await expect(blueprint).toContainText('400字くらい');
    await expect(blueprint).toContainText('3行まで');

    // コピー本文（ひらがな統一）を検証
    await page.getByTestId('kids-copy-blueprint-btn').click();
    await expect(page.getByTestId('kids-copy-status')).toBeVisible();
    const copiedText = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiedText).toContain('せっけいず');
    expect(copiedText).toContain('ルドルフとイッパイアッテナ');
    expect(copiedText).toContain('400字くらい');
    expect(copiedText).toContain('ほっとした');

    expect(consoleErrors).toEqual([]);
    expect(failed404).toEqual([]);
  });

  test('お題の連続非重複・dialogのEscape閉じ・確定クリア後にpickedWordsが残る', async ({
    page,
  }) => {
    await page.goto(KIDS_URL, { waitUntil: 'load' });
    await scrollAndWaitHydrated(page, '#feelings');
    await page.getByTestId('word-chip-ほっとした').click();
    await scrollAndWaitHydrated(page, '#memo');
    await page.locator('#bookTitle').fill('クリア確認の本');

    // 固定待機なしでスロットル解除後の非重複お題更新を確認
    await scrollAndWaitHydrated(page, '#games');
    await page.getByTestId('challenge-btn').click();
    const firstChallenge = await page.getByTestId('challenge-output').textContent();
    await expect
      .poll(
        async () => {
          await page.getByTestId('challenge-btn').click();
          return page.getByTestId('challenge-output').textContent();
        },
        { timeout: 2000 }
      )
      .not.toBe(firstChallenge);

    // ネイティブ <dialog> Escape 閉じ確認
    await page.getByTestId('kids-clear-btn').scrollIntoViewIfNeeded();
    await page.getByTestId('kids-clear-btn').click();
    const modal = page.getByTestId('kids-clear-modal');
    await expect(modal).toBeVisible();
    await expect(modal).toContainText('きもちことば');
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
    await expect(page.locator('#bookTitle')).toHaveValue('クリア確認の本');

    // 確定クリア後、メモは消えるが pickedWords は残る
    await page.getByTestId('kids-clear-btn').click();
    await page.getByTestId('kids-clear-confirm').click();
    await expect(page.locator('#bookTitle')).toHaveValue('');
    await expect(page.getByTestId('picked-list')).toContainText('ほっとした');
  });

  test('ストレージ異常バナー（StepMap/FeelingDict/MemoMaker）とコピー失敗フォールバック', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const origSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (...args) {
        if (args[0]?.startsWith('sho3_kids_bookreport_v1')) {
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

    await page.goto(KIDS_URL, { waitUntil: 'load' });
    await expect(page.getByTestId('storage-warning')).toBeVisible();
    await scrollAndWaitHydrated(page, '#feelings');
    await expect(page.getByTestId('feeling-storage-warning')).toBeVisible();
    await scrollAndWaitHydrated(page, '#memo');
    await expect(page.getByTestId('memo-storage-warning')).toBeVisible();

    await page.locator('#bookTitle').fill('フォールバック確認');
    await page.getByTestId('build-blueprint-btn').click();
    await page.getByTestId('kids-copy-blueprint-btn').click();
    await expect(page.getByTestId('kids-copy-fallback')).toBeVisible();
    await expect(page.locator('#kidsFallbackCopy')).toHaveValue(/せっけいず/);
  });

  test('ドパガキエディションのトグル・コンボ＆XP増加・学習ボーナスが動作しCSP違反と横はみ出しゼロ', async ({
    page,
  }) => {
    const { consoleErrors, failed404 } = await attachErrorCollectors(page);
    await page.goto(KIDS_URL, { waitUntil: 'load' });
    await expect(
      page.locator('astro-island:has([data-testid="dopa-hud"]):not([ssr])')
    ).toBeAttached();
    await expect(page.getByTestId('dopa-hud')).toBeVisible();

    const modeToggle = page.getByTestId('dopa-mode-toggle');
    const soundToggle = page.getByTestId('dopa-sound-toggle');
    await expect(modeToggle).toBeVisible();
    await expect(soundToggle).toBeVisible();

    // ミュート切替＆演出ON/ひかえめ切替確認
    await soundToggle.click();
    await expect(soundToggle).toHaveAttribute('aria-pressed', 'false');
    await modeToggle.click();
    await expect(modeToggle).toHaveAttribute('aria-pressed', 'false');
    await modeToggle.click();
    await expect(modeToggle).toHaveAttribute('aria-pressed', 'true');

    // きもちことば選択 → 入力でコンボ・パワー・学習ボーナス獲得
    await scrollAndWaitHydrated(page, '#feelings');
    await page.getByTestId('word-chip-ほっとした').click();
    await scrollAndWaitHydrated(page, '#memo');
    await page.locator('#box2').fill('2年生の学校で「だいじょうぶ」と言われてほっとしたよ！');

    await expect(page.getByTestId('dopa-combo')).not.toContainText('0 コンボ');
    await expect(page.getByTestId('dopa-xp')).not.toContainText('パワー 0P');
    await expect(page.getByTestId('dopa-bonus-badges')).toBeVisible();
    await expect(page.getByTestId('dopa-bonus-badges')).toContainText('きもちことば');
    await expect(page.getByTestId('dopa-bonus-badges')).toContainText('セリフ名人');

    const check = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      violations: (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
    }));
    expect(check.overflow).toBe(false);
    expect(check.violations).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(failed404).toEqual([]);
  });
});
