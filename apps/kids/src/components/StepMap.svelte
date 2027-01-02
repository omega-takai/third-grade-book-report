<script lang="ts">
  import { STEP_COUNT } from '@bookreport/shared';
  import { KIDS_STEPS } from '../data/steps-kids';
  import { triggerStepClear } from '../lib/dopa-effects.svelte';
  import { hydrateKidsState, kidsStore, setKidsStep } from '../lib/kids-state.svelte';

  $effect(() => {
    hydrateKidsState();
  });

  const completedCount = $derived(kidsStore.data.steps.filter(Boolean).length);
  const progressWidthClass = $derived.by(() => {
    const classes = ['w-0', 'w-1/5', 'w-2/5', 'w-3/5', 'w-4/5', 'w-full'] as const;
    return classes[completedCount] ?? 'w-0';
  });
  const progressMessage = $derived.by(() => {
    if (completedCount === 0) {
      return `0 / ${STEP_COUNT} くりあ！ さあ、ステップ1から はじめよう！`;
    }
    if (completedCount < STEP_COUNT) {
      return `${completedCount} / ${STEP_COUNT} くりあ！ すごいぞ、そのちょうし！`;
    }
    return `${STEP_COUNT} / ${STEP_COUNT} ぜんぶ くりあ！ かんそうぶん マスターだ！`;
  });
</script>

<div class="min-w-0">
  {#if kidsStore.storageWarning || kidsStore.recoveryReason}
    <div
      role="status"
      aria-live="polite"
      data-testid="storage-warning"
      class="mb-4 rounded-2xl border-2 border-[#D97706] bg-[#FEF3C7] px-4 py-3 text-sm font-bold text-[#1F2937]"
    >
      <span aria-hidden="true">⚠️</span>
      {#if kidsStore.recoveryReason === 'unsupported-version'}
        あたらしい バージョンの データが あるため、こわれないように ほごしているよ。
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

  <p class="mt-0 mb-3 text-[15px] text-[#374151]">
    できた ステップに チェックを いれよう！（めやす3日〜5日に わけると ラクだよ）
  </p>

  <div
    class="relative my-3 h-6 overflow-hidden rounded-full bg-[#E2E8F0]"
    role="progressbar"
    aria-label="ぼうけんマップの すすみぐあい"
    aria-valuemin={0}
    aria-valuemax={STEP_COUNT}
    aria-valuenow={completedCount}
  >
    <div
      data-testid="progress-bar"
      class={`h-full rounded-full bg-linear-to-r from-[#34D399] to-[#38BDF8] transition-[width] duration-300 ease-out ${progressWidthClass}`}
    ></div>
  </div>

  <p
    data-testid="progress-text"
    aria-live="polite"
    class="mb-4 text-[15px] font-bold text-[#0369A1]"
  >
    {#if completedCount === STEP_COUNT}
      <span aria-hidden="true">🎉</span>
    {/if}
    {progressMessage}
  </p>

  <div class="flex flex-col gap-3">
    {#each KIDS_STEPS as step (step.id)}
      {@const done = kidsStore.data.steps[step.id]}
      {@const inputId = `kids-step-input-${step.id}`}
      {@const descId = `kids-step-desc-${step.id}`}
      <div
        class={`flex min-w-0 items-start gap-3 rounded-2xl border-2 p-4 transition-colors ${
          done ? 'border-[#059669] bg-[#ECFDF5]' : 'border-[#64748B] bg-[#F8FAFC]'
        }`}
      >
        <label
          for={inputId}
          class="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center"
        >
          <input
            id={inputId}
            type="checkbox"
            checked={done}
            aria-describedby={descId}
            data-testid={`kids-step-${step.id}`}
            onchange={(e) => {
              const nextChecked = e.currentTarget.checked;
              setKidsStep(step.id, nextChecked);
              if (nextChecked) {
                const nextCount = kidsStore.data.steps.filter(Boolean).length;
                triggerStepClear(nextCount, STEP_COUNT);
              }
            }}
            class="h-6 w-6 cursor-pointer accent-[#059669]"
          />
        </label>
        <div class="min-w-0 flex-1">
          <h3 class="m-0 mb-1 text-[17px] font-bold text-[#1F2937]">
            <label for={inputId} class="cursor-pointer">{step.title}</label>
          </h3>
          <p id={descId} class="m-0 text-[15px] leading-relaxed text-[#374151]">{step.body}</p>
          {#if step.rules && step.rules.length > 0}
            <div class="mt-2.5 rounded-xl border-2 border-[#C2410C] bg-[#FFF7ED] px-3.5 py-2.5">
              {#if step.rulesTitle}
                <p class="m-0 mb-1.5 text-[14.5px] font-bold text-[#9A3412]">
                  <span aria-hidden="true">📌</span>
                  {step.rulesTitle}
                </p>
              {/if}
              <ul
                class="m-0 list-none space-y-1 p-0 text-[14px] leading-relaxed font-bold text-[#1F2937]"
              >
                {#each step.rules as rule (rule)}
                  <li>{rule}</li>
                {/each}
              </ul>
            </div>
          {/if}
          {#if step.tip}
            <p
              class="mt-2.5 mb-0 rounded-xl border border-[#D97706] bg-[#FFFBEB] px-3 py-2 text-[13.5px] font-bold text-[#1F2937]"
            >
              <span aria-hidden="true">💡</span>
              {step.tip}
            </p>
          {/if}
        </div>
      </div>
    {/each}
  </div>
</div>
