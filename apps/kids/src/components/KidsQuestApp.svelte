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
    getAwardedBonusItems,
    getCurrentExplorerRank,
    hydrateDopaPrefs,
    setBuddyState,
    triggerBlueprintCelebration,
    triggerChipInsert,
    triggerEnterImpact,
    triggerStageClear,
    triggerTypeBurst,
  } from '../lib/dopa-effects.svelte';
  import {
    clearKidsMemoFields,
    flushKidsState,
    hydrateKidsState,
    kidsStore,
    setKidsStep,
    setKidsTargetLength,
    updateKidsTextField,
  } from '../lib/kids-state.svelte';
  import {
    calcGoalGrade,
    QUEST_STAGES,
    resolveInitialViewFromHash,
    type ExtrasTab,
    type KidsAppView,
  } from '../lib/quest-stages';
  import { GACHA_CARDS, getRarityBadgeText } from '../lib/dopa-gacha';
  import BlueprintPreview from './BlueprintPreview.svelte';
  import ClearConfirmDialog from './ClearConfirmDialog.svelte';
  import DopaControls from './DopaControls.svelte';
  import DopaSplitCanvas from './DopaSplitCanvas.svelte';
  import FeelingDict from './FeelingDict.svelte';
  import MemoMaker from './MemoMaker.svelte';
  import StepMap from './StepMap.svelte';
  import WordGame from './WordGame.svelte';

  type TextField = 'bookTitle' | 'bookSummary' | 'box1' | 'box2' | 'box3';

  let activeView = $state<KidsAppView>('quest');
  let stageIndex = $state(0);
  let extrasTab = $state<ExtrasTab>('steps');
  let copyStatus = $state('');
  let fallbackCopyText = $state('');
  let showClearModal = $state(false);
  let blueprintEl: HTMLDivElement | undefined;
  let bumpField = $state<string | null>(null);
  let bumpTimer: ReturnType<typeof setTimeout> | null = null;
  let isShaking = $state(false);
  let shakeTimer: ReturnType<typeof setTimeout> | null = null;
  let lastShakeSeq = 0;

  function applyHash(): void {
    if (typeof window === 'undefined') {
      return;
    }
    const resolved = resolveInitialViewFromHash(window.location.hash);
    if (window.location.hash) {
      activeView = resolved.view;
      stageIndex = resolved.stageIndex;
      extrasTab = resolved.extrasTab;
    }
  }

  $effect(() => {
    hydrateKidsState();
    hydrateDopaPrefs();
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => {
      window.removeEventListener('hashchange', applyHash);
    };
  });

  $effect(() => {
    const seq = dopaStore.shakeSeq;
    if (seq > lastShakeSeq && dopaStore.dopaEnabled) {
      lastShakeSeq = seq;
      isShaking = false;
      requestAnimationFrame(() => {
        isShaking = true;
      });
      if (shakeTimer) {
        clearTimeout(shakeTimer);
      }
      shakeTimer = setTimeout(() => {
        isShaking = false;
        shakeTimer = null;
      }, 160);
    }
  });

  const currentStage = $derived(QUEST_STAGES[stageIndex] ?? QUEST_STAGES[0]);
  const blueprintModel = $derived(buildKidsBlueprint(kidsStore.data));
  const rank = $derived(getCurrentExplorerRank());
  const bonusItems = $derived(getAwardedBonusItems());
  const goalResult = $derived(calcGoalGrade(kidsStore.data, bonusItems.length));
  const dark = $derived(dopaStore.dopaEnabled);
  const collectedCards = $derived(
    GACHA_CARDS.filter((card) => (dopaStore.gachaCollection[card.id] ?? 0) > 0)
  );

  const buddyEmoji = $derived.by(() => {
    if (dopaStore.buddyMood === 'goal') return '🏆';
    if (dopaStore.buddyMood === 'boss') return '🔥';
    if (dopaStore.buddyMood === 'hype') return '🤩';
    if (dopaStore.buddyMood === 'happy') return '😄';
    return '🤔';
  });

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

  function clearCopyFeedback(): void {
    if (copyStatus || fallbackCopyText) {
      copyStatus = '';
      fallbackCopyText = '';
    }
  }

  function remainingCharsHint(value: string, maxLength: number): string {
    const used = countGraphemes(value);
    if (used < Math.ceil(maxLength * 0.8)) {
      return '';
    }
    return `あと ${Math.max(0, maxLength - used)} もじ`;
  }

  function handleFieldInput(field: TextField, value: string, isComposing: boolean): void {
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

  function handleTextareaKeydown(event: KeyboardEvent, field: 'box1' | 'box2' | 'box3'): void {
    if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229) {
      triggerEnterImpact();
      triggerBump(field);
    }
  }

  function insertChip(field: TextField, chipText: string): void {
    const current = kidsStore.data[field];
    const separator =
      current.trim().length > 0 && !current.endsWith(' ') && !current.endsWith('\n') ? ' ' : '';
    const limit = KIDS_INPUT_LIMITS[field];
    const combined = `${current}${separator}${chipText}`.slice(0, limit);
    updateKidsTextField(field, combined);
    clearCopyFeedback();
    triggerChipInsert(chipText);
    triggerBump(field);
    checkAndAwardLearningBonuses(kidsStore.data);
  }

  function selectLength(length: TargetLength): void {
    setKidsTargetLength(length);
    clearCopyFeedback();
  }

  function syncBuddyForStage(targetIdx: number): void {
    const target = QUEST_STAGES[targetIdx];
    if (!target) return;
    if (target.id === 'goal') {
      setBuddyState('goal', 'かんせい！さいこうだ！');
    } else if (target.isBoss) {
      setBuddyState('boss', 'BOSS戦！ここが しゅやく！');
    } else if (target.id === 'fusen') {
      setBuddyState('idle', '3〜5まいだけ だよ！');
    } else {
      setBuddyState('idle', 'ひとことでも OK！');
    }
  }

  function goToStage(index: number): void {
    const bounded = Math.max(0, Math.min(QUEST_STAGES.length - 1, index));
    stageIndex = bounded;
    activeView = 'quest';
    syncBuddyForStage(bounded);
  }

  async function handleNextStage(): Promise<void> {
    flushKidsState();
    const cur = currentStage;
    if (!cur) return;

    // ふせんステージ完了時に5ステップのステップ2を自動チェック
    if (cur.id === 'fusen') {
      setKidsStep(1, true);
    }
    // タイトル・お話・箱入力が済んでいればステップ1/3/4もやさしく反映
    if (cur.id === 'title' && kidsStore.data.bookTitle.trim().length > 0) {
      setKidsStep(0, true);
    }
    if (cur.id === 'box2' && kidsStore.data.box2.trim().length > 0) {
      setKidsStep(2, true);
    }

    if (stageIndex >= QUEST_STAGES.length - 1) {
      return;
    }

    const nextIdx = stageIndex + 1;
    const nextStage = QUEST_STAGES[nextIdx];
    stageIndex = nextIdx;

    if (nextStage?.id === 'goal') {
      setKidsStep(3, true);
      triggerBlueprintCelebration();
      checkAndAwardLearningBonuses(kidsStore.data);
      await tick();
      blueprintEl?.scrollIntoView({ behavior: 'auto', block: 'nearest' });
    } else {
      triggerStageClear(cur.shortLabel, Boolean(nextStage?.isBoss));
    }
  }

  function handlePrevStage(): void {
    if (stageIndex <= 0) {
      return;
    }
    goToStage(stageIndex - 1);
  }

  function hasAnyMemoInput(): boolean {
    const d = kidsStore.data;
    return Boolean(
      d.bookTitle.trim() || d.bookSummary.trim() || d.box1.trim() || d.box2.trim() || d.box3.trim()
    );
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
    clearCopyFeedback();
    stageIndex = 0;
    setBuddyState('idle', 'もう1さつ チャレンジしよう！');
  }

  function gradeClass(grade: 'S' | 'A' | 'B'): string {
    if (grade === 'S') return 'border-[#C2410C] bg-[#FEF08A] text-[#9A3412]';
    if (grade === 'A') return 'border-[#0284C7] bg-[#BAE6FD] text-[#1E3A8A]';
    return 'border-[#059669] bg-[#ECFDF5] text-[#065F46]';
  }
</script>

<div
  data-testid="kids-app-shell"
  data-theme={dark ? 'dopagaki' : 'calm'}
  class={`min-w-0 overflow-x-clip transition-colors ${dark ? 'dopa-dark-shell p-2.5 sm:p-4' : ''}`}
>
  {#if kidsStore.storageWarning || kidsStore.recoveryReason}
    <div
      role="status"
      aria-live="polite"
      data-testid="storage-warning"
      class="no-print mb-3 rounded-2xl border-2 border-[#D97706] bg-[#FEF3C7] px-4 py-2.5 text-sm font-bold text-[#1F2937]"
    >
      <span aria-hidden="true">⚠️</span>
      {#if kidsStore.recoveryReason === 'unsupported-version'}
        あたらしい バージョンの データが あるため、ほごしているよ。コピーして のこしてね！
      {:else if kidsStore.recoveryReason === 'corrupted'}
        ほぞんデータが うまく よめなかったので、さいしょから スタートしたよ。
      {:else}
        <ruby>自動<rp>(</rp><rt aria-hidden="true">じどう</rt><rp>)</rp></ruby>ほぞんが できない
        じょうたいだよ。ゴールで コピーして のこしてね！
      {/if}
    </div>
  {/if}

  <!-- コンパクト HUD（演出ON/ひかえめ・音ON/ミュート・ランク・パワー・コンボ） -->
  <DopaControls />

  <!-- ビュー切替バー -->
  <div
    class="no-print mx-auto mb-3.5 flex max-w-[820px] flex-wrap items-center justify-center gap-2"
    role="group"
    aria-label="画面の きりかえ"
  >
    <button
      type="button"
      data-testid="view-quest-btn"
      aria-pressed={activeView === 'quest'}
      onclick={() => {
        activeView = 'quest';
      }}
      class={`min-h-[44px] cursor-pointer rounded-full border-2 px-4 py-1.5 text-[14px] font-bold transition-colors ${
        activeView === 'quest'
          ? 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
          : 'border-[#64748B] bg-white text-[#1F2937] hover:bg-[#FFF7ED]'
      }`}
    >
      <span aria-hidden="true">🎮</span> クエスト
    </button>
    <button
      type="button"
      data-testid="view-extras-btn"
      aria-pressed={activeView === 'extras'}
      onclick={() => {
        activeView = 'extras';
      }}
      class={`min-h-[44px] cursor-pointer rounded-full border-2 px-4 py-1.5 text-[14px] font-bold transition-colors ${
        activeView === 'extras'
          ? 'border-[#0284C7] bg-[#38BDF8] text-[#1F2937]'
          : 'border-[#64748B] bg-white text-[#1F2937] hover:bg-[#F0F9FF]'
      }`}
    >
      <span aria-hidden="true">🎲</span> おまけ
    </button>
    <button
      type="button"
      data-testid="view-all-btn"
      aria-pressed={activeView === 'all'}
      onclick={() => {
        activeView = 'all';
      }}
      class={`min-h-[44px] cursor-pointer rounded-full border-2 px-4 py-1.5 text-[14px] font-bold transition-colors ${
        activeView === 'all'
          ? 'border-[#059669] bg-[#34D399] text-[#1F2937]'
          : 'border-[#64748B] bg-white text-[#1F2937] hover:bg-[#ECFDF5]'
      }`}
    >
      <span aria-hidden="true">📋</span> ぜんぶ見る
    </button>
  </div>

  <!-- ビュー1：1画面＝1ミッション クエストモード（ON時はスプリットスクリーン） -->
  {#if activeView === 'quest' && currentStage}
    <div
      class={dark
        ? 'mx-auto grid grid-cols-1 items-start gap-3 lg:grid-cols-12'
        : 'mx-auto max-w-[820px]'}
    >
      <div class={dark ? 'min-w-0 lg:col-span-8' : 'min-w-0'}>
        <!-- 冒険ステージバー（モバイルでも横はみ出しゼロの4列→8列グリッド） -->
        <nav
          aria-label="クエスト ステージ"
          data-testid="quest-progress-bar"
          class="no-print mb-3 grid grid-cols-4 gap-1.5 sm:grid-cols-8"
        >
          {#each QUEST_STAGES as st (st.id)}
            {@const isCurrent = st.index === stageIndex}
            {@const isPast = st.index < stageIndex}
            <button
              type="button"
              data-testid={`quest-step-${st.id}`}
              aria-current={isCurrent ? 'step' : undefined}
              onclick={() => goToStage(st.index)}
              class={`min-h-[44px] min-w-0 cursor-pointer rounded-xl border-2 px-1 py-1 text-center text-[11.5px] leading-tight font-bold transition-colors ${
                isCurrent
                  ? st.isBoss
                    ? 'border-[#FB7185] bg-[#BE123C] text-white'
                    : dark
                      ? 'border-[#FACC15] bg-[#FACC15] text-[#0B1026]'
                      : 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
                  : isPast
                    ? dark
                      ? 'border-[#A3E635] bg-[#1A2E05] text-[#ECFCCB]'
                      : 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
                    : dark
                      ? 'border-[#334155] bg-[#1E293B] text-[#CBD5E1] hover:bg-[#334155]'
                      : 'border-[#CBD5E1] bg-white text-[#4B5563] hover:bg-[#FFF7ED]'
              }`}
            >
              <span class="block text-[10.5px] opacity-80">{st.index + 1}</span>
              <span class="block truncate">{st.shortLabel}</span>
            </button>
          {/each}
        </nav>

        <!-- 1枚クエストカード（シェイクはフォーカス維持のためクラス付け替えで実行） -->
        <section
          data-testid="quest-card"
          class={`rounded-2xl p-4 sm:p-6 ${
            dark
              ? dopaStore.feverActive
                ? 'dopa-neon-card dopa-rainbow-border'
                : 'dopa-neon-card'
              : 'kids-card'
          } ${currentStage.isBoss ? 'border-[3px] border-[#FB7185]' : ''} ${
            isShaking ? 'dopa-shake' : ''
          }`}
        >
          <!-- 相棒キャラ＆ステージバッジ＆視線直近のドデカコンボ -->
          <div class="no-print mb-3 flex flex-wrap items-center justify-between gap-2">
            <span
              class={`inline-flex items-center rounded-full px-3 py-1 text-[12.5px] font-bold ${
                currentStage.isBoss
                  ? 'border border-[#FB7185] bg-[#9F1239] text-white'
                  : dark
                    ? 'border border-[#22D3EE] bg-[#0C4A6E] text-[#E0F2FE]'
                    : 'border border-[#C2410C] bg-[#FFF7ED] text-[#9A3412]'
              }`}
            >
              {currentStage.badge}（{stageIndex + 1} / {QUEST_STAGES.length}）
            </span>
            <div class="flex flex-wrap items-center gap-1.5">
              {#if dopaStore.combo > 0}
                <span
                  data-testid="dopa-big-combo"
                  class={`rounded-full border-2 px-3 py-0.5 text-[14px] font-black ${
                    dark
                      ? 'dopa-combo-bump border-[#FACC15] bg-[#E879F9] text-[#0B1026]'
                      : 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
                  }`}
                >
                  🔥 {dopaStore.combo} COMBO!!
                </span>
              {/if}
              <div
                data-testid="dopa-buddy"
                class={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-[13px] font-bold ${
                  dark
                    ? 'border-[#E879F9] bg-[#3B0764] text-[#FAE8FF]'
                    : 'border-[#0284C7] bg-[#F0F9FF] text-[#1F2937]'
                }`}
              >
                <span aria-hidden="true" class="text-[18px] leading-none">{buddyEmoji}</span>
                <span>{dopaStore.buddyLine}</span>
              </div>
            </div>
          </div>

          <h2
            class={`no-print m-0 mb-1 text-[clamp(21px,4.8vw,27px)] font-black ${
              dark ? 'dopa-text-stroke text-[#FACC15]' : 'text-[#1F2937]'
            }`}
          >
            {currentStage.question}
          </h2>
          <p
            class={`no-print m-0 mb-4 text-[14.5px] font-bold ${
              dark ? 'text-[#E2E8F0]' : 'text-[#4B5563]'
            }`}
          >
            {currentStage.subline}
          </p>

          <!-- STAGE 1: 本のたいとる -->
          {#if currentStage.id === 'title'}
            <div class="space-y-4">
              <div>
                <label for="bookTitle" class="sr-only">本の たいとる</label>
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
                  placeholder="ここに 本の たいとるを 入力！"
                  class={`min-h-[52px] w-full rounded-2xl border-2 border-[#64748B] bg-white px-4 py-3 text-[17px] font-bold text-[#1F2937] focus:border-[#C2410C] ${
                    bumpField === 'bookTitle' ? 'dopa-card-bump' : ''
                  }`}
                />
                {#if remainingCharsHint(kidsStore.data.bookTitle, KIDS_INPUT_LIMITS.bookTitle)}
                  <p class="m-0 mt-1 text-right text-[12px] font-bold text-[#4B5563]">
                    {remainingCharsHint(kidsStore.data.bookTitle, KIDS_INPUT_LIMITS.bookTitle)}
                  </p>
                {/if}
              </div>

              <div class="rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] p-3">
                <span
                  id="quest-length-label"
                  class="mb-1.5 block text-[13.5px] font-bold text-[#1F2937]"
                >
                  <span aria-hidden="true">📏</span> まいすうを えらぼう（学校のおたよりを チェック）
                </span>
                <div role="group" aria-labelledby="quest-length-label" class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid="kids-length-800"
                    aria-pressed={kidsStore.data.targetLength === 800}
                    onclick={() => selectLength(800)}
                    class={`min-h-[44px] cursor-pointer rounded-xl border-2 px-4 py-1.5 text-[14px] font-bold ${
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
                    class={`min-h-[44px] cursor-pointer rounded-xl border-2 px-4 py-1.5 text-[14px] font-bold ${
                      kidsStore.data.targetLength === 1200
                        ? 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
                        : 'border-[#64748B] bg-white text-[#1F2937] hover:bg-[#FFF7ED]'
                    }`}
                  >
                    1,200字（3まい・コンクール上限）
                  </button>
                </div>
              </div>

              {#if currentStage.example}
                <details class="rounded-xl border border-[#D97706] bg-[#FFFBEB] px-3.5 py-2">
                  <summary
                    class="min-h-[44px] cursor-pointer py-2 text-[14px] font-bold text-[#92400E]"
                  >
                    💡 れいを 見る
                  </summary>
                  <p class="m-0 pb-2 text-[14.5px] font-bold text-[#1F2937]">
                    {currentStage.example}
                  </p>
                </details>
              {/if}
            </div>

            <!-- STAGE 2: ふせんの3つのやくそく -->
          {:else if currentStage.id === 'fusen'}
            <div class="space-y-3">
              <div class="rounded-2xl border-2 border-[#C2410C] bg-[#FFF7ED] p-4">
                <ul class="m-0 list-none space-y-2.5 p-0 text-[16px] font-bold text-[#1F2937]">
                  <li>① 本1さつぜんぶ あわせて 3〜5まいまで！</li>
                  <li>② さいしょに 手もとに 5まいだけ 出す（たばは しまう！）</li>
                  <li>③ 6こめは、まえの 1まいを はがして はりかえる</li>
                </ul>
              </div>
              <p
                class="m-0 rounded-xl border border-[#059669] bg-[#ECFDF5] px-3.5 py-2.5 text-[14.5px] font-bold text-[#065F46]"
              >
                <span aria-hidden="true">✅</span> 1色だけで OK！文字なし OK！1まい 見つかったら クリア！
              </p>
            </div>

            <!-- STAGE 3: きもちことばずかん -->
          {:else if currentStage.id === 'feelings'}
            <div class="rounded-2xl bg-white p-3 text-[#1F2937]">
              <FeelingDict />
            </div>

            <!-- STAGE 4: どんなお話？ -->
          {:else if currentStage.id === 'summary'}
            <div class="space-y-3">
              <label for="bookSummary" class="sr-only">どんな お話？</label>
              <input
                id="bookSummary"
                type="text"
                maxlength={KIDS_INPUT_LIMITS.bookSummary}
                value={kidsStore.data.bookSummary}
                oninput={(e) =>
                  handleFieldInput(
                    'bookSummary',
                    e.currentTarget.value,
                    Boolean((e as InputEvent).isComposing)
                  )}
                placeholder="ひとことで 打ってみよう！"
                class={`min-h-[52px] w-full rounded-2xl border-2 border-[#64748B] bg-white px-4 py-3 text-[16px] font-bold text-[#1F2937] focus:border-[#C2410C] ${
                  bumpField === 'bookSummary' ? 'dopa-card-bump' : ''
                }`}
              />
              {#if remainingCharsHint(kidsStore.data.bookSummary, KIDS_INPUT_LIMITS.bookSummary)}
                <p class="m-0 text-right text-[12px] font-bold text-[#4B5563]">
                  {remainingCharsHint(kidsStore.data.bookSummary, KIDS_INPUT_LIMITS.bookSummary)}
                </p>
              {/if}
              {#if currentStage.starterChips}
                <div class="flex flex-wrap gap-2">
                  {#each currentStage.starterChips as chip (chip)}
                    <button
                      type="button"
                      data-testid={`starter-chip-${chip}`}
                      onclick={() => insertChip('bookSummary', chip)}
                      class="min-h-[44px] cursor-pointer rounded-full border-2 border-[#0284C7] bg-[#F0F9FF] px-3.5 py-1.5 text-[14px] font-bold text-[#1F2937] hover:bg-[#BAE6FD]"
                    >
                      ＋ {chip}
                    </button>
                  {/each}
                </div>
              {/if}
              {#if currentStage.example}
                <details class="rounded-xl border border-[#D97706] bg-[#FFFBEB] px-3.5 py-2">
                  <summary
                    class="min-h-[44px] cursor-pointer py-2 text-[14px] font-bold text-[#92400E]"
                  >
                    💡 れいを 見る
                  </summary>
                  <p class="m-0 pb-2 text-[14.5px] font-bold text-[#1F2937]">
                    {currentStage.example}
                  </p>
                </details>
              {/if}
            </div>

            <!-- STAGE 5〜7: はこ① / BOSSはこ② / はこ③ -->
          {:else if currentStage.id === 'box1' || currentStage.id === 'box2' || currentStage.id === 'box3'}
            {@const field = currentStage.id}
            <div class="space-y-3">
              <label for={field} class="sr-only">{currentStage.question}</label>
              <textarea
                id={field}
                rows={4}
                maxlength={KIDS_INPUT_LIMITS[field]}
                value={kidsStore.data[field]}
                oninput={(e) =>
                  handleFieldInput(
                    field,
                    e.currentTarget.value,
                    Boolean((e as InputEvent).isComposing)
                  )}
                onkeydown={(e) => handleTextareaKeydown(e, field)}
                placeholder="ことばを ぽんっと 打つだけで OK！おうちの人に 打ってもらっても OK！"
                class={`w-full rounded-2xl border-2 bg-white p-3.5 text-[16px] leading-relaxed font-bold text-[#1F2937] ${
                  currentStage.isBoss
                    ? 'border-[#BE123C] focus:border-[#BE123C]'
                    : 'border-[#64748B] focus:border-[#C2410C]'
                } ${bumpField === field ? 'dopa-card-bump' : ''}`}
              ></textarea>
              {#if remainingCharsHint(kidsStore.data[field], KIDS_INPUT_LIMITS[field])}
                <p class="m-0 text-right text-[12px] font-bold text-[#4B5563]">
                  {remainingCharsHint(kidsStore.data[field], KIDS_INPUT_LIMITS[field])}
                </p>
              {/if}

              {#if currentStage.id === 'box2' && kidsStore.data.pickedWords.length > 0}
                <div class="rounded-xl border border-[#C2410C] bg-[#FFF7ED] p-2.5">
                  <p class="m-0 mb-1.5 text-[12.5px] font-bold text-[#9A3412]">
                    ⭐ さっき えらんだ きもち（おすと ボーナス！）：
                  </p>
                  <div class="flex flex-wrap gap-1.5">
                    {#each kidsStore.data.pickedWords as word (word)}
                      <button
                        type="button"
                        data-testid={`picked-insert-chip-${word}`}
                        onclick={() => insertChip('box2', word)}
                        class="min-h-[44px] cursor-pointer rounded-full border-2 border-[#C2410C] bg-[#FF8A3D] px-3 py-1 text-[13.5px] font-bold text-[#1F2937] hover:bg-[#FFA94D]"
                      >
                        ＋ {word}
                      </button>
                    {/each}
                  </div>
                </div>
              {/if}

              {#if currentStage.starterChips}
                <div>
                  <p class="m-0 mb-1.5 text-[12.5px] font-bold text-[#4B5563]">
                    ワンタップ おたすけチップ：
                  </p>
                  <div class="flex flex-wrap gap-2">
                    {#each currentStage.starterChips as chip (chip)}
                      <button
                        type="button"
                        data-testid={`starter-chip-${chip}`}
                        onclick={() => insertChip(field, chip)}
                        class="min-h-[44px] cursor-pointer rounded-full border-2 border-[#0284C7] bg-[#F0F9FF] px-3.5 py-1.5 text-[14px] font-bold text-[#1F2937] hover:bg-[#BAE6FD]"
                      >
                        ＋ {chip}
                      </button>
                    {/each}
                  </div>
                </div>
              {/if}

              {#if currentStage.example}
                <details class="rounded-xl border border-[#D97706] bg-[#FFFBEB] px-3.5 py-2">
                  <summary
                    class="min-h-[44px] cursor-pointer py-2 text-[14px] font-bold text-[#92400E]"
                  >
                    💡 れいを 見る
                  </summary>
                  <p class="m-0 pb-2 text-[14.5px] font-bold text-[#1F2937]">
                    {currentStage.example}
                  </p>
                </details>
              {/if}
            </div>

            <!-- STAGE 8: ゴール（リザルト＋4段落設計図） -->
          {:else}
            <div class="space-y-4">
              <div
                data-testid="quest-result-card"
                class={`no-print rounded-2xl border-[3px] p-4 ${gradeClass(goalResult.grade)}`}
              >
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p class="m-0 text-[13px] font-bold">クエスト リザルト</p>
                    <p class="m-0 text-[16px] font-bold text-[#1F2937]">{goalResult.message}</p>
                  </div>
                  <span
                    class="inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#1F2937] bg-white text-[30px] font-bold text-[#1F2937]"
                  >
                    {goalResult.grade}
                  </span>
                </div>
                <div class="mt-3 flex flex-wrap gap-2 text-[13.5px] font-bold text-[#1F2937]">
                  <span class="rounded-full bg-white/85 px-3 py-1">
                    Lv.{rank.level}
                    {rank.title}
                  </span>
                  <span class="rounded-full bg-white/85 px-3 py-1">パワー {dopaStore.xp}P</span>
                  <span class="rounded-full bg-white/85 px-3 py-1">
                    さいだい {dopaStore.maxCombo} コンボ
                  </span>
                </div>
              </div>

              {#if collectedCards.length > 0}
                <div
                  class="no-print rounded-2xl border-2 border-[#22D3EE] bg-[#0B1026] p-3.5 text-[#F8FAFC]"
                >
                  <p class="m-0 mb-2 text-[13.5px] font-black text-[#FACC15]">
                    🎰 ゲットした ガチャしょうごう（{collectedCards.length}/{GACHA_CARDS.length}）
                  </p>
                  <div class="flex flex-wrap gap-1.5">
                    {#each collectedCards as card (card.id)}
                      <span
                        class="rounded-full border border-[#E879F9] bg-[#1E1B4B] px-2.5 py-0.5 text-[12px] font-bold text-[#FAE8FF]"
                      >
                        {getRarityBadgeText(card.rarity)}
                        {card.emoji}
                        {card.name} ×{dopaStore.gachaCollection[card.id]}
                      </span>
                    {/each}
                  </div>
                </div>
              {/if}

              <div class="rounded-2xl bg-white p-2 text-[#1F2937] sm:p-3">
                <BlueprintPreview
                  model={blueprintModel}
                  {copyStatus}
                  {fallbackCopyText}
                  onCopy={handleCopyBlueprint}
                  onBindRoot={(el) => {
                    blueprintEl = el;
                  }}
                />
              </div>

              <div class="no-print flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  data-testid="kids-clear-btn"
                  onclick={() => {
                    showClearModal = true;
                  }}
                  class="min-h-[44px] cursor-pointer rounded-full border-2 border-[#64748B] bg-[#E2E8F0] px-5 py-2.5 text-[14.5px] font-bold text-[#1F2937] hover:bg-[#CBD5E1]"
                >
                  ぜんぶ けす（やりなおす）
                </button>
              </div>
            </div>
          {/if}

          <!-- ステージ下部の大きな前後ナビ -->
          <div
            class="no-print mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#FDE68A] pt-4"
          >
            <button
              type="button"
              data-testid="quest-prev-btn"
              disabled={stageIndex === 0}
              onclick={handlePrevStage}
              class="min-h-[48px] cursor-pointer rounded-full border-2 border-[#64748B] bg-white px-5 py-2 text-[15px] font-bold text-[#1F2937] disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← もどる
            </button>

            {#if stageIndex < QUEST_STAGES.length - 1}
              <button
                type="button"
                data-testid="quest-next-btn"
                onclick={handleNextStage}
                class="kids-cta min-h-[48px] cursor-pointer rounded-full border-2 border-[#C2410C] px-6 py-2 text-[16px] font-bold transition-transform hover:-translate-y-0.5"
              >
                {#if currentStage.id === 'fusen'}
                  わかった！つぎへ →
                {:else if currentStage.id === 'box3'}
                  <span aria-hidden="true">✨</span> せっけいずを みる！ →
                {:else}
                  つぎへ！ →
                {/if}
              </button>
            {:else}
              <button
                type="button"
                onclick={() => {
                  activeView = 'extras';
                  extrasTab = 'games';
                }}
                class="min-h-[48px] cursor-pointer rounded-full border-2 border-[#0284C7] bg-[#BAE6FD] px-5 py-2 text-[15px] font-bold text-[#1F2937] hover:bg-[#7DD3FC]"
              >
                <span aria-hidden="true">🎲</span> ことばあそびへ →
              </button>
            {/if}
          </div>
        </section>
      </div>

      {#if dark}
        <div class="min-w-0 lg:col-span-4">
          <DopaSplitCanvas />
        </div>
      {/if}
    </div>

    <!-- ビュー2：おまけモード（5ステップ / 3つのひみつ / ことばあそび） -->
  {:else if activeView === 'extras'}
    <div class="mx-auto max-w-[820px] text-[#1F2937]">
      <div class="no-print mb-3 flex flex-wrap gap-2" role="group" aria-label="おまけメニュー">
        <button
          type="button"
          data-testid="extras-tab-steps"
          aria-pressed={extrasTab === 'steps'}
          onclick={() => {
            extrasTab = 'steps';
          }}
          class={`min-h-[44px] cursor-pointer rounded-full border-2 px-4 py-1.5 text-[14px] font-bold ${
            extrasTab === 'steps'
              ? 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
              : 'border-[#64748B] bg-white text-[#1F2937]'
          }`}
        >
          <span aria-hidden="true">🗺️</span> 5ステップ
        </button>
        <button
          type="button"
          data-testid="extras-tab-secrets"
          aria-pressed={extrasTab === 'secrets'}
          onclick={() => {
            extrasTab = 'secrets';
          }}
          class={`min-h-[44px] cursor-pointer rounded-full border-2 px-4 py-1.5 text-[14px] font-bold ${
            extrasTab === 'secrets'
              ? 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
              : 'border-[#64748B] bg-white text-[#1F2937]'
          }`}
        >
          <span aria-hidden="true">✨</span> 3つのひみつ
        </button>
        <button
          type="button"
          data-testid="extras-tab-games"
          aria-pressed={extrasTab === 'games'}
          onclick={() => {
            extrasTab = 'games';
          }}
          class={`min-h-[44px] cursor-pointer rounded-full border-2 px-4 py-1.5 text-[14px] font-bold ${
            extrasTab === 'games'
              ? 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
              : 'border-[#64748B] bg-white text-[#1F2937]'
          }`}
        >
          <span aria-hidden="true">🎲</span> ことばあそび
        </button>
      </div>

      {#if extrasTab === 'steps'}
        <section id="steps" class="kids-card p-5 sm:p-6">
          <h2 class="mt-0 mb-3 text-[20px] font-bold text-[#9A3412]">
            <span aria-hidden="true">🗺️</span> 5ステップ ぼうけんマップ
          </h2>
          <StepMap />
        </section>
      {:else if extrasTab === 'secrets'}
        <section id="secrets" class="kids-card p-5 sm:p-6">
          <h2 class="mt-0 mb-3 text-[20px] font-bold text-[#9A3412]">
            <span aria-hidden="true">✨</span> さいしょに 知っておこう！3つの ひみつ
          </h2>
          <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div
              class="min-w-0 rounded-2xl border-2 border-dashed border-[#D97706] bg-[#FFF9EB] p-4"
            >
              <h3 class="mt-0 mb-1.5 text-[16px] font-bold text-[#92400E]">
                ① むずかしい ことばは いらない！
              </h3>
              <p class="m-0 text-[14.5px] text-[#1F2937]">
                「どの ページの セリフが すきだったか」を 話すだけで、すごい かんそうになるよ！
              </p>
            </div>
            <div
              class="min-w-0 rounded-2xl border-2 border-dashed border-[#D97706] bg-[#FFF9EB] p-4"
            >
              <h3 class="mt-0 mb-1.5 text-[16px] font-bold text-[#92400E]">
                ② 「おもしろかった！」が スタート
              </h3>
              <p class="m-0 text-[14.5px] text-[#1F2937]">
                心が うごいた さいしょの 合図！そこから 少しずつ 広げていこう。
              </p>
            </div>
            <div
              class="min-w-0 rounded-2xl border-2 border-dashed border-[#D97706] bg-[#FFF9EB] p-4"
            >
              <h3 class="mt-0 mb-1.5 text-[16px] font-bold text-[#92400E]">
                ③ いい子の まとめは いらない！
              </h3>
              <p class="m-0 text-[14.5px] text-[#1F2937]">
                「えっ、なんで？」「じぶんなら こうしないな」も すばらしい かんそうだよ！
              </p>
            </div>
          </div>
        </section>
      {:else}
        <section id="games" class="kids-card p-5 sm:p-6">
          <h2 class="mt-0 mb-3 text-[20px] font-bold text-[#9A3412]">
            <span aria-hidden="true">🎮</span> ふだんから できる！ことばあそび
          </h2>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="min-w-0 rounded-2xl border-2 border-[#F9A8D4] bg-[#FDF2F8] p-4">
              <h3 class="mt-0 mb-1.5 text-[16.5px] font-bold text-[#1F2937]">
                <span aria-hidden="true">🚫</span>「たのしかった」なしチャレンジ！
              </h3>
              <p class="mt-0 mb-3 text-[14.5px] text-[#374151]">
                お<ruby>題<rp>(</rp><rt aria-hidden="true">だい</rt><rp>)</rp></ruby
                >について、「たのしかった」「おもしろかった」を つかわずに 話してみよう！
              </p>
              <WordGame />
            </div>
            <div class="min-w-0 rounded-2xl border-2 border-[#C7D2FE] bg-[#EEF2FF] p-4">
              <h3 class="mt-0 mb-1.5 text-[16.5px] font-bold text-[#1F2937]">
                <span aria-hidden="true">✏️</span> 3行にっき チャレンジ
              </h3>
              <div
                class="rounded-xl border border-dashed border-[#6366F1] bg-white px-3.5 py-3 text-[14.5px] text-[#1F2937]"
              >
                <strong>1行目：</strong>きょう、ミニトマトを うえた。<br />
                <strong>2行目：</strong>まだ 小さくて はっぱしか ない。<br />
                <strong>3行目：</strong>はやく
                <ruby>実<rp>(</rp><rt aria-hidden="true">み</rt><rp>)</rp></ruby>が なって
                ほしいな。
              </div>
            </div>
          </div>
        </section>
      {/if}
    </div>

    <!-- ビュー3：ぜんぶ見るモード（おうちの人確認用・従来一覧） -->
  {:else}
    <div class="mx-auto max-w-[860px] space-y-6 text-[#1F2937]">
      <section class="kids-card no-print p-5 sm:p-6">
        <h2 class="mt-0 mb-3.5 text-[21px] font-bold text-[#9A3412]">
          <span aria-hidden="true">🗺️</span> 5ステップ ぼうけんマップ
        </h2>
        <StepMap />
      </section>
      <section class="kids-card no-print p-5 sm:p-6">
        <h2 class="mt-0 mb-3.5 text-[21px] font-bold text-[#9A3412]">
          <span aria-hidden="true">💬</span> きもちことば ずかん
        </h2>
        <FeelingDict />
      </section>
      <section class="kids-card p-5 sm:p-6">
        <h2 class="no-print mt-0 mb-3.5 text-[21px] font-bold text-[#9A3412]">
          <span aria-hidden="true">📦</span> 「3つの はこメモ」メーカー＆<ruby
            >設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby
          >
        </h2>
        <MemoMaker />
      </section>
      <section class="kids-card no-print p-5 sm:p-6">
        <h2 class="mt-0 mb-3.5 text-[21px] font-bold text-[#9A3412]">
          <span aria-hidden="true">🎮</span> ことばあそび
        </h2>
        <WordGame />
      </section>
    </div>
  {/if}

  {#if activeView === 'quest'}
    <ClearConfirmDialog
      open={showClearModal}
      onConfirm={confirmClearAll}
      onClose={() => {
        showClearModal = false;
      }}
    />
  {/if}
</div>
