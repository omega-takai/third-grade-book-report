<script lang="ts">
  import { tick } from 'svelte';
  import {
    copyTextToClipboard,
    countGraphemes,
    KIDS_INPUT_LIMITS,
    type TargetLength,
  } from '@bookreport/shared';
  import { buildKidsBlueprint, formatKidsBlueprintText } from '../lib/blueprint';
  import { getStageExamples } from '../lib/quest-stages';
  import {
    checkAndAwardLearningBonuses,
    dopaStore,
    triggerBlueprintCelebration,
    triggerEnterImpact,
    triggerTypeBurst,
  } from '../lib/dopa-effects.svelte';
  import {
    clearKidsMemoFields,
    flushKidsState,
    hydrateKidsState,
    kidsStore,
    setKidsTargetLength,
    updateKidsTextField,
  } from '../lib/kids-state.svelte';
  import BlueprintPreview from './BlueprintPreview.svelte';
  import ClearConfirmDialog from './ClearConfirmDialog.svelte';

  type BoxField = 'box1' | 'box2' | 'box3';

  interface BoxConfig {
    readonly field: BoxField;
    readonly badge: string;
    readonly badgeTone: 'cyan' | 'yellow' | 'lime';
    readonly panelClass: string;
    readonly isImportant?: boolean;
    readonly label: string;
    readonly hint: string;
    readonly placeholder: string;
  }

  const BOX_CONFIGS: readonly BoxConfig[] = [
    {
      field: 'box1',
      badge: 'はこ① 本の どこで',
      badgeTone: 'cyan',
      panelClass: 'kids-subpanel',
      label: 'いちばんの ふせんの ばめんは？',
      hint: 'たくさん はっても、王さまの 1ばめんだけに しぼろう！',
      placeholder:
        'れい：しゅじんこうが てんこうした日、きゅうしょくを だれとも 話さずに たべた ばめん',
    },
    {
      field: 'box2',
      badge: 'はこ② ★いちばん',
      badgeTone: 'yellow',
      panelClass: 'kids-subpanel-accent',
      isImportant: true,
      label: 'じぶんに にた けいけんは？',
      hint: 'いつ・どこで・だれと・どんなきもち？',
      placeholder:
        'れい：2年生の クラスがえで なかよしの子と べつになって、4月の きゅうしょくを ひとりで たべて さびしかった',
    },
    {
      field: 'box3',
      badge: 'はこ③ だから 思ったこと',
      badgeTone: 'lime',
      panelClass: 'kids-subpanel',
      label: '本を よんで 思ったこと・これから',
      hint: 'やってみたいこと・しゅじんこうへの ひとこと・しらべたいこと・かわった 気持ち、どれでも1つで OK！',
      placeholder:
        'れい：しゅじんこうに「あきらめないで すごいね！」と つたえたい／あしたは じぶんから あいさつしてみる',
    },
  ];

  let showBlueprint = $state(false);
  let copyStatus = $state('');
  let fallbackCopyText = $state('');
  let showClearModal = $state(false);
  let blueprintEl: HTMLDivElement | undefined;
  let bumpField = $state<string | null>(null);
  let bumpTimer: ReturnType<typeof setTimeout> | null = null;

  $effect(() => {
    hydrateKidsState();
  });

  const dark = $derived(dopaStore.dopaEnabled);
  const blueprintModel = $derived(buildKidsBlueprint(kidsStore.data));

  function badgeClass(tone: BoxConfig['badgeTone']): string {
    if (tone === 'yellow') {
      return dark ? 'bg-[#FACC15] text-[#070B1A]' : 'bg-[#FF8A3D] text-[#1F2937]';
    }
    if (tone === 'lime') {
      return dark ? 'bg-[#A3E635] text-[#070B1A]' : 'bg-[#34D399] text-[#1F2937]';
    }
    return dark ? 'bg-[#22D3EE] text-[#070B1A]' : 'bg-[#38BDF8] text-[#1F2937]';
  }

  function remainingCharsHint(value: string, maxLength: number): string {
    const used = countGraphemes(value);
    if (used < Math.ceil(maxLength * 0.8)) {
      return '';
    }
    return `あと ${Math.max(0, maxLength - used)} もじ`;
  }

  function clearCopyFeedback(): void {
    if (copyStatus || fallbackCopyText) {
      copyStatus = '';
      fallbackCopyText = '';
    }
  }

  function selectLength(length: TargetLength): void {
    setKidsTargetLength(length);
    clearCopyFeedback();
  }

  function triggerBump(field: string): void {
    if (!dopaStore.dopaEnabled) {
      return;
    }
    bumpField = field;
    if (bumpTimer) {
      clearTimeout(bumpTimer);
    }
    bumpTimer = setTimeout(() => {
      bumpField = null;
      bumpTimer = null;
    }, 180);
  }

  function handleFieldInput(
    field: 'bookTitle' | 'bookSummary' | BoxField,
    value: string,
    isComposing: boolean
  ): void {
    const prevLen = countGraphemes(kidsStore.data[field]);
    const nextLen = countGraphemes(value);
    updateKidsTextField(field, value);
    clearCopyFeedback();
    if (!isComposing && nextLen > prevLen) {
      triggerTypeBurst(nextLen - prevLen);
      triggerBump(field);
      checkAndAwardLearningBonuses(kidsStore.data);
    }
  }

  function handleTextareaKeydown(event: KeyboardEvent, field: BoxField): void {
    if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229) {
      triggerEnterImpact();
      triggerBump(field);
    }
  }

  function hasAnyMemoInput(): boolean {
    const d = kidsStore.data;
    return Boolean(
      d.bookTitle.trim() || d.bookSummary.trim() || d.box1.trim() || d.box2.trim() || d.box3.trim()
    );
  }

  async function handleBuildBlueprint(): Promise<void> {
    flushKidsState();
    showBlueprint = true;
    clearCopyFeedback();
    triggerBlueprintCelebration();
    checkAndAwardLearningBonuses(kidsStore.data);
    await tick();
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    blueprintEl?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'nearest',
    });
  }

  async function handleCopyBlueprint(): Promise<void> {
    flushKidsState();
    if (!hasAnyMemoInput()) {
      copyStatus = 'まず たいとるや はこの メモを 1つ 入力してね！';
      fallbackCopyText = '';
      return;
    }
    const text = formatKidsBlueprintText(kidsStore.data);
    const result = await copyTextToClipboard(text);
    if (result.ok) {
      copyStatus = 'せっけいずを コピーしたよ！メモちょうや おうちの人に おくれるよ。';
      fallbackCopyText = '';
    } else if (result.reason === 'empty') {
      copyStatus = 'まず たいとるや はこの メモを 1つ 入力してね！';
      fallbackCopyText = '';
    } else {
      copyStatus = 'うまく じどうコピーできなかったよ。下の わくから コピーしてね！';
      fallbackCopyText = text;
    }
  }

  function confirmClearAll(): void {
    clearKidsMemoFields();
    showBlueprint = false;
    clearCopyFeedback();
  }
</script>

<div class="min-w-0">
  {#if kidsStore.storageWarning || kidsStore.recoveryReason}
    <div
      role="status"
      aria-live="polite"
      data-testid="memo-storage-warning"
      class="kids-warning-banner no-print mb-4 px-4 py-3 text-sm font-bold"
    >
      <span aria-hidden="true">⚠️</span>
      {#if kidsStore.recoveryReason === 'unsupported-version'}
        あたらしい バージョンの データが あるため、こわれないように ほごしているよ。メモは
        コピーして のこしてね！
      {:else if kidsStore.recoveryReason === 'corrupted'}
        ほぞんデータが うまく よめなかったので、さいしょの じょうたいから スタートしたよ。
      {:else}
        このブラウザでは <ruby>自動<rp>(</rp><rt aria-hidden="true">じどう</rt><rp>)</rp></ruby
        >ほぞんが できない じょうたいだよ。つくった メモや
        <ruby>設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby>は コピーして
        のこしてね！
      {/if}
    </div>
  {/if}

  <div class="no-print">
    <p class="mt-0 mb-2 text-[14.5px] font-bold text-[var(--ink-secondary)]">
      文に しなくて だいじょうぶ！思いついた ことばを ならべるだけで、かんそうぶんの
      <ruby>設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby>が できるよ。
    </p>
    <p class="kids-subpanel-amber mt-0 mb-4 px-3.5 py-2.5 text-[14px]">
      <span aria-hidden="true">💡</span>
      <strong>ヒント：</strong>キーボードで
      <ruby>打<rp>(</rp><rt aria-hidden="true">う</rt><rp>)</rp></ruby>つのが たいへんなときは、<strong
        >おうちの人に <ruby>打<rp>(</rp><rt aria-hidden="true">う</rt><rp>)</rp></ruby
        >ってもらったり、マイクの
        <ruby>音声入力<rp>(</rp><rt aria-hidden="true">おんせいにゅうりょく</rt><rp>)</rp></ruby>を
        つかっても OK</strong
      >だよ！
    </p>

    <!-- 400字 / 800字 / 1,200字 切替ボタングループ（中立表記＋コンクール上限注記） -->
    <div class="mb-4">
      <span
        id="kids-length-label"
        class="mb-1.5 block text-[14.5px] font-black text-[var(--ink-primary)]"
      >
        <span aria-hidden="true">📏</span> げんこう<ruby
          >用紙<rp>(</rp><rt aria-hidden="true">ようし</rt><rp>)</rp></ruby
        >の まいすうを えらぼう
      </span>
      <div
        role="group"
        aria-labelledby="kids-length-label"
        class="kids-subpanel inline-flex flex-wrap gap-2 p-2"
      >
        <button
          type="button"
          data-testid="kids-length-400"
          aria-pressed={kidsStore.data.targetLength === 400}
          onclick={() => selectLength(400)}
          class={`kids-btn px-4 py-1.5 text-[14px] ${
            kidsStore.data.targetLength === 400 ? 'kids-btn-primary' : 'kids-btn-ghost'
          }`}
        >
          400字（1まい・かるめ）
        </button>
        <button
          type="button"
          data-testid="kids-length-800"
          aria-pressed={kidsStore.data.targetLength === 800}
          onclick={() => selectLength(800)}
          class={`kids-btn px-4 py-1.5 text-[14px] ${
            kidsStore.data.targetLength === 800 ? 'kids-btn-primary' : 'kids-btn-ghost'
          }`}
        >
          800字（2まい）
        </button>
        <button
          type="button"
          data-testid="kids-length-1200"
          aria-pressed={kidsStore.data.targetLength === 1200}
          onclick={() => selectLength(1200)}
          class={`kids-btn px-4 py-1.5 text-[14px] ${
            kidsStore.data.targetLength === 1200 ? 'kids-btn-primary' : 'kids-btn-ghost'
          }`}
        >
          1,200字（3まい・コンクール上限）
        </button>
      </div>
      <p class="mt-1.5 mb-0 text-[12.5px] font-bold text-[var(--ink-muted)]">
        学校のおたよりを みて えらぼう（コンクールは 1,200字まで）
      </p>
    </div>

    <div class="mb-3.5 min-w-0">
      <div class="mb-1.5 flex items-baseline justify-between gap-2">
        <label for="bookTitle" class="text-[15px] font-black text-[var(--ink-primary)]">
          <span aria-hidden="true">📖</span> 本の たいとる
        </label>
        {#if remainingCharsHint(kidsStore.data.bookTitle, KIDS_INPUT_LIMITS.bookTitle)}
          <span class="text-[12px] font-bold text-[var(--ink-muted)] tabular-nums">
            {remainingCharsHint(kidsStore.data.bookTitle, KIDS_INPUT_LIMITS.bookTitle)}
          </span>
        {/if}
      </div>
      <input
        id="bookTitle"
        type="text"
        maxlength={KIDS_INPUT_LIMITS.bookTitle}
        value={kidsStore.data.bookTitle}
        oninput={(e) =>
          handleFieldInput(
            'bookTitle',
            e.currentTarget.value,
            Boolean((e as InputEvent).isComposing)
          )}
        placeholder="れい：ルドルフとイッパイアッテナ"
        class={`kids-input min-h-[48px] w-full px-3.5 py-2.5 text-base leading-relaxed ${
          bumpField === 'bookTitle' ? 'dopa-card-bump' : ''
        }`}
      />
    </div>

    <div class="mb-4 min-w-0">
      <div class="mb-1.5 flex items-baseline justify-between gap-2">
        <label for="bookSummary" class="text-[15px] font-black text-[var(--ink-primary)]">
          <span aria-hidden="true">📝</span> どんな お話？（1〜2行で みじかく！）
        </label>
        {#if remainingCharsHint(kidsStore.data.bookSummary, KIDS_INPUT_LIMITS.bookSummary)}
          <span class="text-[12px] font-bold text-[var(--ink-muted)] tabular-nums">
            {remainingCharsHint(kidsStore.data.bookSummary, KIDS_INPUT_LIMITS.bookSummary)}
          </span>
        {/if}
      </div>
      <span
        id="bookSummary-hint"
        class="mb-1.5 block text-[12.5px] font-bold text-[var(--ink-muted)]"
      >
        400字なら 1行、800字なら 1〜2行、1,200字なら 3行までが めやすだよ
      </span>
      <input
        id="bookSummary"
        type="text"
        maxlength={KIDS_INPUT_LIMITS.bookSummary}
        aria-describedby="bookSummary-hint"
        value={kidsStore.data.bookSummary}
        oninput={(e) =>
          handleFieldInput(
            'bookSummary',
            e.currentTarget.value,
            Boolean((e as InputEvent).isComposing)
          )}
        placeholder="れい：まいごになった くろねこが、ともだちと 家を さがす お話"
        class={`kids-input min-h-[48px] w-full px-3.5 py-2.5 text-base leading-relaxed ${
          bumpField === 'bookSummary' ? 'dopa-card-bump' : ''
        }`}
      />
    </div>

    <div class="grid grid-cols-1 gap-3.5 md:grid-cols-3">
      {#each BOX_CONFIGS as box (box.field)}
        {@const limit = KIDS_INPUT_LIMITS[box.field]}
        {@const remaining = remainingCharsHint(kidsStore.data[box.field], limit)}
        {@const examples = getStageExamples(box.field)}
        <div
          class={`min-w-0 p-3.5 ${box.panelClass} ${
            bumpField === box.field ? 'dopa-card-bump' : ''
          }`}
        >
          <span
            class={`mb-2 inline-block rounded-lg px-2.5 py-0.5 text-[12px] font-black ${badgeClass(box.badgeTone)}`}
          >
            {box.badge}{#if box.isImportant}<ruby
                >大事<rp>(</rp><rt aria-hidden="true">だいじ</rt><rp>)</rp></ruby
              >！{/if}
          </span>
          <label
            for={box.field}
            class="mb-1 block text-[15px] font-black text-[var(--ink-primary)]"
          >
            {box.label}
          </label>
          <span
            id={`${box.field}-hint`}
            class="mb-2 block text-[12.5px] font-bold text-[var(--ink-secondary)]"
          >
            {box.hint}
          </span>
          <textarea
            id={box.field}
            rows={4}
            maxlength={limit}
            aria-describedby={`${box.field}-hint`}
            value={kidsStore.data[box.field]}
            oninput={(e) =>
              handleFieldInput(
                box.field,
                e.currentTarget.value,
                Boolean((e as InputEvent).isComposing)
              )}
            onkeydown={(e) => handleTextareaKeydown(e, box.field)}
            placeholder={box.placeholder}
            class={`kids-input w-full p-3 text-base leading-relaxed ${
              box.isImportant ? 'kids-input-boss' : ''
            }`}
          ></textarea>
          {#if remaining}
            <span
              class="mt-1 block text-right text-[12px] font-bold text-[var(--ink-muted)] tabular-nums"
            >
              {remaining}
            </span>
          {/if}
          {#if examples.length > 0}
            <details
              open={box.field === 'box3'}
              data-testid={`memo-examples-${box.field}`}
              class="kids-details mt-2 px-3 py-1"
            >
              <summary class="min-h-[44px] cursor-pointer py-2 text-[13px] font-black">
                💡 書きかたの れい（{examples.length}こ）
              </summary>
              <ul class="m-0 list-none space-y-1.5 p-0 pb-2">
                {#each examples as ex (`${ex.tag}-${ex.text}`)}
                  <li class="kids-subpanel px-2.5 py-1.5">
                    <span class="kids-stat-pill mb-0.5 text-[11px]">{ex.tag}</span>
                    <p class="m-0 text-[12.5px] font-bold text-[var(--ink-primary)]">{ex.text}</p>
                  </li>
                {/each}
              </ul>
            </details>
          {/if}
        </div>
      {/each}
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        data-testid="build-blueprint-btn"
        onclick={handleBuildBlueprint}
        class="kids-btn kids-btn-primary px-6 py-3 text-[15.5px]"
      >
        <span aria-hidden="true">✨</span> 4つの だんらく
        <ruby>設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby>を つくる！
      </button>
      <button
        type="button"
        data-testid="kids-clear-btn"
        onclick={() => {
          showClearModal = true;
        }}
        class="kids-btn kids-btn-ghost px-5 py-3 text-[14.5px]"
      >
        ぜんぶ けす
      </button>
    </div>
  </div>

  {#if showBlueprint}
    <BlueprintPreview
      model={blueprintModel}
      {copyStatus}
      {fallbackCopyText}
      onCopy={handleCopyBlueprint}
      onBindRoot={(el) => {
        blueprintEl = el;
      }}
    />
  {/if}

  <ClearConfirmDialog
    open={showClearModal}
    onConfirm={confirmClearAll}
    onClose={() => {
      showClearModal = false;
    }}
  />
</div>
