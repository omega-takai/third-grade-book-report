<script lang="ts">
  import { tick } from 'svelte';
  import type { KidsBlueprintModel } from '../lib/blueprint';

  interface Props {
    model: KidsBlueprintModel;
    copyStatus: string;
    fallbackCopyText: string;
    onCopy: () => void;
    onBindRoot?: (el: HTMLDivElement | undefined) => void;
  }

  let { model, copyStatus, fallbackCopyText, onCopy, onBindRoot }: Props = $props();
  let rootEl: HTMLDivElement | undefined;
  let fallbackTextareaEl: HTMLTextAreaElement | undefined;

  $effect(() => {
    onBindRoot?.(rootEl);
  });

  $effect(() => {
    if (fallbackCopyText) {
      void tick().then(() => {
        fallbackTextareaEl?.focus();
        fallbackTextareaEl?.select();
      });
    }
  });

  function selectAllFallback(): void {
    fallbackTextareaEl?.focus();
    fallbackTextareaEl?.select();
  }
</script>

<div
  bind:this={rootEl}
  data-testid="kids-blueprint"
  class="mt-5 min-w-0 rounded-2xl border-[3px] border-[#10B981] bg-[#F0FDF4] p-4 sm:p-5"
>
  <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
    <h3 class="m-0 text-[18px] font-bold text-[#065F46]">
      <span aria-hidden="true">🎉</span> きみだけの かんそうぶん
      <ruby>設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby
      >（4だんらく・{model.targetLength.toLocaleString()}字）
    </h3>
    <button
      type="button"
      data-testid="kids-copy-blueprint-btn"
      onclick={onCopy}
      class="no-print min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#047857] bg-[#34D399] px-4 py-2 text-[14.5px] font-bold text-[#1F2937] hover:bg-[#6EE7B7]"
    >
      <span aria-hidden="true">📋</span> 設計図を コピーする
    </button>
  </div>

  <p class="mt-0 mb-3 text-[14px] text-[#374151]">
    これを見ながら げんこう<ruby>用紙<rp>(</rp><rt aria-hidden="true">ようし</rt><rp>)</rp></ruby>に
    書いてみよう！（だんらくの さいしょは 1マス あけてね）
  </p>

  {#if copyStatus}
    <p
      role="status"
      aria-live="polite"
      data-testid="kids-copy-status"
      class="no-print mb-3 rounded-xl border border-[#10B981] bg-white px-3.5 py-2 text-[14px] font-bold text-[#065F46]"
    >
      {copyStatus}
    </p>
  {/if}

  {#if fallbackCopyText}
    <div
      data-testid="kids-copy-fallback"
      class="no-print mb-3 rounded-xl border-2 border-[#D97706] bg-[#FFFBEB] p-3"
    >
      <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label for="kidsFallbackCopy" class="text-[13.5px] font-bold text-[#1F2937]">
          下の わくを 長おし（または Ctrl+C / Cmd+C）で コピーしてね：
        </label>
        <button
          type="button"
          onclick={selectAllFallback}
          class="min-h-[44px] min-w-[44px] cursor-pointer rounded-lg border border-[#B45309] bg-white px-3 py-1 text-[13px] font-bold text-[#1F2937] hover:bg-[#FEF3C7]"
        >
          ぜんぶ えらぶ
        </button>
      </div>
      <textarea
        bind:this={fallbackTextareaEl}
        id="kidsFallbackCopy"
        readonly
        rows={6}
        value={fallbackCopyText}
        class="w-full rounded-lg border border-[#64748B] bg-white p-2.5 text-base text-[#1F2937]"
      ></textarea>
    </div>
  {/if}

  <div class="flex flex-col gap-2.5">
    {#each model.sections as section (section.number)}
      <div
        class={`print-keep min-w-0 rounded-xl border-l-[6px] p-3.5 ${section.borderClass} ${section.bgClass}`}
      >
        <strong class={`mb-1 block text-[15px] ${section.headingClass}`}>{section.heading}</strong>
        <p class={`m-0 text-[14.5px] ${section.bodyClass}`}>
          ヒント：{section.hint}{#if section.extra}<br />{section.extra}{/if}
        </p>
        {#if section.number === 2}
          <p
            data-testid="blueprint-feelings"
            class="mt-1.5 mb-0 text-[14px] font-bold text-[#0369A1]"
          >
            <span aria-hidden="true">💡</span>
            {model.feelingHint}
          </p>
        {/if}
      </div>
    {/each}
  </div>

  <p class="no-print mt-3 mb-0 text-[13px] text-[#4B5563]">
    ※ ブラウザの ほぞんは 7日くらいで きえることが あるので、大事な メモは「設計図を コピーする」で
    のこしておくと あんしんだよ。
  </p>
</div>
