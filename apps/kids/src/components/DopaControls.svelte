<script lang="ts">
  import {
    dopaStore,
    getAwardedBonusItems,
    getCurrentExplorerRank,
    hydrateDopaPrefs,
    toggleDopaEnabled,
    toggleSoundEnabled,
  } from '../lib/dopa-effects.svelte';

  $effect(() => {
    hydrateDopaPrefs();
  });

  const rank = $derived(getCurrentExplorerRank());
  const bonusItems = $derived(getAwardedBonusItems());
</script>

<div
  data-testid="dopa-hud"
  class="no-print mx-auto mb-5 max-w-[820px] rounded-2xl border-2 border-[#C2410C] bg-[#FFFBEB] p-3.5 shadow-sm"
>
  <div class="flex flex-wrap items-center justify-between gap-2.5">
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        data-testid="dopa-mode-toggle"
        aria-pressed={dopaStore.dopaEnabled}
        onclick={toggleDopaEnabled}
        class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 px-3.5 py-1.5 text-[13.5px] font-bold transition-colors ${
          dopaStore.dopaEnabled
            ? 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
            : 'border-[#64748B] bg-white text-[#1F2937] hover:bg-[#F1F5F9]'
        }`}
      >
        {#if dopaStore.dopaEnabled}
          <span aria-hidden="true">⚡</span> ドパガキ演出：ON
        {:else}
          <span aria-hidden="true">🌙</span> ひかえめモード
        {/if}
      </button>

      <button
        type="button"
        data-testid="dopa-sound-toggle"
        aria-pressed={dopaStore.soundEnabled}
        onclick={toggleSoundEnabled}
        class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 px-3.5 py-1.5 text-[13.5px] font-bold transition-colors ${
          dopaStore.soundEnabled
            ? 'border-[#0284C7] bg-[#BAE6FD] text-[#1F2937]'
            : 'border-[#64748B] bg-white text-[#1F2937] hover:bg-[#F1F5F9]'
        }`}
      >
        {#if dopaStore.soundEnabled}
          <span aria-hidden="true">🔊</span> こうかおん：ON
        {:else}
          <span aria-hidden="true">🔇</span> ミュート
        {/if}
      </button>
    </div>

    <div class="flex flex-wrap items-center gap-2 text-[13.5px] font-bold text-[#1F2937]">
      <span class="rounded-full border border-[#D97706] bg-white px-3 py-1">
        Lv.{rank.level}
        {rank.title}
      </span>
      <span
        data-testid="dopa-xp"
        class="rounded-full border border-[#059669] bg-[#ECFDF5] px-3 py-1 text-[#065F46]"
      >
        パワー {dopaStore.xp}P
      </span>
      <span
        data-testid="dopa-combo"
        class={`rounded-full border border-[#C2410C] bg-[#FFEDD5] px-3 py-1 text-[#9A3412] ${
          dopaStore.combo > 0 && dopaStore.dopaEnabled ? 'dopa-combo-bump' : ''
        }`}
      >
        {dopaStore.combo} コンボ
      </span>
    </div>
  </div>

  {#if bonusItems.length > 0}
    <div
      data-testid="dopa-bonus-badges"
      class="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#FCD34D] pt-2.5"
    >
      <span class="text-[12.5px] font-bold text-[#92400E]">みつけた コツ：</span>
      {#each bonusItems as item (item.id)}
        <span
          class="rounded-full border border-[#059669] bg-[#ECFDF5] px-2.5 py-0.5 text-[12px] font-bold text-[#065F46]"
        >
          {item.badge}
        </span>
      {/each}
    </div>
  {/if}
</div>
