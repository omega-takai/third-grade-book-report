<script lang="ts">
  import { tick } from 'svelte';
  import {
    copyTextToClipboard,
    countGraphemes,
    KIDS_INPUT_LIMITS,
    type TargetLength,
  } from '@bookreport/shared';
  import { buildKidsBlueprint, formatKidsBlueprintText } from '../lib/blueprint';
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
    readonly badgeClass: string;
    readonly cardClass: string;
    readonly textareaClass: string;
    readonly label: string;
    readonly isImportant?: boolean;
    readonly hint: string;
    readonly placeholder: string;
  }

  const BOX_CONFIGS: readonly BoxConfig[] = [
    {
      field: 'box1',
      badge: 'はこ① 本の どこで',
      badgeClass: 'bg-[#38BDF8]',
      cardClass: 'border-2 border-[#64748B] bg-[#F8FAFC]',
      textareaClass: 'border-[#64748B]',
      label: 'いちばんの ふせんの ばめんは？',
      hint: 'たくさん はっても、王さまの 1ばめんだけに しぼろう！',
      placeholder:
        'れい：しゅじんこうが てんこうした日、きゅうしょくを だれとも 話さずに たべた ばめん',
    },
    {
      field: 'box2',
      badge: 'はこ② ★いちばん',
      badgeClass: 'bg-[#FF8A3D]',
      cardClass: 'border-[3px] border-[#2563EB] bg-[#EFF6FF]',
      textareaClass: 'border-[#2563EB]',
      label: 'じぶんに にた けいけんは？',
      isImportant: true,
      hint: 'いつ・どこで・だれと・どんなきもち？',
      placeholder:
        'れい：2年生の クラスがえで なかよしの子と べつになって、4月の きゅうしょくを ひとりで たべて さびしかった',
    },
    {
      field: 'box3',
      badge: 'はこ③ だから 思ったこと',
      badgeClass: 'bg-[#34D399]',
      cardClass: 'border-2 border-[#64748B] bg-[#F8FAFC]',
      textareaClass: 'border-[#64748B]',
      label: 'しゅじんこうとの ちがい・あしたから やってみたいこと',
      hint: '小さな こうどうを 1つ かこう',
      placeholder:
        'れい：しゅじんこうは 3日目に じぶんから 話しかけたけど、ぼくは まっていただけだった。あしたは じぶんから あいさつしてみる',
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

  const blueprintModel = $derived(buildKidsBlueprint(kidsStore.data));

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
      class="no-print mb-4 rounded-2xl border-2 border-[#D97706] bg-[#FEF3C7] px-4 py-3 text-sm font-bold text-[#1F2937]"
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
    <p class="mt-0 mb-2 text-[15px] text-[#374151]">
      文に しなくて だいじょうぶ！思いついた ことばを ならべるだけで、かんそうぶんの
      <ruby>設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby>が できるよ。
    </p>
    <p
      class="mt-0 mb-4 rounded-xl border border-[#D97706] bg-[#FFFBEB] px-3.5 py-2.5 text-[14px] text-[#1F2937]"
    >
      <span aria-hidden="true">💡</span>
      <strong>ヒント：</strong>キーボードで
      <ruby>打<rp>(</rp><rt aria-hidden="true">う</rt><rp>)</rp></ruby>つのが たいへんなときは、<strong
        >おうちの人に <ruby>打<rp>(</rp><rt aria-hidden="true">う</rt><rp>)</rp></ruby
        >ってもらったり、マイクの
        <ruby>音声入力<rp>(</rp><rt aria-hidden="true">おんせいにゅうりょく</rt><rp>)</rp></ruby>を
        つかっても OK</strong
      >だよ！
    </p>

    <!-- 800字 / 1,200字 切替ボタングループ（中立表記＋コンクール上限注記） -->
    <div class="mb-4">
      <span id="kids-length-label" class="mb-1.5 block text-[15px] font-bold text-[#1F2937]">
        <span aria-hidden="true">📏</span> げんこう<ruby
          >用紙<rp>(</rp><rt aria-hidden="true">ようし</rt><rp>)</rp></ruby
        >の まいすうを えらぼう
      </span>
      <div
        role="group"
        aria-labelledby="kids-length-label"
        class="inline-flex flex-wrap gap-2 rounded-2xl bg-[#F1F5F9] p-1.5"
      >
        <button
          type="button"
          data-testid="kids-length-800"
          aria-pressed={kidsStore.data.targetLength === 800}
          onclick={() => selectLength(800)}
          class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border-2 px-4 py-2 text-[14.5px] font-bold transition-colors ${
            kidsStore.data.targetLength === 800
              ? 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
              : 'border-[#64748B] bg-white text-[#1F2937] hover:bg-[#FFF7ED]'
          }`}
        >
          800字（2まい）
        </button>
        <button
          type="button"
          data-testid="kids-length-1200"
          aria-pressed={kidsStore.data.targetLength === 1200}
          onclick={() => selectLength(1200)}
          class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border-2 px-4 py-2 text-[14.5px] font-bold transition-colors ${
            kidsStore.data.targetLength === 1200
              ? 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
              : 'border-[#64748B] bg-white text-[#1F2937] hover:bg-[#FFF7ED]'
          }`}
        >
          1,200字（3まい・コンクール上限）
        </button>
      </div>
      <p class="mt-1.5 mb-0 text-[13px] text-[#4B5563]">
        学校のおたよりを みて えらぼう（コンクールは 1,200字まで）
      </p>
    </div>

    <div class="mb-3.5 min-w-0">
      <div class="mb-1.5 flex items-baseline justify-between gap-2">
        <label for="bookTitle" class="text-[15.5px] font-bold text-[#1F2937]">
          <span aria-hidden="true">📖</span> 本の たいとる
        </label>
        {#if remainingCharsHint(kidsStore.data.bookTitle, KIDS_INPUT_LIMITS.bookTitle)}
          <span class="text-[12.5px] font-bold text-[#4B5563]">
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
        class={`min-h-[44px] w-full rounded-2xl border-2 border-[#64748B] bg-white px-3.5 py-3 text-base leading-relaxed text-[#1F2937] focus:border-[#C2410C] ${
          bumpField === 'bookTitle' ? 'dopa-card-bump' : ''
        }`}
      />
    </div>

    <div class="mb-4 min-w-0">
      <div class="mb-1.5 flex items-baseline justify-between gap-2">
        <label for="bookSummary" class="text-[15.5px] font-bold text-[#1F2937]">
          <span aria-hidden="true">📝</span> どんな お話？（1〜2行で みじかく！）
        </label>
        {#if remainingCharsHint(kidsStore.data.bookSummary, KIDS_INPUT_LIMITS.bookSummary)}
          <span class="text-[12.5px] font-bold text-[#4B5563]">
            {remainingCharsHint(kidsStore.data.bookSummary, KIDS_INPUT_LIMITS.bookSummary)}
          </span>
        {/if}
      </div>
      <span id="bookSummary-hint" class="mb-1.5 block text-[13px] text-[#4B5563]">
        800字なら 1〜2行、1,200字なら 3行までが めやすだよ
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
        class={`min-h-[44px] w-full rounded-2xl border-2 border-[#64748B] bg-white px-3.5 py-3 text-base leading-relaxed text-[#1F2937] focus:border-[#C2410C] ${
          bumpField === 'bookSummary' ? 'dopa-card-bump' : ''
        }`}
      />
    </div>

    <div class="grid grid-cols-1 gap-3.5 md:grid-cols-3">
      {#each BOX_CONFIGS as box (box.field)}
        {@const limit = KIDS_INPUT_LIMITS[box.field]}
        {@const remaining = remainingCharsHint(kidsStore.data[box.field], limit)}
        <div
          class={`min-w-0 rounded-2xl p-3.5 ${box.cardClass} ${
            bumpField === box.field ? 'dopa-card-bump' : ''
          }`}
        >
          <span
            class={`mb-1.5 inline-block rounded-full px-3 py-0.5 text-[12.5px] font-bold text-[#1F2937] ${box.badgeClass}`}
          >
            {box.badge}{#if box.isImportant}<ruby
                >大事<rp>(</rp><rt aria-hidden="true">だいじ</rt><rp>)</rp></ruby
              >！{/if}
          </span>
          <label for={box.field} class="mb-1 block text-[15.5px] font-bold text-[#1F2937]">
            {box.label}
          </label>
          <span id={`${box.field}-hint`} class="mb-2 block text-[13px] text-[#374151]">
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
            class={`w-full rounded-xl border-2 bg-white p-3 text-base leading-relaxed text-[#1F2937] ${box.textareaClass}`}
          ></textarea>
          {#if remaining}
            <span class="mt-1 block text-right text-[12px] font-bold text-[#4B5563]">
              {remaining}
            </span>
          {/if}
        </div>
      {/each}
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        data-testid="build-blueprint-btn"
        onclick={handleBuildBlueprint}
        class="kids-cta min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#C2410C] px-6 py-3 text-[16px] font-bold transition-transform hover:-translate-y-0.5"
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
        class="min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#64748B] bg-[#E2E8F0] px-5 py-3 text-[15.5px] font-bold text-[#1F2937] hover:bg-[#CBD5E1]"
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
