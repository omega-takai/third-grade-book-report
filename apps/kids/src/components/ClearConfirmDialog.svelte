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
  aria-labelledby="kids-clear-modal-title"
  aria-describedby="kids-clear-modal-desc"
  data-testid="kids-clear-modal"
  onclose={handleClose}
  class="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border-2 border-[#FB7185] bg-white p-6 text-[#1F2937] shadow-xl"
>
  <h2 id="kids-clear-modal-title" class="m-0 mb-2 text-[18px] font-bold text-[#1F2937]">
    ほんとうに けしても いい？
  </h2>
  <p id="kids-clear-modal-desc" class="m-0 mb-2 text-[15px] text-[#374151]">
    「3つの はこメモ」に 書いた タイトル・あらすじ・はこ①〜③が ぜんぶ きえます。
  </p>
  <p
    class="m-0 mb-5 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-3 py-2 text-[13.5px] font-bold text-[#1F2937]"
  >
    ※ えらんだ「きもちことば」は そのまま のこるよ。
  </p>
  <form method="dialog" class="flex flex-wrap justify-end gap-3">
    <!-- svelte-ignore a11y_autofocus -->
    <button
      type="submit"
      value="cancel"
      autofocus
      data-testid="kids-clear-cancel"
      class="min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#64748B] bg-[#E2E8F0] px-5 py-2.5 text-[15px] font-bold text-[#1F2937] hover:bg-[#CBD5E1]"
    >
      やめる
    </button>
    <button
      type="submit"
      value="confirm"
      data-testid="kids-clear-confirm"
      class="min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#BE123C] bg-[#FB7185] px-5 py-2.5 text-[15px] font-bold text-[#1F2937] hover:bg-[#FDA4AF]"
    >
      ぜんぶ けす
    </button>
  </form>
</dialog>
