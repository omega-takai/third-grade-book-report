<script lang="ts">
  import { copyTextToClipboard, formatParentInterviewText } from '@bookreport/shared';
  import {
    clearInterviewFields,
    flushParentsState,
    hydrateParentsState,
    parentsStore,
    updateInterviewField,
  } from '../lib/parents-state.svelte';

  let copyMessage = $state('');
  let fallbackText = $state('');
  let showClearModal = $state(false);
  let fallbackTextareaEl: HTMLTextAreaElement | null = $state(null);
  let cancelModalBtn: HTMLButtonElement | null = $state(null);
  let clearTriggerBtn: HTMLButtonElement | null = $state(null);

  $effect(() => {
    hydrateParentsState();
  });

  async function handleCopy(): Promise<void> {
    flushParentsState();
    const text = formatParentInterviewText(parentsStore.data);
    const result = await copyTextToClipboard(text);
    if (result.ok) {
      copyMessage = 'コピーしました！そのままメモ帳や別端末へ貼り付けられます。';
      fallbackText = '';
    } else {
      copyMessage = '自動コピーに失敗しました。下のテキストエリアから手動でコピーしてください。';
      fallbackText = text;
      requestAnimationFrame(() => {
        fallbackTextareaEl?.focus();
        fallbackTextareaEl?.select();
      });
    }
  }

  function openClearModal(): void {
    showClearModal = true;
    requestAnimationFrame(() => {
      cancelModalBtn?.focus();
    });
  }

  function closeClearModal(): void {
    showClearModal = false;
    requestAnimationFrame(() => {
      clearTriggerBtn?.focus();
    });
  }

  function confirmClear(): void {
    clearInterviewFields();
    copyMessage = '';
    fallbackText = '';
    showClearModal = false;
    requestAnimationFrame(() => {
      clearTriggerBtn?.focus();
    });
  }

  function handleModalKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeClearModal();
    }
  }
</script>

<div class="min-w-0">
  <p class="mt-0 mb-3.5 text-[15px] text-[#374151]">
    スマホやPCを開いたまま子どもに質問し、<strong>要約せず子どもの話し言葉そのまま</strong
    >をメモできます。詰まったら、まず親が「ママ（パパ）はここが好きだったな」と先に感想を話して見せてください。
  </p>

  <div class="grid gap-3">
    <div class="min-w-0">
      <label for="iv1" class="mb-1 block text-[14.5px] font-bold text-[#1E3A5F]">
        Q1. 「いちばん心に残ったのはどのページ？」「ドキドキしたのはどこ？」
      </label>
      <textarea
        id="iv1"
        rows={2}
        value={parentsStore.data.iv1}
        oninput={(e) => updateInterviewField('iv1', e.currentTarget.value)}
        placeholder="子どもの言葉をそのままメモ（例：転校した日にひとりで給食を食べてるところ）"
        class="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 text-base leading-relaxed text-[#1F2937]"
      ></textarea>
    </div>

    <div class="min-w-0">
      <label for="iv2" class="mb-1 block text-[14.5px] font-bold text-[#1E3A5F]">
        Q2. 「そのときどんな気持ちだった？（うれしい？くやしい？びっくり？それとも…）」
      </label>
      <textarea
        id="iv2"
        rows={2}
        value={parentsStore.data.iv2}
        oninput={(e) => updateInterviewField('iv2', e.currentTarget.value)}
        placeholder="子どもの言葉をそのままメモ（例：なんか胸がぎゅーってなって、かわいそうだけど自分もわかる感じ）"
        class="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 text-base leading-relaxed text-[#1F2937]"
      ></textarea>
    </div>

    <div class="min-w-0">
      <label for="iv3" class="mb-1 block text-[14.5px] font-bold text-[#1E3A5F]">
        Q3. 「もし自分が主人公だったらどうしてた？ 同じようなこと前になかった？」★最重要
      </label>
      <textarea
        id="iv3"
        rows={3}
        value={parentsStore.data.iv3}
        oninput={(e) => updateInterviewField('iv3', e.currentTarget.value)}
        placeholder="子どもの言葉をそのままメモ（例：2年生の4月に仲いい子と別クラスになって、だれにも話しかけられなかった）"
        class="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 text-base leading-relaxed text-[#1F2937]"
      ></textarea>
    </div>

    <div class="min-w-0">
      <label for="iv4" class="mb-1 block text-[14.5px] font-bold text-[#1E3A5F]">
        Q4. 「主人公と自分でちがうところは？ 明日からやってみたい小さなことは？」
      </label>
      <textarea
        id="iv4"
        rows={2}
        value={parentsStore.data.iv4}
        oninput={(e) => updateInterviewField('iv4', e.currentTarget.value)}
        placeholder="子どもの言葉をそのままメモ（例：主人公は自分から話しかけたのがすごい。今度クラスでひとりぼっちの子がいたら声をかけたい）"
        class="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 text-base leading-relaxed text-[#1F2937]"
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
      📋 メモをまとめてコピー
    </button>
    <button
      bind:this={clearTriggerBtn}
      type="button"
      data-testid="parents-clear-btn"
      onclick={openClearModal}
      class="min-h-[44px] min-w-[44px] cursor-pointer rounded-xl bg-[#E2E8F0] px-5 py-2.5 text-[14.5px] font-bold text-[#1F2937] hover:bg-[#CBD5E1]"
    >
      メモをクリア
    </button>
  </div>

  {#if copyMessage}
    <p
      role="status"
      aria-live="polite"
      data-testid="parents-copy-status"
      class="mt-3 mb-0 text-[14px] font-bold text-[#0F766E]"
    >
      {copyMessage}
    </p>
  {/if}

  {#if fallbackText}
    <div
      data-testid="parents-copy-fallback"
      class="mt-3 rounded-xl border-2 border-[#D97706] bg-[#FFFBEB] p-3"
    >
      <label for="parentsFallbackCopy" class="mb-1.5 block text-[13.5px] font-bold text-[#1F2937]">
        以下を全選択・コピー（長押し／Ctrl+C／Cmd+C）してご利用ください：
      </label>
      <textarea
        bind:this={fallbackTextareaEl}
        id="parentsFallbackCopy"
        readonly
        rows={6}
        value={fallbackText}
        class="w-full rounded-lg border border-[#D97706] bg-white p-2.5 text-base text-[#1F2937]"
      ></textarea>
    </div>
  {/if}

  <p class="mt-3 mb-0 text-[13px] text-[#4B5563]">
    ※ ブラウザの仕様（Safari
    ITP等）により一定期間で自動保存が消去される場合があります。大切なメモは「メモをまとめてコピー」で控えておくと安心です。
  </p>

  <!-- カスタム2段階確認モーダル -->
  {#if showClearModal}
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="parents-clear-modal-title"
      tabindex="-1"
      data-testid="parents-clear-modal"
      onkeydown={handleModalKeydown}
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div class="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xl">
        <h3 id="parents-clear-modal-title" class="m-0 mb-2 text-[18px] font-bold text-[#1E3A5F]">
          インタビューメモをすべて消去しますか？
        </h3>
        <p class="m-0 mb-5 text-[14.5px] text-[#4B5563]">
          Q1〜Q4に入力した内容がすべて削除されます。この操作は元に戻せません。
        </p>
        <div class="flex flex-wrap justify-end gap-3">
          <button
            bind:this={cancelModalBtn}
            type="button"
            data-testid="parents-clear-cancel"
            onclick={closeClearModal}
            class="min-h-[44px] min-w-[44px] cursor-pointer rounded-xl bg-[#E2E8F0] px-5 py-2.5 text-[14.5px] font-bold text-[#1F2937] hover:bg-[#CBD5E1]"
          >
            キャンセル
          </button>
          <button
            type="button"
            data-testid="parents-clear-confirm"
            onclick={confirmClear}
            class="min-h-[44px] min-w-[44px] cursor-pointer rounded-xl bg-[#BE123C] px-5 py-2.5 text-[14.5px] font-bold text-white hover:bg-[#9F1239]"
          >
            すべて消去する
          </button>
        </div>
      </div>
    </div>
  {/if}
</div>
