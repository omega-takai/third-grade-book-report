<script lang="ts">
  import {
    dopaStore,
    getAwardedBonusItems,
    getCollectedUniqueCount,
    getCurrentExplorerRank,
    hydrateDopaPrefs,
    toggleDopaEnabled,
    toggleSoundEnabled,
  } from '../lib/dopa-effects.svelte';
  import { GACHA_CARDS } from '../lib/dopa-gacha';

  $effect(() => {
    hydrateDopaPrefs();
  });

  const rank = $derived(getCurrentExplorerRank());
  const bonusItems = $derived(getAwardedBonusItems());
  const gachaCount = $derived(getCollectedUniqueCount());
  const dark = $derived(dopaStore.dopaEnabled);

  const feverWidthClass = $derived.by(() => {
    if (dopaStore.feverActive || dopaStore.feverGauge >= 90) return 'w-full';
    if (dopaStore.feverGauge >= 70) return 'w-4/5';
    if (dopaStore.feverGauge >= 50) return 'w-3/5';
    if (dopaStore.feverGauge >= 30) return 'w-2/5';
    if (dopaStore.feverGauge >= 10) return 'w-1/5';
    return 'w-0';
  });
</script>

<div
  data-testid="dopa-hud"
  class={`kids-panel no-print mx-auto mb-2.5 px-2.5 py-2 sm:mb-3 sm:px-3 ${
    dark && dopaStore.feverActive ? 'dopa-rainbow-border' : ''
  } ${dark ? '' : 'max-w-[820px]'}`}
>
  <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
    <!-- 左側：統一インセット計器群（等幅数字） -->
    <div class="flex min-w-0 flex-wrap items-center justify-center gap-1.5 sm:justify-start">
      <span
        class={`kids-stat-pill ${
          dark ? 'border-[#E879F9] text-[#FAE8FF]' : 'border-[#D97706] text-[#1F2937]'
        }`}
        title={rank.title}
      >
        <span aria-hidden="true">👑</span> Lv.{rank.level}
        <span class="hidden sm:inline">{rank.title}</span>
      </span>
      <span
        data-testid="dopa-xp"
        class={`kids-stat-pill ${
          dark ? 'border-[#A3E635] text-[#ECFCCB]' : 'border-[#059669] text-[#065F46]'
        }`}
      >
        <span aria-hidden="true">⚡</span>
        {dopaStore.xp}P
      </span>
      <span
        data-testid="dopa-combo"
        class={`kids-stat-pill ${
          dark ? 'border-[#FACC15] text-[#FEF08A]' : 'border-[#C2410C] text-[#9A3412]'
        } ${dopaStore.combo > 0 && dark ? 'dopa-combo-bump' : ''}`}
      >
        <span aria-hidden="true">🔥</span>
        {dopaStore.combo}
        <span class="sr-only">コンボ</span>
      </span>
      <span
        data-testid="dopa-gacha-count"
        class={`kids-stat-pill ${
          dark ? 'border-[#22D3EE] text-[#E0F2FE]' : 'border-[#0284C7] text-[#1E3A8A]'
        }`}
      >
        <span aria-hidden="true">🎰</span>
        {gachaCount}/{GACHA_CARDS.length}
      </span>
    </div>

    <!-- 右側：スリムな2トグル（モバイルは均等2列・44pxタップ保証） -->
    <div class="grid shrink-0 grid-cols-2 gap-1.5 sm:flex sm:items-center">
      <button
        type="button"
        data-testid="dopa-mode-toggle"
        aria-pressed={dopaStore.dopaEnabled}
        onclick={toggleDopaEnabled}
        class={`kids-btn w-full px-2.5 py-1 text-[12px] whitespace-nowrap sm:w-auto ${
          dark ? 'kids-btn-primary' : 'kids-btn-ghost'
        }`}
      >
        {#if dark}
          <span aria-hidden="true">🔥</span> ガチON
        {:else}
          <span aria-hidden="true">🌙</span> ひかえめ
        {/if}
      </button>

      <button
        type="button"
        data-testid="dopa-sound-toggle"
        aria-pressed={dopaStore.soundEnabled}
        onclick={toggleSoundEnabled}
        class={`kids-btn w-full px-2.5 py-1 text-[12px] whitespace-nowrap sm:w-auto ${
          dopaStore.soundEnabled ? 'kids-btn-cyan' : 'kids-btn-ghost'
        }`}
      >
        {#if dopaStore.soundEnabled}
          <span aria-hidden="true">🔊</span> おと
        {:else}
          <span aria-hidden="true">🔇</span> 消音
        {/if}
      </button>
    </div>
  </div>

  {#if dark}
    <div class="mt-2 flex items-center gap-2">
      <span class="shrink-0 text-[11px] font-black tracking-wider text-[#FACC15]">
        {dopaStore.feverActive ? '🔥 FEVER x2!!' : 'FEVER'}
      </span>
      <div class="h-2.5 flex-1 overflow-hidden rounded-full border border-[#28355F] bg-[#090E22]">
        <div
          class={`h-full rounded-full transition-[width] duration-200 ${
            dopaStore.feverActive ? 'dopa-fever-fill-active' : 'dopa-fever-fill'
          } ${feverWidthClass}`}
        ></div>
      </div>
    </div>
  {/if}

  {#if bonusItems.length > 0}
    <div
      data-testid="dopa-bonus-badges"
      class={`mt-2 flex flex-wrap items-center gap-1.5 border-t pt-2 ${
        dark ? 'border-[#28355F]' : 'border-[#CBD5E1]'
      }`}
    >
      <span class={`text-[11.5px] font-black ${dark ? 'text-[#FACC15]' : 'text-[#92400E]'}`}>
        みつけた コツ：
      </span>
      {#each bonusItems as item (item.id)}
        <span
          class={`rounded-lg border px-2 py-0.5 text-[11.5px] font-bold ${
            dark
              ? 'border-[#A3E635] bg-[#0F2920] text-[#ECFCCB]'
              : 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
          }`}
        >
          {item.badge}
        </span>
      {/each}
    </div>
  {/if}
</div>
