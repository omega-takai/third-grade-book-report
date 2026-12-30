<script lang="ts">
  import type { ParagraphNumber } from '@bookreport/shared';
  import type { KidsBlueprintModel } from '../lib/blueprint';

  interface Props {
    model: KidsBlueprintModel;
    copyStatus: string;
    fallbackCopyText: string;
    onCopy: () => void;
    onBindRoot?: (el: HTMLDivElement | undefined) => void;
  }

  const PARAGRAPH_STYLES: Record<
    ParagraphNumber,
    { borderClass: string; bgClass: string; headingClass: string; bodyClass: string }
  > = {
    1: {
      borderClass: 'border-[#64748B]',
      bgClass: 'bg-white',
      headingClass: 'text-[#1F2937]',
      bodyClass: 'text-[#374151]',
    },
    2: {
      borderClass: 'border-[#0EA5E9]',
      bgClass: 'bg-white',
      headingClass: 'text-[#1F2937]',
      bodyClass: 'text-[#374151]',
    },
    3: {
      borderClass: 'border-[#2563EB]',
      bgClass: 'bg-[#EFF6FF]',
      headingClass: 'text-[#1F2937]',
      bodyClass: 'text-[#1F2937]',
    },
    4: {
      borderClass: 'border-[#10B981]',
      bgClass: 'bg-white',
      headingClass: 'text-[#1F2937]',
      bodyClass: 'text-[#374151]',
    },
  };

  let { model, copyStatus, fallbackCopyText, onCopy, onBindRoot }: Props = $props();
  let rootEl = $state<HTMLDivElement>();
  let fallbackTextareaEl = $state<HTMLTextAreaElement>();

  $effect(() => {
    onBindRoot?.(rootEl);
  });

  function selectTextareaAll(el: HTMLTextAreaElement | undefined): void {
    if (!el) {
      return;
    }
    el.focus();
    el.select();
    el.setSelectionRange(0, el.value.length);
  }

  $effect(() => {
    if (fallbackCopyText && fallbackTextareaEl) {
      selectTextareaAll(fallbackTextareaEl);
    }
  });
</script>

<div
  bind:this={rootEl}
  data-testid="kids-blueprint"
  class="blueprint-sheet mt-5 min-w-0 rounded-2xl border-[3px] border-[#10B981] bg-[#F0FDF4] p-4 sm:p-5"
>
  <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
    <h3 class="m-0 text-[18px] font-bold text-[#065F46]">
      <span aria-hidden="true">🎉</span> きみだけの かんそうぶん
      <ruby>設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby
      >（4だんらく・{model.targetLength.toLocaleString()}字）
    </h3>
    <div class="no-print flex flex-wrap gap-2">
      <button
        type="button"
        data-testid="kids-copy-blueprint-btn"
        onclick={onCopy}
        class="min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#047857] bg-[#34D399] px-4 py-2 text-[14.5px] font-bold text-[#1F2937] hover:bg-[#6EE7B7]"
      >
        <span aria-hidden="true">📋</span>
        <ruby>設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby>を コピーする
      </button>
      <button
        type="button"
        data-testid="kids-print-blueprint-btn"
        onclick={() => window.print()}
        class="min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#64748B] bg-white px-4 py-2 text-[14.5px] font-bold text-[#1F2937] hover:bg-[#F1F5F9]"
      >
        <span aria-hidden="true">🖨️</span>
        <ruby>印刷<rp>(</rp><rt aria-hidden="true">いんさつ</rt><rp>)</rp></ruby>する
      </button>
    </div>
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
          onclick={() => selectTextareaAll(fallbackTextareaEl)}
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
      {@const style = PARAGRAPH_STYLES[section.number]}
      <div
        class={`print-keep blueprint-para min-w-0 rounded-xl border-l-[6px] p-3.5 ${style.borderClass} ${style.bgClass} ${
          section.isMain ? 'blueprint-para-main' : ''
        }`}
      >
        <strong class={`mb-1 block text-[15px] ${style.headingClass}`}>{section.heading}</strong>
        <p class={`m-0 text-[14.5px] ${style.bodyClass}`}>
          ヒント：{section.hint}{#if section.extra}<br />{section.extra}{/if}
        </p>

        {#if section.number === 1}
          <div
            data-testid="kids-starters"
            class="mt-2.5 rounded-lg border border-dashed border-[#64748B] bg-[#F8FAFC] p-3 text-[13.5px] text-[#1F2937]"
          >
            <strong class="mb-1 block text-[#1F2937]">
              <span aria-hidden="true">✏️</span> えらべる 書き出しスターター（1つ えらんで 〇〇に じぶんの
              ことばを いれよう！）：
            </strong>
            <ul class="m-0 list-disc space-y-1 pl-5">
              {#each model.starters as starter (starter)}
                <li>{starter}</li>
              {/each}
            </ul>
          </div>
        {/if}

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

  <!-- げんこう用紙 3つのルール（折りたたみ） -->
  <details
    data-testid="kids-manuscript-rules"
    class="mt-3.5 rounded-xl border border-[#64748B] bg-white px-3.5 py-2.5 text-[14px] text-[#1F2937]"
  >
    <summary class="min-h-[44px] cursor-pointer list-item py-2 font-bold text-[#1F2937]">
      げんこう<ruby>用紙<rp>(</rp><rt aria-hidden="true">ようし</rt><rp>)</rp></ruby> 3つの ルール
    </summary>
    <ol class="m-0 mt-1 space-y-1.5 pb-2 pl-5">
      <li>だんらくの はじめは、1マス あけて 書きはじめよう。</li>
      <li>「、」や「。」は 1マス つかうよ。ぎょうの さいしょに こないように しよう。</li>
      <li>たいとると なまえは、1ぎょうめから べつの ぎょうに 書こう。</li>
    </ol>
  </details>

  <!-- 印刷専用の手書きメモ欄 -->
  <div class="hidden border-t-2 border-dashed border-[#111827] pt-3 mt-4 print:block">
    <p class="m-0 mb-2 text-[10pt] font-bold text-[#111827]">
      じぶんの ことば メモらん（おうちで かき足して OK！）
    </p>
    <div class="h-24 rounded-lg border border-[#111827]"></div>
  </div>

  <p class="no-print mt-3 mb-0 text-[13px] text-[#4B5563]">
    ※ ブラウザの ほぞんは 7日くらいで きえることが あるので、<ruby
      >大事<rp>(</rp><rt aria-hidden="true">だいじ</rt><rp>)</rp></ruby
    >な メモは「<ruby>設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby>を
    コピーする」か「<ruby>印刷<rp>(</rp><rt aria-hidden="true">いんさつ</rt><rp>)</rp></ruby
    >する」で のこしておくと あんしんだよ。
  </p>
</div>
