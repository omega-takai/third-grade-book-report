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
  class={`no-print mx-auto mb-3 rounded-2xl border-2 px-3 py-2 shadow-sm ${
    dark
      ? dopaStore.feverActive
        ? 'dopa-rainbow-border bg-[#121933] text-[#F8FAFC]'
        : 'border-[#22D3EE] bg-[#121933] text-[#F8FAFC]'
      : 'max-w-[820px] border-[#C2410C] bg-[#FFFBEB] text-[#1F2937]'
  }`}
>
  <div class="flex flex-wrap items-center justify-between gap-2">
    <div class="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        data-testid="dopa-mode-toggle"
        aria-pressed={dopaStore.dopaEnabled}
        onclick={toggleDopaEnabled}
        class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 px-3 py-1 text-[13px] font-bold transition-colors ${
          dark
            ? 'border-[#FACC15] bg-[#FACC15] text-[#0B1026]'
            : 'border-[#64748B] bg-white text-[#1F2937] hover:bg-[#F1F5F9]'
        }`}
      >
        {#if dark}
          <span aria-hidden="true">⚡</span> ガチ演出 ON
        {:else}
          <span aria-hidden="true">🌙</span> ひかえめ
        {/if}
      </button>

      <button
        type="button"
        data-testid="dopa-sound-toggle"
        aria-pressed={dopaStore.soundEnabled}
        onclick={toggleSoundEnabled}
        class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 px-3 py-1 text-[13px] font-bold transition-colors ${
          dopaStore.soundEnabled
            ? dark
              ? 'border-[#22D3EE] bg-[#22D3EE] text-[#0B1026]'
              : 'border-[#0284C7] bg-[#BAE6FD] text-[#1F2937]'
            : dark
              ? 'border-[#64748B] bg-[#1E293B] text-[#E2E8F0]'
              : 'border-[#64748B] bg-white text-[#1F2937] hover:bg-[#F1F5F9]'
        }`}
      >
        {#if dopaStore.soundEnabled}
          <span aria-hidden="true">🔊</span> おと ON
        {:else}
          <span aria-hidden="true">🔇</span> ミュート
        {/if}
      </button>
    </div>

    <div class="flex flex-wrap items-center gap-1.5 text-[12.5px] font-bold">
      <span
        class={`rounded-full border px-2.5 py-0.5 ${
          dark
            ? 'border-[#E879F9] bg-[#3B0764] text-[#FAE8FF]'
            : 'border-[#D97706] bg-white text-[#1F2937]'
        }`}
      >
        Lv.{rank.level}
        {rank.title}
      </span>
      <span
        data-testid="dopa-xp"
        class={`rounded-full border px-2.5 py-0.5 ${
          dark
            ? 'border-[#A3E635] bg-[#1A2E05] text-[#ECFCCB]'
            : 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
        }`}
      >
        パワー {dopaStore.xp}P
      </span>
      <span
        data-testid="dopa-combo"
        class={`rounded-full border px-2.5 py-0.5 ${
          dark
            ? 'border-[#FACC15] bg-[#422006] text-[#FEF08A]'
            : 'border-[#C2410C] bg-[#FFEDD5] text-[#9A3412]'
        } ${dopaStore.combo > 0 && dark ? 'dopa-combo-bump' : ''}`}
      >
        {dopaStore.combo} コンボ
      </span>
      <span
        data-testid="dopa-gacha-count"
        class={`rounded-full border px-2.5 py-0.5 ${
          dark
            ? 'border-[#22D3EE] bg-[#0C4A6E] text-[#E0F2FE]'
            : 'border-[#0284C7] bg-[#F0F9FF] text-[#1E3A8A]'
        }`}
      >
        🎰 {gachaCount}/{GACHA_CARDS.length}
      </span>
    </div>
  </div>

  {#if dark}
    <div class="mt-2 flex items-center gap-2">
      <span class="shrink-0 text-[11.5px] font-black text-[#FACC15]">
        {dopaStore.feverActive ? '🔥 FEVER x2!!' : 'FEVER'}
      </span>
      <div class="h-3 flex-1 overflow-hidden rounded-full bg-[#1E293B]">
        <div
          class={`h-full rounded-full transition-[width] duration-200 ${
            dopaStore.feverActive
              ? 'bg-linear-to-r from-[#22D3EE] via-[#E879F9] to-[#FACC15]'
              : 'bg-linear-to-r from-[#F97316] to-[#FACC15]'
          } ${feverWidthClass}`}
        ></div>
      </div>
    </div>
  {/if}

  {#if bonusItems.length > 0}
    <div
      data-testid="dopa-bonus-badges"
      class={`mt-2 flex flex-wrap items-center gap-1.5 border-t pt-2 ${
        dark ? 'border-[#334155]' : 'border-[#FCD34D]'
      }`}
    >
      <span class={`text-[12px] font-bold ${dark ? 'text-[#FACC15]' : 'text-[#92400E]'}`}>
        みつけた コツ：
      </span>
      {#each bonusItems as item (item.id)}
        <span
          class={`rounded-full border px-2.5 py-0.5 text-[12px] font-bold ${
            dark
              ? 'border-[#A3E635] bg-[#1A2E05] text-[#ECFCCB]'
              : 'border-[#059669] bg-[#ECFDF5] text-[#065F46]'
          }`}
        >
          {item.badge}
        </span>
      {/each}
    </div>
  {/if}
</div>
