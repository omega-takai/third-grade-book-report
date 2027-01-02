<script lang="ts">
  import { copyTextToClipboard, countGraphemes, PARENTS_INPUT_LIMITS } from '@bookreport/shared';
  import { formatParentInterviewText } from '../lib/interview-text';
  import { getKidsSiteUrl } from '../lib/kids-links';
  import {
    clearInterviewFields,
    flushParentsState,
    hydrateParentsState,
    parentsStore,
    updateInterviewField,
  } from '../lib/parents-state.svelte';
  import ClearConfirmDialog from './ClearConfirmDialog.svelte';

  let copyMessage = $state('');
  let fallbackText = $state('');
  let showClearModal = $state(false);
  let fallbackTextareaEl = $state<HTMLTextAreaElement>();

  $effect(() => {
    hydrateParentsState();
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
    if (fallbackText && fallbackTextareaEl) {
      selectTextareaAll(fallbackTextareaEl);
    }
  });

  function remainingCharsHint(value: string, maxLength: number): string {
    const used = countGraphemes(value);
    if (used < Math.ceil(maxLength * 0.8)) {
      return '';
    }
    return `残り ${Math.max(0, maxLength - used)} 文字`;
  }

  function clearCopyFeedback(): void {
    if (copyMessage || fallbackText) {
      copyMessage = '';
      fallbackText = '';
    }
  }

  function handleFieldInput(field: 'iv1' | 'iv2' | 'iv3' | 'iv4', value: string): void {
    updateInterviewField(field, value);
    clearCopyFeedback();
  }

  function hasAnyInput(): boolean {
    const d = parentsStore.data;
    return Boolean(d.iv1.trim() || d.iv2.trim() || d.iv3.trim() || d.iv4.trim());
  }

  async function handleCopy(): Promise<void> {
    flushParentsState();
    if (!hasAnyInput()) {
      copyMessage = 'まずメモを入力してください。';
      fallbackText = '';
      return;
    }
    const text = formatParentInterviewText(parentsStore.data);
    const result = await copyTextToClipboard(text);
    if (result.ok) {
      copyMessage = 'コピーしました！そのままメモ帳や別端末へ貼り付けられます。';
      fallbackText = '';
    } else if (result.reason === 'empty') {
      copyMessage = 'まずメモを入力してください。';
      fallbackText = '';
    } else {
      copyMessage = '自動コピーに失敗しました。下のテキストエリアから手動でコピーしてください。';
      fallbackText = text;
    }
  }

  function confirmClear(): void {
    clearInterviewFields();
    clearCopyFeedback();
  }
</script>

<div class="min-w-0">
  {#if parentsStore.storageWarning || parentsStore.recoveryReason}
    <div
      role="status"
      aria-live="polite"
      data-testid="interview-storage-warning"
      class="no-print mb-4 rounded-xl border-2 border-[#D97706] bg-[#FFFBEB] px-4 py-3 text-[14px] font-bold text-[#1F2937]"
    >
      <span aria-hidden="true">⚠️</span>
      {#if parentsStore.recoveryReason === 'unsupported-version'}
        新しいバージョンの保存データがあるため、上書き保護モードで表示しています。メモはコピーして保管してください。
      {:else if parentsStore.recoveryReason === 'corrupted'}
        保存データに異常があったため初期状態から再開しました（元データはバックアップ退避を試みました）。
      {:else}
        このブラウザでは自動保存が利用できない状態です。インタビューメモはコピーして保管してください。
      {/if}
    </div>
  {/if}

  <p class="mt-0 mb-2 text-[15px] text-[#374151]">
    スマホやPCを開いたまま子どもに質問し、<strong>要約せず子どもの話し言葉そのまま</strong
    >をメモできます。詰まったら、まず保護者が「わたしはここが好きだったな」と先に感想を話して見せてください。
  </p>
  <p class="mt-0 mb-3.5 text-[13.5px] font-bold text-[#0F766E]">
    ※ 1問だけで中断して翌日再開してもOKです。完璧に全部埋めなくても大丈夫です。
  </p>

  <div class="grid gap-3">
    <div class="min-w-0">
      <div class="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <label for="iv1" class="text-[14.5px] font-bold text-[#1E3A5F]">
          Q1. 「いちばん心に残ったのはどのページ？」「ドキドキしたのはどこ？」
        </label>
        <div class="flex flex-wrap items-center gap-2">
          <span
            class="rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-2.5 py-0.5 text-[11.5px] font-bold text-[#9A3412]"
          >
            子ども版対応：王さまふせん → はこ①（本の どこで）
          </span>
          {#if remainingCharsHint(parentsStore.data.iv1, PARENTS_INPUT_LIMITS.iv1)}
            <span class="shrink-0 text-[12px] font-bold text-[#4B5563]">
              {remainingCharsHint(parentsStore.data.iv1, PARENTS_INPUT_LIMITS.iv1)}
            </span>
          {/if}
        </div>
      </div>
      <textarea
        id="iv1"
        rows={2}
        maxlength={PARENTS_INPUT_LIMITS.iv1}
        value={parentsStore.data.iv1}
        oninput={(e) => handleFieldInput('iv1', e.currentTarget.value)}
        placeholder="子どもの言葉をそのままメモ（例：転校した日にひとりで給食を食べてるところ）"
        class="w-full rounded-xl border border-[#64748B] bg-white px-3 py-2.5 text-base leading-relaxed text-[#1F2937]"
      ></textarea>
    </div>

    <div class="min-w-0">
      <div class="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <label for="iv2" class="text-[14.5px] font-bold text-[#1E3A5F]">
          Q2. 「そのときどんな気持ちだった？（うれしい？くやしい？びっくり？それとも…）」
        </label>
        <div class="flex flex-wrap items-center gap-2">
          <span
            class="rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-2.5 py-0.5 text-[11.5px] font-bold text-[#9A3412]"
          >
            子ども版対応：きもちことば ずかん
          </span>
          <a
            href={getKidsSiteUrl('feelings')}
            target="_blank"
            rel="noopener noreferrer"
            class="no-print text-[12px] font-bold text-[#2563EB] underline hover:text-[#1D4ED8]"
          >
            ずかんを開く（別タブ） ↗
          </a>
          {#if remainingCharsHint(parentsStore.data.iv2, PARENTS_INPUT_LIMITS.iv2)}
            <span class="shrink-0 text-[12px] font-bold text-[#4B5563]">
              {remainingCharsHint(parentsStore.data.iv2, PARENTS_INPUT_LIMITS.iv2)}
            </span>
          {/if}
        </div>
      </div>
      <textarea
        id="iv2"
        rows={2}
        maxlength={PARENTS_INPUT_LIMITS.iv2}
        value={parentsStore.data.iv2}
        oninput={(e) => handleFieldInput('iv2', e.currentTarget.value)}
        placeholder="子どもの言葉をそのままメモ（例：なんか胸がぎゅーってなって、かわいそうだけど自分もわかる感じ）"
        class="w-full rounded-xl border border-[#64748B] bg-white px-3 py-2.5 text-base leading-relaxed text-[#1F2937]"
      ></textarea>
    </div>

    <div class="min-w-0">
      <div class="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <label for="iv3" class="text-[14.5px] font-bold text-[#1E3A5F]">
          Q3. 「もし自分が主人公だったらどうしてた？ 同じようなこと前になかった？」★最重要
        </label>
        <div class="flex flex-wrap items-center gap-2">
          <span
            class="rounded-full border border-[#2563EB] bg-[#EFF6FF] px-2.5 py-0.5 text-[11.5px] font-bold text-[#1D4ED8]"
          >
            子ども版対応：はこ② ★いちばん大事
          </span>
          {#if remainingCharsHint(parentsStore.data.iv3, PARENTS_INPUT_LIMITS.iv3)}
            <span class="shrink-0 text-[12px] font-bold text-[#4B5563]">
              {remainingCharsHint(parentsStore.data.iv3, PARENTS_INPUT_LIMITS.iv3)}
            </span>
          {/if}
        </div>
      </div>
      <textarea
        id="iv3"
        rows={3}
        maxlength={PARENTS_INPUT_LIMITS.iv3}
        value={parentsStore.data.iv3}
        oninput={(e) => handleFieldInput('iv3', e.currentTarget.value)}
        placeholder="子どもの言葉をそのままメモ（例：2年生の4月に仲いい子と別クラスになって、だれにも話しかけられなかった）"
        class="w-full rounded-xl border border-[#64748B] bg-white px-3 py-2.5 text-base leading-relaxed text-[#1F2937]"
      ></textarea>
    </div>

    <div class="min-w-0">
      <div class="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <label for="iv4" class="text-[14.5px] font-bold text-[#1E3A5F]">
          Q4.
          「読み終わって思ったことは？（やってみたいこと・主人公へのひとこと・調べたいこと・変わった気持ち）」
        </label>
        <div class="flex flex-wrap items-center gap-2">
          <span
            class="rounded-full border border-[#FDBA74] bg-[#FFF7ED] px-2.5 py-0.5 text-[11.5px] font-bold text-[#9A3412]"
          >
            子ども版対応：はこ③（だから 思ったこと）
          </span>
          {#if remainingCharsHint(parentsStore.data.iv4, PARENTS_INPUT_LIMITS.iv4)}
            <span class="shrink-0 text-[12px] font-bold text-[#4B5563]">
              {remainingCharsHint(parentsStore.data.iv4, PARENTS_INPUT_LIMITS.iv4)}
            </span>
          {/if}
        </div>
      </div>
      <textarea
        id="iv4"
        rows={2}
        maxlength={PARENTS_INPUT_LIMITS.iv4}
        value={parentsStore.data.iv4}
        oninput={(e) => handleFieldInput('iv4', e.currentTarget.value)}
        placeholder="子どもの言葉をそのままメモ（例：主人公に「すごいね」と言いたい／本物のペンギンを図鑑で調べたい／明日は自分からあいさつしてみたい）"
        class="w-full rounded-xl border border-[#64748B] bg-white px-3 py-2.5 text-base leading-relaxed text-[#1F2937]"
      ></textarea>
    </div>
  </div>

  <div class="no-print mt-3.5 flex flex-wrap items-center gap-2.5">
    <button
      type="button"
      data-testid="parents-copy-btn"
      onclick={handleCopy}
      class="min-h-[44px] min-w-[44px] cursor-pointer rounded-xl bg-[#2563EB] px-5 py-2.5 text-[14.5px] font-bold text-white hover:bg-[#1D4ED8]"
    >
      <span aria-hidden="true">📋</span> メモをまとめてコピー
    </button>
    <button
      type="button"
      data-testid="parents-clear-btn"
      onclick={() => {
        showClearModal = true;
      }}
      class="min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border border-[#64748B] bg-[#E2E8F0] px-5 py-2.5 text-[14.5px] font-bold text-[#1F2937] hover:bg-[#CBD5E1]"
    >
      メモをクリア
    </button>
  </div>

  {#if copyMessage}
    <p
      role="status"
      aria-live="polite"
      data-testid="parents-copy-status"
      class="no-print mt-3 mb-0 text-[14px] font-bold text-[#0F766E]"
    >
      {copyMessage}
    </p>
  {/if}

  {#if fallbackText}
    <div
      data-testid="parents-copy-fallback"
      class="no-print mt-3 rounded-xl border-2 border-[#D97706] bg-[#FFFBEB] p-3"
    >
      <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label for="parentsFallbackCopy" class="text-[13.5px] font-bold text-[#1F2937]">
          以下を全選択・コピー（長押し／Ctrl+C／Cmd+C）してご利用ください：
        </label>
        <button
          type="button"
          onclick={() => selectTextareaAll(fallbackTextareaEl)}
          class="min-h-[44px] min-w-[44px] cursor-pointer rounded-lg border border-[#B45309] bg-white px-3 py-1 text-[13px] font-bold text-[#1F2937] hover:bg-[#FEF3C7]"
        >
          すべて選択
        </button>
      </div>
      <textarea
        bind:this={fallbackTextareaEl}
        id="parentsFallbackCopy"
        readonly
        rows={6}
        value={fallbackText}
        class="w-full rounded-lg border border-[#64748B] bg-white p-2.5 text-base text-[#1F2937]"
      ></textarea>
    </div>
  {/if}

  <div
    class="mt-3 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3.5 py-2.5 text-[13.5px] text-[#1F2937]"
  >
    <p class="m-0">
      <strong>次のステップのコツ：</strong>
      コピーしたメモを子どもと一緒に見ながら、子ども版の「3つの はこメモ メーカー」（はこ①〜③）へ分けて書き出してみましょう。
    </p>
    <a
      href={getKidsSiteUrl('memo')}
      target="_blank"
      rel="noopener noreferrer"
      class="no-print mt-2 inline-flex min-h-[44px] items-center rounded-lg border border-[#C2410C] bg-[#FFF7ED] px-3.5 py-1.5 text-[13.5px] font-bold text-[#9A3412] no-underline transition-colors hover:bg-[#FFEDD5]"
    >
      子ども版「3つの はこメモ メーカー」を開く（別タブ） ↗
    </a>
  </div>

  <p class="no-print mt-2.5 mb-0 text-[13px] text-[#4B5563]">
    ※ ブラウザの仕様（Safari
    ITP等）により一定期間で自動保存が消去される場合があります。大切なメモは「メモをまとめてコピー」で控えておくと安心です。
  </p>

  <ClearConfirmDialog
    open={showClearModal}
    onConfirm={confirmClear}
    onClose={() => {
      showClearModal = false;
    }}
  />
</div>
