<script lang="ts">
  interface Props {
    open: boolean;
    onConfirm: () => void;
    onClose: () => void;
  }

  let { open, onConfirm, onClose }: Props = $props();
  let dialogEl: HTMLDialogElement | undefined;

  $effect(() => {
    if (!dialogEl) {
      return;
    }
    if (open && !dialogEl.open) {
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  });

  function handleClose(): void {
    const value = dialogEl?.returnValue ?? '';
    if (dialogEl) {
      dialogEl.returnValue = '';
    }
    if (value === 'confirm') {
      onConfirm();
    }
    onClose();
  }
</script>

<dialog
  bind:this={dialogEl}
  aria-labelledby="parents-clear-modal-title"
  aria-describedby="parents-clear-modal-desc"
  data-testid="parents-clear-modal"
  onclose={handleClose}
  class="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-[#64748B] bg-white p-6 text-[#1F2937] shadow-xl"
>
  <h2 id="parents-clear-modal-title" class="m-0 mb-2 text-[18px] font-bold text-[#1E3A5F]">
    インタビューメモをすべて消去しますか？
  </h2>
  <p id="parents-clear-modal-desc" class="m-0 mb-5 text-[14.5px] text-[#4B5563]">
    Q1〜Q4に入力した内容がすべて削除されます。この操作は元に戻せません。
  </p>
  <form method="dialog" class="flex flex-wrap justify-end gap-3">
    <!-- svelte-ignore a11y_autofocus -->
    <button
      type="submit"
      value="cancel"
      autofocus
      data-testid="parents-clear-cancel"
      class="min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border border-[#64748B] bg-[#E2E8F0] px-5 py-2.5 text-[14.5px] font-bold text-[#1F2937] hover:bg-[#CBD5E1]"
    >
      キャンセル
    </button>
    <button
      type="submit"
      value="confirm"
      data-testid="parents-clear-confirm"
      class="min-h-[44px] min-w-[44px] cursor-pointer rounded-xl bg-[#BE123C] px-5 py-2.5 text-[14.5px] font-bold text-white hover:bg-[#9F1239]"
    >
      すべて消去する
    </button>
  </form>
</dialog>
