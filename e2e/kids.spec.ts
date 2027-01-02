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

async function waitQuestHydrated(page: Page): Promise<void> {
  await expect(
    page.locator('astro-island:has([data-testid="quest-card"]):not([ssr])')
  ).toBeAttached();
}

test.describe('子ども向けサイト（ドパガキ クエスト版）', () => {
  test('初期1画面クエスト表示・トグル・JSON-LD/OGP/robots・UI品質が正しい', async ({ page }) => {
    const { consoleErrors, failed404 } = await attachErrorCollectors(page);
    await page.goto(KIDS_URL, { waitUntil: 'load' });
    await waitQuestHydrated(page);

    // 初期画面はルートごとダークネオン＋1ミッション＋スプリットスクリーン
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dopagaki');
    await expect(page.getByTestId('kids-app-shell')).toHaveAttribute('data-theme', 'dopagaki');
    await expect(page.getByTestId('quest-card')).toBeVisible();
    const titleExamples = page.getByTestId('stage-examples-title');
    await expect(titleExamples).not.toHaveAttribute('open', '');
    await titleExamples.locator('summary').click();
    await expect(titleExamples.locator('li')).toHaveCount(4);
    await titleExamples.locator('summary').click();
    await expect(page.getByTestId('quest-progress-bar')).toBeVisible();
    await expect(page.getByTestId('dopa-buddy')).toBeVisible();
    await expect(page.getByTestId('dopa-split-canvas')).toBeVisible();
    await expect(page.locator('#secrets')).toHaveCount(0);
    await expect(page.getByTestId('kids-length-400')).toBeVisible();
    await expect(page.getByTestId('kids-length-1200')).toContainText('コンクール上限');

    // 400字選択→自動保存＆リロード復元→ゴール設計図確認
    await page.getByTestId('kids-length-400').click();
    await expect(page.getByTestId('kids-length-400')).toHaveAttribute('aria-pressed', 'true');
    await expect
      .poll(async () => {
        const raw = await page.evaluate(
          (key) => window.localStorage.getItem(key),
          KIDS_STORAGE_KEY
        );
        return raw ? (JSON.parse(raw).targetLength as number) : 0;
      })
      .toBe(400);
    await page.reload({ waitUntil: 'load' });
    await waitQuestHydrated(page);
    await expect(page.getByTestId('kids-length-400')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('quest-step-goal').click();
    await expect(page.getByTestId('kids-blueprint')).toContainText('140字くらい');
    await page.getByTestId('quest-step-title').click();
    await page.getByTestId('kids-length-800').click();

    // スプリットスクリーン3モード切替
    await page.getByTestId('dopa-bg-slime').click();
    await expect(page.getByTestId('dopa-bg-slime')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('dopa-bg-breakout').click();
    await expect(page.getByTestId('dopa-bg-breakout')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('dopa-bg-runner').click();
    await expect(page.getByTestId('dopa-bg-runner')).toHaveAttribute('aria-pressed', 'true');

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

    // 演出ON/ひかえめ・おとON/ミュート切替（ひかえめで calm テーマ＆スプリット非表示）
    const soundToggle = page.getByTestId('dopa-sound-toggle');
    const modeToggle = page.getByTestId('dopa-mode-toggle');
    await soundToggle.click();
    await expect(soundToggle).toHaveAttribute('aria-pressed', 'false');
    await modeToggle.click();
    await expect(modeToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'calm');
    await expect(page.getByTestId('kids-app-shell')).toHaveAttribute('data-theme', 'calm');
    await expect(page.getByTestId('dopa-split-canvas')).toHaveCount(0);
    await modeToggle.click();
    await expect(modeToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dopagaki');
    await expect(page.getByTestId('kids-app-shell')).toHaveAttribute('data-theme', 'dopagaki');
    await expect(page.getByTestId('dopa-split-canvas')).toBeVisible();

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
    expect(uiCheck.violations).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(failed404).toEqual([]);
  });

  test('全8ステージ通しクエスト・チップ挿入・学習ボーナス・リザルト・コピー・リロード復元が動く', async ({
    page,
    context,
  }) => {
    const { consoleErrors, failed404 } = await attachErrorCollectors(page);
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(KIDS_URL, { waitUntil: 'load' });
    await waitQuestHydrated(page);

    // STAGE 1: たいとる（入力でフォーカス外れずドデカコンボ表示→つぎへでガチャ発動）
    await page.locator('#bookTitle').fill('ルドルフとイッパイアッテナ');
    await expect(page.locator('#bookTitle')).toBeFocused();
    await expect(page.getByTestId('dopa-big-combo')).toBeVisible();
    await page.getByTestId('quest-next-btn').click();
    await expect(page.getByTestId('dopa-gacha-toast')).toBeVisible();

    // STAGE 2: ふせんのやくそく
    await expect(page.getByTestId('quest-card')).toContainText(
      '本1さつぜんぶ あわせて 3〜5まいまで'
    );
    await page.getByTestId('quest-next-btn').click();

    // STAGE 3: きもちことばずかん
    await page.getByTestId('word-chip-ほっとした').click();
    await expect(page.getByTestId('picked-list')).toContainText('ほっとした');
    await page.getByTestId('quest-next-btn').click();

    // STAGE 4: どんなお話？＋おたすけチップ
    await page.getByTestId('starter-chip-〇〇が ぼうけんする お話').click();
    await expect(page.locator('#bookSummary')).toHaveValue(/ぼうけん/);
    await page.getByTestId('quest-next-btn').click();

    // STAGE 5: はこ①
    await page.locator('#box1').fill('きゅうしょくをひとりで食べた場面');
    await page.getByTestId('quest-next-btn').click();

    // STAGE 6: BOSS戦（はこ②）＋きもちチップ挿入で学習ボーナス
    await expect(page.getByTestId('quest-card')).toContainText('BOSS戦');
    await page.getByTestId('starter-chip-まえに 学校で ').click();
    await page.getByTestId('picked-insert-chip-ほっとした').click();
    await page.locator('#box2').fill('2年生の学校で「だいじょうぶ」と言われてほっとしたよ');
    await expect(page.getByTestId('dopa-bonus-badges')).toContainText('きもちことば');
    await expect(page.getByTestId('dopa-bonus-badges')).toContainText('セリフ名人');
    await page.getByTestId('quest-next-btn').click();

    // STAGE 7: はこ③（4タイプの例文が初期展開＆6チップ表示）
    const box3Examples = page.getByTestId('stage-examples-box3');
    await expect(box3Examples).toHaveAttribute('open', '');
    await expect(box3Examples.locator('li')).toHaveCount(6);
    await expect(page.locator('[data-testid^="starter-chip-"]')).toHaveCount(6);
    await page.locator('#box3').fill('あしたは自分からあいさつしてみる');
    await page.getByTestId('quest-next-btn').click();

    // STAGE 8: ゴール（リザルト＋設計図＋スターター＋原稿用紙ルール＋コピー）
    await expect(page.getByTestId('quest-result-card')).toContainText('S');
    const blueprint = page.getByTestId('kids-blueprint');
    await expect(blueprint).toBeVisible();
    await expect(blueprint).toContainText('1〜2行まで');
    await expect(page.getByTestId('kids-starters')).toBeVisible();

    const rules = page.getByTestId('kids-manuscript-rules');
    await expect(rules).not.toHaveAttribute('open', '');
    await rules.locator('summary').click();
    await expect(rules).toHaveAttribute('open', '');

    await page.getByTestId('kids-copy-blueprint-btn').click();
    await expect(page.getByTestId('kids-copy-status')).toBeVisible();
    const copiedText = await page.evaluate(() => navigator.clipboard.readText());
    expect(copiedText).toContain('せっけいず');
    expect(copiedText).toContain('ルドルフとイッパイアッテナ');
    expect(copiedText).toContain('ほっとした');

    await expect
      .poll(async () => {
        const raw = await page.evaluate(
          (key) => window.localStorage.getItem(key),
          KIDS_STORAGE_KEY
        );
        return raw ? (JSON.parse(raw).bookTitle as string) : '';
      })
      .toBe('ルドルフとイッパイアッテナ');

    await page.reload({ waitUntil: 'load' });
    await waitQuestHydrated(page);
    await expect(page.locator('#bookTitle')).toHaveValue('ルドルフとイッパイアッテナ');

    expect(consoleErrors).toEqual([]);
    expect(failed404).toEqual([]);
  });

  test('ハッシュ直遷移・おまけ（5ステップ/ことばあそび）・ぜんぶ見る・dialogクリアが動く', async ({
    page,
  }) => {
    await page.goto(`${KIDS_URL}#feelings`, { waitUntil: 'load' });
    await waitQuestHydrated(page);
    await page.getByTestId('word-chip-ほっとした').click();
    await expect(page.getByTestId('picked-list')).toContainText('ほっとした');

    // おまけ：5ステップ（ステップ1チェック）＆ことばあそび
    await page.getByTestId('view-extras-btn').click();
    await page.getByTestId('kids-step-0').check();
    await expect(page.getByTestId('progress-text')).toContainText('くりあ！');

    await page.getByTestId('extras-tab-games').click();
    await expect(page.locator('#games')).toBeVisible();
    const extrasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(extrasOverflow).toBe(false);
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

    // ぜんぶ見るモード
    await page.getByTestId('view-all-btn').click();
    await expect(page.locator('#bookTitle')).toBeVisible();
    await page.locator('#bookTitle').fill('クリア確認の本');

    // ネイティブ <dialog> Escape 閉じ → 確定クリア後に pickedWords が残る
    await page.getByTestId('kids-clear-btn').click();
    const modal = page.getByTestId('kids-clear-modal');
    await expect(modal).toBeVisible();
    await expect(modal).toContainText('きもちことば');
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
    await expect(page.locator('#bookTitle')).toHaveValue('クリア確認の本');

    await page.getByTestId('kids-clear-btn').click();
    await page.getByTestId('kids-clear-confirm').click();
    await expect(page.locator('#bookTitle')).toHaveValue('');
    await expect(page.getByTestId('picked-list')).toContainText('ほっとした');
  });

  test('ストレージ異常バナーとコピー失敗フォールバックが表示される', async ({ page }) => {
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
    await waitQuestHydrated(page);
    await expect(page.getByTestId('storage-warning')).toBeVisible();

    await page.locator('#bookTitle').fill('フォールバック確認');
    await page.getByTestId('quest-step-goal').click();
    await page.getByTestId('kids-copy-blueprint-btn').click();
    await expect(page.getByTestId('kids-copy-fallback')).toBeVisible();
    await expect(page.locator('#kidsFallbackCopy')).toHaveValue(/せっけいず/);
  });
});
