<script lang="ts">
  import type { ParagraphNumber } from '@bookreport/shared';
  import { dopaStore } from '../lib/dopa-effects.svelte';
  import type { KidsBlueprintModel } from '../lib/blueprint';

  interface Props {
    model: KidsBlueprintModel;
    copyStatus: string;
    fallbackCopyText: string;
    onCopy: () => void;
    onBindRoot?: (el: HTMLDivElement | undefined) => void;
  }

  const PARAGRAPH_BORDERS: Record<ParagraphNumber, string> = {
    1: 'border-l-[#94A3B8] border-[var(--border-subtle)]',
    2: 'border-l-[#22D3EE] border-[var(--border-subtle)]',
    3: 'border-l-[#FACC15] border-[#FACC15]',
    4: 'border-l-[#A3E635] border-[var(--border-subtle)]',
  };

  const PARAGRAPH_BORDERS_CALM: Record<ParagraphNumber, string> = {
    1: 'border-l-[#64748B] border-[#CBD5E1]',
    2: 'border-l-[#0EA5E9] border-[#CBD5E1]',
    3: 'border-l-[#2563EB] border-[#2563EB]',
    4: 'border-l-[#10B981] border-[#CBD5E1]',
  };

  let { model, copyStatus, fallbackCopyText, onCopy, onBindRoot }: Props = $props();
  let rootEl = $state<HTMLDivElement>();
  let fallbackTextareaEl = $state<HTMLTextAreaElement>();

  const dark = $derived(dopaStore.dopaEnabled);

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
  class="blueprint-sheet mt-4 min-w-0 p-4 sm:p-5"
>
  <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
    <h3
      class={`m-0 text-[17.5px] leading-snug font-black [text-wrap:balance] ${
        dark ? 'text-[#A3E635]' : 'text-[#065F46]'
      }`}
    >
      <span aria-hidden="true">🎉</span> きみだけの かんそうぶん
      <ruby>設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby
      >（4だんらく・{model.targetLength.toLocaleString()}字）
    </h3>
    <div class="no-print flex flex-wrap gap-2">
      <button
        type="button"
        data-testid="kids-copy-blueprint-btn"
        onclick={onCopy}
        class="kids-btn kids-btn-lime px-4 py-2 text-[14px]"
      >
        <span aria-hidden="true">📋</span>
        <ruby>設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby>を コピーする
      </button>
      <button
        type="button"
        data-testid="kids-print-blueprint-btn"
        onclick={() => window.print()}
        class="kids-btn kids-btn-ghost px-4 py-2 text-[14px]"
      >
        <span aria-hidden="true">🖨️</span>
        <ruby>印刷<rp>(</rp><rt aria-hidden="true">いんさつ</rt><rp>)</rp></ruby>する
      </button>
    </div>
  </div>

  <p class="mt-0 mb-3 text-[14px] font-bold text-[var(--ink-secondary)]">
    これを見ながら げんこう<ruby>用紙<rp>(</rp><rt aria-hidden="true">ようし</rt><rp>)</rp></ruby>に
    書いてみよう！（だんらくの さいしょは 1マス あけてね）
  </p>

  {#if copyStatus}
    <p
      role="status"
      aria-live="polite"
      data-testid="kids-copy-status"
      class="kids-subpanel-lime no-print mb-3 px-3.5 py-2 text-[14px] font-bold"
    >
      {copyStatus}
    </p>
  {/if}

  {#if fallbackCopyText}
    <div data-testid="kids-copy-fallback" class="kids-subpanel-amber no-print mb-3 p-3">
      <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label for="kidsFallbackCopy" class="text-[13.5px] font-bold text-[var(--ink-primary)]">
          下の わくを 長おし（または Ctrl+C / Cmd+C）で コピーしてね：
        </label>
        <button
          type="button"
          onclick={() => selectTextareaAll(fallbackTextareaEl)}
          class="kids-btn kids-btn-ghost px-3 py-1 text-[13px]"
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
        class="kids-input w-full p-2.5 text-base"
      ></textarea>
    </div>
  {/if}

  <div class="flex flex-col gap-2.5">
    {#each model.sections as section (section.number)}
      {@const borderClass = dark
        ? PARAGRAPH_BORDERS[section.number]
        : PARAGRAPH_BORDERS_CALM[section.number]}
      <div
        class={`print-keep blueprint-para min-w-0 rounded-xl border-2 border-l-[6px] p-3.5 ${borderClass} ${
          section.isMain ? 'blueprint-para-main' : ''
        }`}
      >
        <strong class="mb-1 block text-[15px] font-black text-[var(--ink-primary)]">
          {section.heading}
        </strong>
        <p class="m-0 text-[14.5px] text-[var(--ink-secondary)]">
          ヒント：{section.hint}{#if section.extra}<br />{section.extra}{/if}
        </p>

        {#if section.number === 1}
          <div
            data-testid="kids-starters"
            class="kids-subpanel mt-2.5 border-dashed p-3 text-[13.5px]"
          >
            <strong class="mb-1 block font-black text-[var(--ink-primary)]">
              <span aria-hidden="true">✏️</span> えらべる 書き出しスターター（1つ えらんで 〇〇に じぶんの
              ことばを いれよう！）：
            </strong>
            <ul class="m-0 list-disc space-y-1 pl-5 text-[var(--ink-secondary)]">
              {#each model.starters as starter (starter)}
                <li>{starter}</li>
              {/each}
            </ul>
          </div>
        {/if}

        {#if section.number === 2}
          <p
            data-testid="blueprint-feelings"
            class={`mt-1.5 mb-0 text-[14px] font-black ${
              dark ? 'text-[#22D3EE]' : 'text-[#0369A1]'
            }`}
          >
            <span aria-hidden="true">💡</span>
            {model.feelingHint}
          </p>
        {/if}
      </div>
    {/each}
  </div>

  <!-- げんこう用紙 3つのルール（折りたたみ） -->
  <details data-testid="kids-manuscript-rules" class="kids-details mt-3.5 px-3.5 py-2 text-[14px]">
    <summary class="min-h-[44px] cursor-pointer list-item py-2 font-black">
      げんこう<ruby>用紙<rp>(</rp><rt aria-hidden="true">ようし</rt><rp>)</rp></ruby> 3つの ルール
    </summary>
    <ol class="m-0 mt-1 space-y-1.5 pb-2 pl-5 text-[var(--ink-primary)]">
      <li>だんらくの はじめは、1マス あけて 書きはじめよう。</li>
      <li>「、」や「。」は 1マス つかうよ。ぎょうの さいしょに こないように しよう。</li>
      <li>たいとると なまえは、1ぎょうめから べつの ぎょうに 書こう。</li>
    </ol>
  </details>

  <!-- 印刷専用の手書きメモ欄 -->
  <div class="mt-4 hidden border-t-2 border-dashed border-[#111827] pt-3 print:block">
    <p class="m-0 mb-2 text-[10pt] font-bold text-[#111827]">
      じぶんの ことば メモらん（おうちで かき足して OK！）
    </p>
    <div class="h-24 rounded-lg border border-[#111827]"></div>
  </div>

  <p class="no-print mt-3 mb-0 text-[12.5px] font-bold text-[var(--ink-muted)]">
    ※ ブラウザの ほぞんは 7日くらいで きえることが あるので、<ruby
      >大事<rp>(</rp><rt aria-hidden="true">だいじ</rt><rp>)</rp></ruby
    >な メモは「<ruby>設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby>を
    コピーする」か「<ruby>印刷<rp>(</rp><rt aria-hidden="true">いんさつ</rt><rp>)</rp></ruby
    >する」で のこしておくと あんしんだよ。
  </p>
</div>
