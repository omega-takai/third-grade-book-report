<script lang="ts">
  import { QA_FILTER_OPTIONS, QA_ITEMS, type QaCategory } from '../data/qa-items';

  let activeCat = $state<QaCategory>('all');

  const filteredItems = $derived(
    activeCat === 'all' ? QA_ITEMS : QA_ITEMS.filter((item) => item.cat === activeCat)
  );

  /** 選択中の場面ボタンを再クリックしたとき、または「すべて」で全件へ戻す */
  function selectCategory(cat: QaCategory): void {
    if (cat === 'all') {
      activeCat = 'all';
      return;
    }
    activeCat = activeCat === cat ? 'all' : cat;
  }
</script>

<div class="min-w-0">
  <p class="mt-0 mb-3 text-[15px] text-[#374151]">
    「面白かった？」「なんで？」などの閉じた質問や詰問は子どもが思考停止しやすい原因になります。記憶の映像や選択肢を引き出す「開いた質問」へ言い換えましょう。
  </p>

  <div
    data-testid="qa-filter-bar"
    role="group"
    aria-label="場面別フィルター"
    class="no-print mb-4 flex flex-wrap gap-2"
  >
    {#each QA_FILTER_OPTIONS as option (option.id)}
      {@const isActive = activeCat === option.id}
      <button
        type="button"
        data-testid={`qa-filter-${option.id}`}
        aria-pressed={isActive}
        onclick={() => selectCategory(option.id)}
        class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-full border px-4 py-2 text-[14px] font-bold transition-colors ${
          isActive
            ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
            : 'border-[#CBD5E1] bg-white text-[#1F2937] hover:bg-[#EFF6FF]'
        }`}
      >
        {option.label}
      </button>
    {/each}
  </div>

  <p aria-live="polite" class="mb-2.5 text-[13.5px] font-bold text-[#4B5563]">
    表示中：{filteredItems.length}件（選択中のボタンをもう一度押すと全件に戻ります）
  </p>

  <div data-testid="qa-list" class="flex min-h-[380px] flex-col gap-2.5">
    {#each filteredItems as item (item.id)}
      <article
        data-testid={`qa-card-${item.id}`}
        class="print-keep min-w-0 rounded-xl border border-[#E5E7EB] bg-white p-3.5"
      >
        <span
          class="mb-2 inline-block rounded-md bg-[#E2E8F0] px-2.5 py-0.5 text-[12.5px] font-bold text-[#1E3A5F]"
        >
          {item.scene}
        </span>
        <div class="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          <div
            class="min-w-0 rounded-lg border-l-4 border-[#BE123C] bg-[#FFF1F2] px-3 py-2.5 text-[14px]"
          >
            <strong class="mb-0.5 block text-[12.5px] text-[#BE123C]"
              >✕ つい言いがちなNG声かけ</strong
            >
            <span class="text-[#1F2937]">{item.ng}</span>
          </div>
          <div
            class="min-w-0 rounded-lg border-l-4 border-[#0F766E] bg-[#F0FDFA] px-3 py-2.5 text-[14px]"
          >
            <strong class="mb-0.5 block text-[12.5px] text-[#0F766E]">
              ◎ 言葉を引き出すOK声かけ（開いた質問）
            </strong>
            <span class="text-[#1F2937]">{item.ok}</span>
          </div>
        </div>
      </article>
    {/each}
  </div>
</div>
