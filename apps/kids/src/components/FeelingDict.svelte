<script lang="ts">
  import { FEELING_CATEGORIES } from '../data/feelings';
  import { triggerFeelingPick } from '../lib/dopa-effects.svelte';
  import {
    hydrateKidsState,
    kidsStore,
    removePickedWord,
    togglePickedWord,
  } from '../lib/kids-state.svelte';

  let activeTabIndex = $state(0);
  let announcement = $state('');
  let tabButtons: Array<HTMLButtonElement | null> = [];

  $effect(() => {
    hydrateKidsState();
  });

  const activeCategory = $derived(FEELING_CATEGORIES[activeTabIndex] ?? FEELING_CATEGORIES[0]);

  function handleToggleWord(word: string): void {
    const alreadyPicked = kidsStore.data.pickedWords.includes(word);
    togglePickedWord(word);
    if (!alreadyPicked) {
      triggerFeelingPick(word);
    }
    announcement = alreadyPicked ? `${word} を けしました` : `${word} を えらびました`;
  }

  function handleRemoveWord(word: string): void {
    removePickedWord(word);
    announcement = `${word} を けしました`;
  }

  function handleTabKeydown(event: KeyboardEvent, index: number): void {
    const count = FEELING_CATEGORIES.length;
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % count;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + count) % count;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = count - 1;
    }
    if (nextIndex !== null) {
      event.preventDefault();
      activeTabIndex = nextIndex;
      tabButtons[nextIndex]?.focus();
    }
  }
</script>

<div class="min-w-0">
  {#if kidsStore.storageWarning || kidsStore.recoveryReason}
    <div
      role="status"
      aria-live="polite"
      data-testid="feeling-storage-warning"
      class="mb-4 rounded-2xl border-2 border-[#D97706] bg-[#FEF3C7] px-4 py-3 text-sm font-bold text-[#1F2937]"
    >
      <span aria-hidden="true">⚠️</span>
      {#if kidsStore.recoveryReason === 'unsupported-version'}
        あたらしい バージョンの データが あるため、こわれないように ほごしているよ。
      {:else if kidsStore.recoveryReason === 'corrupted'}
        ほぞんデータが うまく よめなかったので、さいしょの じょうたいから スタートしたよ。
      {:else}
        このブラウザでは <ruby>自動<rp>(</rp><rt aria-hidden="true">じどう</rt><rp>)</rp></ruby
        >ほぞんが できない じょうたいだよ。えらんだ ことばは メモして のこしてね！
      {/if}
    </div>
  {/if}

  <p class="mt-0 mb-3 text-[15px] text-[#374151]">
    「おもしろい」「かなしい」の ほかにも、きもちの ことばは たくさん あるよ。ぴったりな ことばを
    タップしてみよう！（もう1回 タップすると けせるよ）
  </p>

  <div role="tablist" aria-label="きもちことばの カテゴリ" class="mb-4 flex flex-wrap gap-2">
    {#each FEELING_CATEGORIES as cat, index (cat.id)}
      {@const isSelected = index === activeTabIndex}
      <button
        bind:this={tabButtons[index]}
        type="button"
        role="tab"
        id={`feeling-tab-${cat.id}`}
        aria-selected={isSelected}
        aria-controls={`feeling-panel-${cat.id}`}
        tabindex={isSelected ? 0 : -1}
        onclick={() => {
          activeTabIndex = index;
        }}
        onkeydown={(e) => handleTabKeydown(e, index)}
        class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 px-4 py-2 text-[14.5px] font-bold transition-colors ${
          isSelected
            ? 'border-[#0284C7] bg-[#38BDF8] text-[#1F2937]'
            : 'border-[#64748B] bg-white text-[#1F2937] hover:bg-[#F0F9FF]'
        }`}
      >
        {cat.label}
      </button>
    {/each}
  </div>

  <div
    role="tabpanel"
    id={`feeling-panel-${activeCategory.id}`}
    aria-labelledby={`feeling-tab-${activeCategory.id}`}
    class="mb-4 flex min-h-[140px] flex-wrap content-start gap-2.5"
  >
    {#each activeCategory.words as item (item.word)}
      {@const picked = kidsStore.data.pickedWords.includes(item.word)}
      <button
        type="button"
        aria-pressed={picked}
        data-testid={`word-chip-${item.word}`}
        onclick={() => handleToggleWord(item.word)}
        class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-2xl border-2 px-3.5 py-2 text-left transition-transform hover:scale-[1.02] ${
          picked
            ? 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
            : 'border-[#0284C7] bg-[#F0F9FF] text-[#1F2937] hover:bg-[#E0F2FE]'
        }`}
      >
        <span class="block text-[15.5px] font-bold">
          {picked ? `✓ ${item.word}` : item.word}
        </span>
        <span class="block text-[12.5px] font-normal text-[#374151]">{item.desc}</span>
      </button>
    {/each}
  </div>

  <div class="rounded-2xl border-2 border-[#FB923C] bg-[#FFF7ED] p-3.5 text-[15px]">
    <strong class="block text-[#1F2937]">
      <span aria-hidden="true">⭐</span> えらんだ きもち（タップすると けせるよ）：
    </strong>
    <div data-testid="picked-list" class="mt-2 flex flex-wrap gap-2">
      {#if kidsStore.data.pickedWords.length === 0}
        <span class="text-[14px] text-[#4B5563]">
          まだ えらばれて いないよ。上の ことばを タップしてみてね！
        </span>
      {:else}
        {#each kidsStore.data.pickedWords as word (word)}
          <button
            type="button"
            onclick={() => handleRemoveWord(word)}
            aria-label={`${word} を けす`}
            class="min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#C2410C] bg-[#FF8A3D] px-3.5 py-1.5 text-[14.5px] font-bold text-[#1F2937] hover:bg-[#FFA94D]"
          >
            {word} ×
          </button>
        {/each}
      {/if}
    </div>
  </div>

  <p class="sr-only" aria-live="polite">{announcement}</p>
</div>
