<script lang="ts">
  import { PARENT_STEPS } from '../data/steps-parents';
  import { getKidsSiteUrl } from '../lib/kids-links';
  import { hydrateParentsState, parentsStore, setParentStep } from '../lib/parents-state.svelte';

  $effect(() => {
    hydrateParentsState();
  });
</script>

<div class="min-w-0">
  {#if parentsStore.storageWarning || parentsStore.recoveryReason}
    <div
      role="status"
      aria-live="polite"
      data-testid="parents-storage-warning"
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

  <!-- 中断ルール（今日はここまで） -->
  <div
    data-testid="parents-stop-rule"
    class="print-keep mb-4 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 text-[14px] text-[#1F2937]"
  >
    <h3 class="m-0 mb-1.5 text-[15.5px] font-bold text-[#1E3A5F]">
      <span aria-hidden="true">🛑</span> 中断ルール（「今日はここまで」を先に決める）
    </h3>
    <p class="m-0 mb-2">
      大人の善意のサポートは、子ども側には「干渉されている」と感じられやすい認識ギャップが知られています（Pomerantz
      et al., 2007 / Patall et al.,
      2008）。「今日はここまで・この1要素だけ」と具体的な成果目標（Product Goals: Graham et al.,
      2012, ES = 0.76
      ※時間区切りそのものの直接効果量ではありません）で区切る方が結果的に進みやすくなります。
      <a
        href="/theory/parent-involvement/"
        class="no-print font-bold text-[#2563EB] underline hover:text-[#1D4ED8]"
      >
        根拠の詳細 →
      </a>
    </p>
    <ul class="m-0 list-disc space-y-1 pl-5">
      <li>
        <strong>中断サイン：</strong
        >返事が単語だけになった／鉛筆が5分止まった／大人の声色が強くなった
      </li>
      <li>
        <strong>区切りの声かけ：</strong>「今日は付箋1枚見つけたから大成功！続きは明日にしよう」
      </li>
    </ul>
  </div>

  <p class="mt-0 mb-3.5 text-[15px] text-[#374151]">
    一気に仕上げようとするとお互いに疲弊します。工程をめやす3〜5日に分けて進めると負担が大きく減ります（チェック状態は自動保存されます）。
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
        <label
          for={inputId}
          class="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center"
        >
          <input
            id={inputId}
            type="checkbox"
            {checked}
            aria-describedby={descId}
            data-testid={`parent-step-${step.id}`}
            onchange={(e) => setParentStep(step.id, e.currentTarget.checked)}
            class="h-5 w-5 cursor-pointer accent-[#0F766E]"
          />
        </label>
        <div class="min-w-0 flex-1">
          <h3
            class="m-0 mb-1 flex flex-wrap items-center gap-2 text-[15.5px] font-bold text-[#1E3A5F]"
          >
            <label for={inputId} class="cursor-pointer">{step.title}</label>
            {#if step.trialToolNote}
              <span
                class="rounded-full border border-[#B45309] bg-[#FFFBEB] px-2.5 py-0.5 text-[11.5px] font-bold text-[#92400E]"
              >
                試行ツール（経験則・合わなければ不要）
              </span>
            {/if}
          </h3>
          <p
            class="mt-1.5 mb-2 rounded-lg border border-[#FDBA74] bg-[#FFF7ED] px-3 py-1.5 text-[13.5px] leading-relaxed text-[#1F2937]"
          >
            <strong class="text-[#9A3412]">子ども側のやること：</strong>{step.kidsAction}
          </p>
          <p id={descId} class="m-0 text-[14px] leading-relaxed text-[#4B5563]">{step.body}</p>
          {#if step.parentToolLink || step.kidsLink}
            <div class="no-print mt-2.5 flex flex-wrap gap-2">
              {#if step.parentToolLink}
                <a
                  href={step.parentToolLink.href}
                  class="inline-flex min-h-[44px] items-center rounded-lg border border-[#2563EB] bg-[#EFF6FF] px-3 py-1.5 text-[13px] font-bold text-[#1D4ED8] no-underline transition-colors hover:bg-[#DBEAFE]"
                >
                  {step.parentToolLink.label} ↓
                </a>
              {/if}
              {#if step.kidsLink}
                <a
                  href={getKidsSiteUrl(step.kidsLink.hash)}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex min-h-[44px] items-center rounded-lg border border-[#C2410C] bg-[#FFF7ED] px-3 py-1.5 text-[13px] font-bold text-[#9A3412] no-underline transition-colors hover:bg-[#FFEDD5]"
                >
                  {step.kidsLink.label}（別タブ） ↗
                </a>
              {/if}
            </div>
          {/if}
        </div>
      </div>
    {/each}
  </div>
</div>
