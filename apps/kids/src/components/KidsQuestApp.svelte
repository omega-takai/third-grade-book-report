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

  function gradePanelClass(grade: 'S' | 'A' | 'B'): string {
    if (grade === 'S') return 'kids-subpanel-amber';
    if (grade === 'A') return 'kids-subpanel-accent';
    return 'kids-subpanel-lime';
  }
</script>

<div
  data-testid="kids-app-shell"
  data-theme={dark ? 'dopagaki' : 'calm'}
  class="min-w-0 overflow-x-clip"
>
  {#if kidsStore.storageWarning || kidsStore.recoveryReason}
    <div
      role="status"
      aria-live="polite"
      data-testid="storage-warning"
      class="kids-warning-banner no-print mb-3 px-4 py-2.5 text-sm font-bold"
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

  <!-- コンパクト HUD（統一計器群・演出ON/ひかえめ・音・FEVERバー） -->
  <DopaControls />

  <!-- 一体型3等分セグメントビュー切替（1行固定） -->
  <div
    class="kids-seg-track no-print mx-auto mb-3 max-w-[540px]"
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
      class={`kids-seg-btn ${activeView === 'quest' ? 'kids-seg-btn-active-yellow' : ''}`}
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
      class={`kids-seg-btn ${activeView === 'extras' ? 'kids-seg-btn-active-cyan' : ''}`}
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
      class={`kids-seg-btn ${activeView === 'all' ? 'kids-seg-btn-active-lime' : ''}`}
    >
      <span aria-hidden="true">📋</span> ぜんぶ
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
        <!-- 冒険ステージバー（モバイル4列→PC8列） -->
        <nav
          aria-label="クエスト ステージ"
          data-testid="quest-progress-bar"
          class="no-print mb-2.5 grid grid-cols-4 gap-1.5 sm:grid-cols-8"
        >
          {#each QUEST_STAGES as st (st.id)}
            {@const isCurrent = st.index === stageIndex}
            {@const isPast = st.index < stageIndex}
            <button
              type="button"
              data-testid={`quest-step-${st.id}`}
              aria-current={isCurrent ? 'step' : undefined}
              onclick={() => goToStage(st.index)}
              class={`min-h-[44px] min-w-0 cursor-pointer rounded-xl border-2 px-1 py-1 text-center text-[11px] leading-tight font-black transition-all ${
                isCurrent
                  ? st.isBoss
                    ? 'border-[#FB7185] bg-[#BE123C] text-white shadow-[0_3px_0_#881337]'
                    : 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--ink-on-accent)] shadow-[0_3px_0_var(--accent-primary-shadow)]'
                  : isPast
                    ? dark
                      ? 'border-[#A3E635] bg-[#0F2920] text-[#ECFCCB]'
                      : 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
                    : dark
                      ? 'border-[#28355F] bg-[#101730] text-[#94A3B8] hover:border-[#3B4F8C] hover:text-[#F8FAFC]'
                      : 'border-[#CBD5E1] bg-white text-[#4B5563] hover:bg-[#FFF7ED]'
              }`}
            >
              <span class="block text-[10px] font-extrabold tabular-nums opacity-85">
                {isPast ? '✓' : st.index + 1}
              </span>
              <span class="block truncate">{st.shortLabel}</span>
            </button>
          {/each}
        </nav>

        <!-- 1枚クエストカード（シェイクはフォーカス維持のためクラス付け替えで実行） -->
        <section
          data-testid="quest-card"
          class={`kids-panel p-4 sm:p-6 ${currentStage.isBoss ? 'kids-panel-boss' : ''} ${
            dark && dopaStore.feverActive ? 'dopa-rainbow-border' : ''
          } ${isShaking ? 'dopa-shake' : ''}`}
        >
          <!-- 相棒キャラ＆ステージバッジ＆視線直近のドデカコンボ -->
          <div class="no-print mb-3 flex flex-wrap items-center justify-between gap-2">
            <span
              class={`inline-flex items-center rounded-lg border-2 px-2.5 py-0.5 text-[12px] font-black tracking-wide tabular-nums ${
                currentStage.isBoss
                  ? 'border-[#FB7185] bg-[#9F1239] text-white'
                  : dark
                    ? 'border-[#22D3EE] bg-[#0C223F] text-[#E0F2FE]'
                    : 'border-[#C2410C] bg-[#FFF7ED] text-[#9A3412]'
              }`}
            >
              {currentStage.badge}（{stageIndex + 1} / {QUEST_STAGES.length}）
            </span>
            <div class="flex flex-wrap items-center gap-1.5">
              {#if dopaStore.combo > 0}
                <span
                  data-testid="dopa-big-combo"
                  class={`rounded-lg border-2 px-2.5 py-0.5 text-[13px] font-black tabular-nums ${
                    dark
                      ? 'dopa-combo-bump border-[#FACC15] bg-[#E879F9] text-[#070B1A]'
                      : 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
                  }`}
                >
                  🔥 {dopaStore.combo} COMBO!!
                </span>
              {/if}
              <div
                data-testid="dopa-buddy"
                class={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-0.5 text-[12.5px] font-bold ${
                  dark
                    ? 'border-[#E879F9] bg-[#23103B] text-[#FAE8FF]'
                    : 'border-[#0284C7] bg-[#F0F9FF] text-[#1F2937]'
                }`}
              >
                <span aria-hidden="true" class="text-[17px] leading-none">{buddyEmoji}</span>
                <span>{dopaStore.buddyLine}</span>
              </div>
            </div>
          </div>

          <h2
            class={`no-print m-0 mb-1 text-[clamp(20px,4.8vw,26px)] leading-snug font-black [text-wrap:balance] ${
              dark ? 'dopa-text-stroke text-[#FACC15]' : 'text-[#1F2937]'
            }`}
          >
            {currentStage.question}
          </h2>
          <p class="no-print m-0 mb-4 text-[14.5px] font-bold text-[var(--ink-secondary)]">
            {currentStage.subline}
          </p>

          <!-- STAGE 1: 本のたいとる -->
          {#if currentStage.id === 'title'}
            <div class="space-y-3.5">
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
                  class={`kids-input min-h-[52px] w-full px-4 py-3 text-[17px] ${
                    bumpField === 'bookTitle' ? 'dopa-card-bump' : ''
                  }`}
                />
                {#if remainingCharsHint(kidsStore.data.bookTitle, KIDS_INPUT_LIMITS.bookTitle)}
                  <p
                    class="m-0 mt-1 text-right text-[12px] font-bold text-[var(--ink-muted)] tabular-nums"
                  >
                    {remainingCharsHint(kidsStore.data.bookTitle, KIDS_INPUT_LIMITS.bookTitle)}
                  </p>
                {/if}
              </div>

              <div class="kids-subpanel p-3">
                <span
                  id="quest-length-label"
                  class="mb-2 block text-[13px] font-bold text-[var(--ink-primary)]"
                >
                  <span aria-hidden="true">📏</span> まいすうを えらぼう（学校のおたよりを チェック）
                </span>
                <div
                  role="group"
                  aria-labelledby="quest-length-label"
                  class="grid grid-cols-1 gap-2 sm:grid-cols-3"
                >
                  <button
                    type="button"
                    data-testid="kids-length-400"
                    aria-pressed={kidsStore.data.targetLength === 400}
                    onclick={() => selectLength(400)}
                    class={`kids-btn px-3 py-2 text-[13.5px] ${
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
                    class={`kids-btn px-3 py-2 text-[13.5px] ${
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
                    class={`kids-btn px-3 py-2 text-[13.5px] ${
                      kidsStore.data.targetLength === 1200 ? 'kids-btn-primary' : 'kids-btn-ghost'
                    }`}
                  >
                    1,200字（3まい・コンクール上限）
                  </button>
                </div>
              </div>

              {#if currentStage.examples && currentStage.examples.length > 0}
                <details
                  open={Boolean(currentStage.examplesOpenByDefault)}
                  data-testid={`stage-examples-${currentStage.id}`}
                  class="kids-details px-3.5 py-1.5"
                >
                  <summary class="min-h-[44px] cursor-pointer py-2 text-[14px] font-black">
                    💡 書きかたの れい（{currentStage.examples.length}こ）
                  </summary>
                  <ul class="m-0 list-none space-y-2 p-0 pb-2.5">
                    {#each currentStage.examples as ex (`${ex.tag}-${ex.text}`)}
                      <li class="kids-subpanel px-3 py-2">
                        <span class="kids-stat-pill mb-1">{ex.tag}</span>
                        <p class="m-0 text-[14px] font-bold text-[var(--ink-primary)]">{ex.text}</p>
                      </li>
                    {/each}
                  </ul>
                </details>
              {/if}
            </div>

            <!-- STAGE 2: ふせんの3つのやくそく -->
          {:else if currentStage.id === 'fusen'}
            <div class="space-y-3">
              <div class="kids-subpanel-amber p-4">
                <ul class="m-0 list-none space-y-2.5 p-0 text-[15.5px] font-bold">
                  <li>① 本1さつぜんぶ あわせて 3〜5まいまで！</li>
                  <li>② さいしょに 手もとに 5まいだけ 出す（たばは しまう！）</li>
                  <li>③ 6こめは、まえの 1まいを はがして はりかえる</li>
                </ul>
              </div>
              <p class="kids-subpanel-lime m-0 px-3.5 py-2.5 text-[14.5px] font-bold">
                <span aria-hidden="true">✅</span> 1色だけで OK！文字なし OK！1まい 見つかったら クリア！
              </p>
            </div>

            <!-- STAGE 3: きもちことばずかん（白ラッパー撤去で完全統一） -->
          {:else if currentStage.id === 'feelings'}
            <FeelingDict />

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
                class={`kids-input min-h-[52px] w-full px-4 py-3 text-[16px] ${
                  bumpField === 'bookSummary' ? 'dopa-card-bump' : ''
                }`}
              />
              {#if remainingCharsHint(kidsStore.data.bookSummary, KIDS_INPUT_LIMITS.bookSummary)}
                <p
                  class="m-0 text-right text-[12px] font-bold text-[var(--ink-muted)] tabular-nums"
                >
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
                      class="kids-chip px-3.5 py-1.5 text-[14px]"
                    >
                      ＋ {chip}
                    </button>
                  {/each}
                </div>
              {/if}
              {#if currentStage.examples && currentStage.examples.length > 0}
                <details
                  open={Boolean(currentStage.examplesOpenByDefault)}
                  data-testid={`stage-examples-${currentStage.id}`}
                  class="kids-details px-3.5 py-1.5"
                >
                  <summary class="min-h-[44px] cursor-pointer py-2 text-[14px] font-black">
                    💡 書きかたの れい（{currentStage.examples.length}こ）
                  </summary>
                  <ul class="m-0 list-none space-y-2 p-0 pb-2.5">
                    {#each currentStage.examples as ex (`${ex.tag}-${ex.text}`)}
                      <li class="kids-subpanel px-3 py-2">
                        <span class="kids-stat-pill mb-1">{ex.tag}</span>
                        <p class="m-0 text-[14px] font-bold text-[var(--ink-primary)]">{ex.text}</p>
                      </li>
                    {/each}
                  </ul>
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
                placeholder={field === 'box3'
                  ? '下の「書きかたの れい」や チップから 1つ えらんでみよう！ひとことでも OK！'
                  : 'ことばを ぽんっと 打つだけで OK！おうちの人に 打ってもらっても OK！'}
                class={`kids-input w-full p-3.5 text-[16px] leading-relaxed ${
                  currentStage.isBoss ? 'kids-input-boss' : ''
                } ${bumpField === field ? 'dopa-card-bump' : ''}`}
              ></textarea>
              {#if remainingCharsHint(kidsStore.data[field], KIDS_INPUT_LIMITS[field])}
                <p
                  class="m-0 text-right text-[12px] font-bold text-[var(--ink-muted)] tabular-nums"
                >
                  {remainingCharsHint(kidsStore.data[field], KIDS_INPUT_LIMITS[field])}
                </p>
              {/if}

              {#if currentStage.id === 'box2' && kidsStore.data.pickedWords.length > 0}
                <div class="kids-subpanel-amber p-3">
                  <p
                    class={`m-0 mb-2 text-[12.5px] font-black ${
                      dark ? 'text-[#FEF08A]' : 'text-[#9A3412]'
                    }`}
                  >
                    ⭐ さっき えらんだ きもち（おすと ボーナス！）：
                  </p>
                  <div class="flex flex-wrap gap-2">
                    {#each kidsStore.data.pickedWords as word (word)}
                      <button
                        type="button"
                        data-testid={`picked-insert-chip-${word}`}
                        onclick={() => insertChip('box2', word)}
                        class="kids-chip-picked px-3 py-1 text-[13.5px]"
                      >
                        ＋ {word}
                      </button>
                    {/each}
                  </div>
                </div>
              {/if}

              {#if currentStage.starterChips}
                <div>
                  <p class="m-0 mb-1.5 text-[12.5px] font-bold text-[var(--ink-muted)]">
                    ワンタップ おたすけチップ：
                  </p>
                  <div class="flex flex-wrap gap-2">
                    {#each currentStage.starterChips as chip (chip)}
                      <button
                        type="button"
                        data-testid={`starter-chip-${chip}`}
                        onclick={() => insertChip(field, chip)}
                        class="kids-chip px-3.5 py-1.5 text-[14px]"
                      >
                        ＋ {chip}
                      </button>
                    {/each}
                  </div>
                </div>
              {/if}

              {#if currentStage.examples && currentStage.examples.length > 0}
                <details
                  open={Boolean(currentStage.examplesOpenByDefault)}
                  data-testid={`stage-examples-${currentStage.id}`}
                  class="kids-details px-3.5 py-1.5"
                >
                  <summary class="min-h-[44px] cursor-pointer py-2 text-[14px] font-black">
                    💡 書きかたの れい（{currentStage.examples.length}こ）
                  </summary>
                  <ul class="m-0 list-none space-y-2 p-0 pb-2.5">
                    {#each currentStage.examples as ex (`${ex.tag}-${ex.text}`)}
                      <li class="kids-subpanel px-3 py-2">
                        <span class="kids-stat-pill mb-1">{ex.tag}</span>
                        <p class="m-0 text-[14px] font-bold text-[var(--ink-primary)]">{ex.text}</p>
                      </li>
                    {/each}
                  </ul>
                </details>
              {/if}
            </div>

            <!-- STAGE 8: ゴール（リザルト＋ガチャ図鑑＋4段落設計図） -->
          {:else}
            <div class="space-y-4">
              <div
                data-testid="quest-result-card"
                class={`no-print p-4 ${gradePanelClass(goalResult.grade)}`}
              >
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p
                      class={`m-0 text-[12px] font-black tracking-wider ${
                        dark ? 'text-[#FACC15]' : 'text-[#9A3412]'
                      }`}
                    >
                      QUEST RESULT
                    </p>
                    <p class="m-0 mt-0.5 text-[16px] font-black text-[var(--ink-primary)]">
                      {goalResult.message}
                    </p>
                  </div>
                  <span
                    class={`inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 text-[30px] font-black ${
                      dark
                        ? 'border-[#FACC15] bg-[#070B1A] text-[#FACC15]'
                        : 'border-[#1F2937] bg-white text-[#1F2937]'
                    }`}
                  >
                    {goalResult.grade}
                  </span>
                </div>
                <div class="mt-3 flex flex-wrap gap-2">
                  <span class="kids-stat-pill">Lv.{rank.level} {rank.title}</span>
                  <span class="kids-stat-pill">⚡ {dopaStore.xp}P</span>
                  <span class="kids-stat-pill">🔥 さいだい {dopaStore.maxCombo}</span>
                </div>
              </div>

              {#if collectedCards.length > 0}
                <div class="kids-subpanel-magenta no-print p-3.5">
                  <p
                    class={`m-0 mb-2 text-[13px] font-black ${
                      dark ? 'text-[#FACC15]' : 'text-[#9D174D]'
                    }`}
                  >
                    🎰 ゲットした ガチャしょうごう（{collectedCards.length}/{GACHA_CARDS.length}）
                  </p>
                  <div class="flex flex-wrap gap-1.5">
                    {#each collectedCards as card (card.id)}
                      <span class="kids-stat-pill">
                        {getRarityBadgeText(card.rarity)}
                        {card.emoji}
                        {card.name} ×{dopaStore.gachaCollection[card.id]}
                      </span>
                    {/each}
                  </div>
                </div>
              {/if}

              <!-- 白ラッパー撤去で完全統一 -->
              <BlueprintPreview
                model={blueprintModel}
                {copyStatus}
                {fallbackCopyText}
                onCopy={handleCopyBlueprint}
                onBindRoot={(el) => {
                  blueprintEl = el;
                }}
              />

              <div class="no-print flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  data-testid="kids-clear-btn"
                  onclick={() => {
                    showClearModal = true;
                  }}
                  class="kids-btn kids-btn-ghost px-5 py-2.5 text-[14px]"
                >
                  ぜんぶ けす（やりなおす）
                </button>
              </div>
            </div>
          {/if}

          <!-- ステージ下部の3Dベベル前後ナビ -->
          <div
            class="no-print mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border-subtle)] pt-4"
          >
            <button
              type="button"
              data-testid="quest-prev-btn"
              disabled={stageIndex === 0}
              onclick={handlePrevStage}
              class="kids-btn kids-btn-ghost min-h-[48px] px-5 py-2 text-[15px]"
            >
              ← もどる
            </button>

            {#if stageIndex < QUEST_STAGES.length - 1}
              <button
                type="button"
                data-testid="quest-next-btn"
                onclick={handleNextStage}
                class="kids-btn kids-btn-primary min-h-[48px] px-6 py-2 text-[16px]"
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
                class="kids-btn kids-btn-cyan min-h-[48px] px-5 py-2 text-[15px]"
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

    <!-- ビュー2：おまけモード（5ステップ / ひみつ / あそび） -->
  {:else if activeView === 'extras'}
    <div class="mx-auto max-w-[820px]">
      <!-- 一体型3等分セグメントサブタブ（1行固定） -->
      <div class="kids-seg-track no-print mb-3" role="group" aria-label="おまけメニュー">
        <button
          type="button"
          data-testid="extras-tab-steps"
          aria-pressed={extrasTab === 'steps'}
          onclick={() => {
            extrasTab = 'steps';
          }}
          class={`kids-seg-btn ${extrasTab === 'steps' ? 'kids-seg-btn-active-yellow' : ''}`}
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
          class={`kids-seg-btn ${extrasTab === 'secrets' ? 'kids-seg-btn-active-cyan' : ''}`}
        >
          <span aria-hidden="true">✨</span> ひみつ
        </button>
        <button
          type="button"
          data-testid="extras-tab-games"
          aria-pressed={extrasTab === 'games'}
          onclick={() => {
            extrasTab = 'games';
          }}
          class={`kids-seg-btn ${extrasTab === 'games' ? 'kids-seg-btn-active-magenta' : ''}`}
        >
          <span aria-hidden="true">🎲</span> あそび
        </button>
      </div>

      {#if extrasTab === 'steps'}
        <section id="steps" class="kids-panel p-4 sm:p-6">
          <h2 class="kids-section-title mt-0 mb-3">5ステップ ぼうけんマップ</h2>
          <StepMap />
        </section>
      {:else if extrasTab === 'secrets'}
        <section id="secrets" class="kids-panel p-4 sm:p-6">
          <h2 class="kids-section-title mt-0 mb-3">さいしょに 知っておこう！3つの ひみつ</h2>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div class="kids-subpanel-amber min-w-0 p-4">
              <h3
                class={`mt-0 mb-1.5 text-[15.5px] font-black [text-wrap:balance] ${
                  dark ? 'text-[#FACC15]' : 'text-[#92400E]'
                }`}
              >
                ① むずかしい ことばは いらない！
              </h3>
              <p class="m-0 text-[14px] text-[var(--ink-secondary)]">
                「どの ページの セリフが すきだったか」を 話すだけで、すごい かんそうになるよ！
              </p>
            </div>
            <div class="kids-subpanel-accent min-w-0 p-4">
              <h3
                class={`mt-0 mb-1.5 text-[15.5px] font-black [text-wrap:balance] ${
                  dark ? 'text-[#22D3EE]' : 'text-[#0369A1]'
                }`}
              >
                ② 「おもしろかった！」が スタート
              </h3>
              <p class="m-0 text-[14px] text-[var(--ink-secondary)]">
                心が うごいた さいしょの 合図！そこから 少しずつ 広げていこう。
              </p>
            </div>
            <div class="kids-subpanel-lime min-w-0 p-4">
              <h3
                class={`mt-0 mb-1.5 text-[15.5px] font-black [text-wrap:balance] ${
                  dark ? 'text-[#A3E635]' : 'text-[#065F46]'
                }`}
              >
                ③ いい子の まとめは いらない！
              </h3>
              <p class="m-0 text-[14px] text-[var(--ink-secondary)]">
                「えっ、なんで？」「じぶんなら こうしないな」も すばらしい かんそうだよ！
              </p>
            </div>
          </div>
        </section>
      {:else}
        <section id="games" class="kids-panel p-4 sm:p-6">
          <h2 class="kids-section-title mt-0 mb-3">ふだんから できる！ことばあそび</h2>
          <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div class="kids-subpanel-magenta min-w-0 p-4">
              <h3
                class={`mt-0 mb-1.5 text-[16px] font-black [text-wrap:balance] ${
                  dark ? 'text-[#F0ABFC]' : 'text-[#9D174D]'
                }`}
              >
                <span aria-hidden="true">🚫</span> 「たのしかった」なしチャレンジ！
              </h3>
              <p class="mt-0 mb-3 text-[14px] text-[var(--ink-secondary)]">
                お<ruby>題<rp>(</rp><rt aria-hidden="true">だい</rt><rp>)</rp></ruby
                >について、「たのしかった」「おもしろかった」を つかわずに 話してみよう！
              </p>
              <WordGame />
            </div>
            <div class="kids-subpanel-accent min-w-0 p-4">
              <h3
                class={`mt-0 mb-1.5 text-[16px] font-black [text-wrap:balance] ${
                  dark ? 'text-[#67E8F9]' : 'text-[#1E3A8A]'
                }`}
              >
                <span aria-hidden="true">✏️</span> 3行にっき チャレンジ
              </h3>
              <div
                class={`rounded-xl border border-dashed px-3.5 py-3 text-[14px] ${
                  dark
                    ? 'border-[#22D3EE] bg-[#090E22] text-[#E2E8F0]'
                    : 'border-[#6366F1] bg-white text-[#1F2937]'
                }`}
              >
                <strong class={dark ? 'text-[#FACC15]' : ''}>1行目：</strong>きょう、ミニトマトを
                うえた。<br />
                <strong class={dark ? 'text-[#FACC15]' : ''}>2行目：</strong>まだ 小さくて
                はっぱしか ない。<br />
                <strong class={dark ? 'text-[#FACC15]' : ''}>3行目：</strong>はやく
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
    <div class="mx-auto max-w-[860px] space-y-5">
      <section class="kids-panel no-print p-4 sm:p-6">
        <h2 class="kids-section-title mt-0 mb-3.5">5ステップ ぼうけんマップ</h2>
        <StepMap />
      </section>
      <section class="kids-panel no-print p-4 sm:p-6">
        <h2 class="kids-section-title mt-0 mb-3.5">きもちことば ずかん</h2>
        <FeelingDict />
      </section>
      <section class="kids-panel p-4 sm:p-6">
        <h2 class="kids-section-title no-print mt-0 mb-3.5">
          「3つの はこメモ」メーカー＆<ruby
            >設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby
          >
        </h2>
        <MemoMaker />
      </section>
      <section class="kids-panel no-print p-4 sm:p-6">
        <h2 class="kids-section-title mt-0 mb-3.5">ことばあそび</h2>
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
