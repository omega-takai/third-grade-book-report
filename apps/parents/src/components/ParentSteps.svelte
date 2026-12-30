<script lang="ts">
  import { PARENT_STEPS } from '../data/steps-parents';
  import { hydrateParentsState, parentsStore, setParentStep } from '../lib/parents-state.svelte';

  $effect(() => {
    hydrateParentsState();
  });
</script>

<div class="min-w-0">
  {#if parentsStore.storageWarning}
    <div
      role="status"
      aria-live="polite"
      data-testid="parents-storage-warning"
      class="no-print mb-4 rounded-xl border-2 border-[#D97706] bg-[#FFFBEB] px-4 py-3 text-[14px] font-bold text-[#1F2937]"
    >
      <span aria-hidden="true">⚠️</span>
      このブラウザでは自動保存が利用できない状態です。インタビューメモはコピーして保管してください。
    </div>
  {/if}

  <p class="mt-0 mb-3.5 text-[15px] text-[#374151]">
    一気に仕上げようとすると親子ともに疲弊します。工程を日割りにして進めると負担が大きく減ります（チェック状態は自動保存されます）。
  </p>

  <div class="flex flex-col gap-2.5">
    {#each PARENT_STEPS as step (step.id)}
      {@const checked = parentsStore.data.psteps[step.id]}
      {@const inputId = `parent-step-input-${step.id}`}
      {@const descId = `parent-step-desc-${step.id}`}
      <div
        class={`print-keep flex min-w-0 items-start gap-3 rounded-xl border p-3.5 transition-colors ${
          checked ? 'border-[#059669] bg-[#F0FDF4]' : 'border-[#64748B] bg-white'
        }`}
      >
        <span class="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center">
          <input
            id={inputId}
            type="checkbox"
            {checked}
            aria-describedby={descId}
            data-testid={`parent-step-${step.id}`}
            onchange={(e) => setParentStep(step.id, e.currentTarget.checked)}
            class="h-5 w-5 cursor-pointer accent-[#0F766E]"
          />
        </span>
        <div class="min-w-0 flex-1">
          <h3 class="m-0 mb-1 text-[15.5px] font-bold text-[#1E3A5F]">
            <label for={inputId} class="cursor-pointer">{step.title}</label>
          </h3>
          <p id={descId} class="m-0 text-[14px] leading-relaxed text-[#4B5563]">{step.body}</p>
        </div>
      </div>
    {/each}
  </div>
</div>
