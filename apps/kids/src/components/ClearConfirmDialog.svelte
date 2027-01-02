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
  class="kids-panel kids-panel-boss m-auto w-[calc(100%-2rem)] max-w-md p-6 shadow-2xl"
>
  <h2 id="kids-clear-modal-title" class="m-0 mb-2 text-[19px] font-black text-[var(--ink-primary)]">
    ほんとうに けしても いい？
  </h2>
  <p id="kids-clear-modal-desc" class="m-0 mb-3 text-[15px] text-[var(--ink-secondary)]">
    「3つの はこメモ」に 書いた タイトル・あらすじ・はこ①〜③が ぜんぶ きえます。
  </p>
  <p class="kids-subpanel-amber m-0 mb-5 px-3.5 py-2 text-[13.5px] font-bold">
    ※ えらんだ「きもちことば」は そのまま のこるよ。
  </p>
  <form method="dialog" class="flex flex-wrap justify-end gap-3">
    <!-- svelte-ignore a11y_autofocus -->
    <button
      type="submit"
      value="cancel"
      autofocus
      data-testid="kids-clear-cancel"
      class="kids-btn kids-btn-ghost px-5 py-2.5 text-[15px]"
    >
      やめる
    </button>
    <button
      type="submit"
      value="confirm"
      data-testid="kids-clear-confirm"
      class="kids-btn kids-btn-danger px-5 py-2.5 text-[15px]"
    >
      ぜんぶ けす
    </button>
  </form>
</dialog>
