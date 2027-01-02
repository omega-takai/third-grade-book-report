<script lang="ts">
  import {
    DEFAULT_PARENTS_TARGET_LENGTH,
    getParagraphAllocations,
    type TargetLength,
  } from '@bookreport/shared';
  import { PARAGRAPH_GUIDE_COPY } from '../data/paragraphs-parents';
  import { getKidsSiteUrl } from '../lib/kids-links';

  let mode = $state<TargetLength>(DEFAULT_PARENTS_TARGET_LENGTH);
  let btn1200: HTMLButtonElement | undefined;
  let btn800: HTMLButtonElement | undefined;

  const items = $derived.by(() => {
    const allocations = getParagraphAllocations(mode);
    const copies = PARAGRAPH_GUIDE_COPY[mode];
    return allocations.map((alloc, idx) => ({
      ...alloc,
      title: copies[idx]?.title ?? '',
      kidsSource: copies[idx]?.kidsSource ?? '',
      desc: copies[idx]?.desc ?? '',
    }));
  });

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Home') {
      event.preventDefault();
      mode = 1200;
      btn1200?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      mode = 800;
      btn800?.focus();
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      if (mode === 1200) {
        mode = 800;
        btn800?.focus();
      } else {
        mode = 1200;
        btn1200?.focus();
      }
    }
  }

  function cardStyle(number: 1 | 2 | 3 | 4): string {
    if (number === 2) {
      return 'border-[#CBD5E1] border-t-4 border-t-[#0EA5E9] bg-[#FAFBFD]';
    }
    if (number === 3) {
      return 'border-2 border-[#2563EB] border-t-4 border-t-[#2563EB] bg-[#EFF6FF]';
    }
    if (number === 4) {
      return 'border-[#CBD5E1] border-t-4 border-t-[#10B981] bg-[#FAFBFD]';
    }
    return 'border-[#CBD5E1] border-t-4 border-t-[#94A3B8] bg-[#FAFBFD]';
  }
</script>

<div class="min-w-0">
  <p class="mt-0 mb-3 text-[14px] text-[#4B5563]">
    4段落構成は書き出しを助ける「取り外し可能な仮の足場」です。慣れてきたら順序を入れ替えたり、自分の言葉で自由に構成したりして構いません。
  </p>

  <div
    role="tablist"
    aria-label="原稿用紙の字数モード"
    class="no-print mb-4 inline-flex flex-wrap gap-1 rounded-xl bg-[#E2E8F0] p-1"
  >
    <button
      bind:this={btn1200}
      type="button"
      role="tab"
      id="parents-tab-1200"
      aria-controls="parents-panel-1200"
      data-testid="parents-mode-1200"
      aria-selected={mode === 1200}
      tabindex={mode === 1200 ? 0 : -1}
      onclick={() => {
        mode = 1200;
      }}
      onkeydown={handleKeydown}
      class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-lg px-4 py-2 text-[14px] font-bold transition-colors ${
        mode === 1200
          ? 'border border-[#1E3A5F] bg-white text-[#1E3A5F] shadow-sm'
          : 'border border-transparent bg-transparent text-[#374151] hover:bg-white/60'
      }`}
    >
      1,200字（原稿用紙3枚）
    </button>
    <button
      bind:this={btn800}
      type="button"
      role="tab"
      id="parents-tab-800"
      aria-controls="parents-panel-800"
      data-testid="parents-mode-800"
      aria-selected={mode === 800}
      tabindex={mode === 800 ? 0 : -1}
      onclick={() => {
        mode = 800;
      }}
      onkeydown={handleKeydown}
      class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-lg px-4 py-2 text-[14px] font-bold transition-colors ${
        mode === 800
          ? 'border border-[#1E3A5F] bg-white text-[#1E3A5F] shadow-sm'
          : 'border border-transparent bg-transparent text-[#374151] hover:bg-white/60'
      }`}
    >
      800字（原稿用紙2枚）
    </button>
  </div>

  <div
    role="tabpanel"
    id={mode === 1200 ? 'parents-panel-1200' : 'parents-panel-800'}
    aria-labelledby={mode === 1200 ? 'parents-tab-1200' : 'parents-tab-800'}
    tabindex="0"
  >
    <div
      data-testid="parents-para-grid"
      class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
    >
      {#each items as item (item.number)}
        <div class={`print-keep min-w-0 rounded-xl border p-3.5 ${cardStyle(item.number)}`}>
          <div
            class="mb-1.5 flex items-center justify-between gap-2 text-[12.5px] font-bold text-[#1E3A5F]"
          >
            <span>{item.isMain ? `第${item.number}段落 ★主役` : `第${item.number}段落`}</span>
            <span>{item.chars}字（{item.ratioLabel}）</span>
          </div>
          <h3 class="m-0 mb-1.5 text-[14.5px] font-bold text-[#1F2937]">{item.title}</h3>
          <span
            class="mb-1.5 inline-block rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-2 py-0.5 text-[11px] font-bold text-[#9A3412]"
          >
            {item.kidsSource}
          </span>
          <p class="m-0 text-[13.5px] leading-relaxed text-[#4B5563]">{item.desc}</p>
        </div>
      {/each}
    </div>
  </div>

  <div
    class="print-keep mt-4 rounded-lg border-l-4 border-[#F59E0B] bg-[#FFFBEB] px-4 py-3 text-[14px] text-[#1F2937]"
  >
    <span aria-hidden="true">💡</span>
    <strong>バランス確認のコツ：</strong
    >清書前の音読時に「本の話」と「自分の話（経験・気持ち）」のどちらが長いか一緒に数えてみてください。自分の気持ちや意見が半分以上を占めていれば、あらすじ沼を脱出できています。
  </div>

  <div class="no-print mt-3">
    <a
      href={getKidsSiteUrl('memo')}
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex min-h-[44px] items-center rounded-lg border border-[#C2410C] bg-[#FFF7ED] px-3.5 py-1.5 text-[13.5px] font-bold text-[#9A3412] no-underline transition-colors hover:bg-[#FFEDD5]"
    >
      子ども版「3つの はこメモ＆設計図メーカー」を開く（別タブ） ↗
    </a>
  </div>
</div>
