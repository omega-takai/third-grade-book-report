<script lang="ts">
  import {
    copyTextToClipboard,
    formatKidsBlueprintText,
    getParagraphAllocations,
    type TargetLength,
  } from '@bookreport/shared';
  import {
    clearKidsMemoFields,
    flushKidsState,
    hydrateKidsState,
    kidsStore,
    setKidsTargetLength,
    updateKidsTextField,
  } from '../lib/kids-state.svelte';

  let showBlueprint = $state(false);
  let copyStatus = $state('');
  let fallbackCopyText = $state('');
  let showClearModal = $state(false);
  let blueprintEl: HTMLDivElement | null = $state(null);
  let fallbackTextareaEl: HTMLTextAreaElement | null = $state(null);
  let cancelModalBtn: HTMLButtonElement | null = $state(null);
  let clearTriggerBtn: HTMLButtonElement | null = $state(null);

  $effect(() => {
    hydrateKidsState();
  });

  const allocations = $derived(getParagraphAllocations(kidsStore.data.targetLength));
  const titleText = $derived(kidsStore.data.bookTitle.trim() || '（本の たいとる）');
  const summaryText = $derived(kidsStore.data.bookSummary.trim() || '（どんな お話か 1文で 書く）');
  const box1Text = $derived(kidsStore.data.box1.trim() || '（ふせんを はった ばめん）');
  const box2Text = $derived(kidsStore.data.box2.trim() || '（じぶんに にた けいけん）');
  const box3Text = $derived(
    kidsStore.data.box3.trim() || '（これから やってみたい 小さな こうどう）'
  );
  const feelingHint = $derived(
    kidsStore.data.pickedWords.length > 0
      ? `つかえそうな きもちことば：「${kidsStore.data.pickedWords.join('」「')}」`
      : '上の「きもちことば ずかん」から ことばを 1つ いれると もっと よくなるよ！'
  );

  function selectLength(length: TargetLength): void {
    setKidsTargetLength(length);
  }

  function handleBuildBlueprint(): void {
    flushKidsState();
    showBlueprint = true;
    copyStatus = '';
    fallbackCopyText = '';
    requestAnimationFrame(() => {
      blueprintEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  async function handleCopyBlueprint(): Promise<void> {
    flushKidsState();
    const text = formatKidsBlueprintText(kidsStore.data);
    const result = await copyTextToClipboard(text);
    if (result.ok) {
      copyStatus = '設計図を コピーしたよ！メモ帳や おうちの人に おくれるよ。';
      fallbackCopyText = '';
    } else {
      copyStatus = 'うまく 自動コピーできなかったよ。下の わくから コピーしてね！';
      fallbackCopyText = text;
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

  function confirmClearAll(): void {
    clearKidsMemoFields();
    showBlueprint = false;
    copyStatus = '';
    fallbackCopyText = '';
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
  <p class="mt-0 mb-2 text-[15px] text-[#374151]">
    文に しなくて だいじょうぶ！思いついた ことばを ならべるだけで、かんそうぶんの
    設計図（せっけいず）が できるよ。
  </p>
  <p
    class="mt-0 mb-4 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-3.5 py-2.5 text-[14px] text-[#1F2937]"
  >
    💡 <strong>ヒント：</strong>キーボードで 打つのが たいへんなときは、<strong
      >おうちの人に 打ってもらったり、マイクの 音声入力を つかっても OK</strong
    >だよ！
  </p>

  <!-- 800字 / 1,200字 切替スイッチ -->
  <div class="mb-4">
    <span id="kids-length-label" class="mb-1.5 block text-[15px] font-bold text-[#1F2937]">
      📏 げんこう用紙の まいすうを えらぼう
    </span>
    <div
      role="tablist"
      aria-labelledby="kids-length-label"
      class="inline-flex flex-wrap gap-2 rounded-2xl bg-[#F1F5F9] p-1.5"
    >
      <button
        type="button"
        role="tab"
        data-testid="kids-length-800"
        aria-selected={kidsStore.data.targetLength === 800}
        onclick={() => selectLength(800)}
        class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border-2 px-4 py-2 text-[14.5px] font-bold transition-colors ${
          kidsStore.data.targetLength === 800
            ? 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
            : 'border-transparent bg-white text-[#1F2937] hover:bg-[#FFF7ED]'
        }`}
      >
        800字（2まい・おすすめ）
      </button>
      <button
        type="button"
        role="tab"
        data-testid="kids-length-1200"
        aria-selected={kidsStore.data.targetLength === 1200}
        onclick={() => selectLength(1200)}
        class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border-2 px-4 py-2 text-[14.5px] font-bold transition-colors ${
          kidsStore.data.targetLength === 1200
            ? 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
            : 'border-transparent bg-white text-[#1F2937] hover:bg-[#FFF7ED]'
        }`}
      >
        1,200字（3まい）
      </button>
    </div>
  </div>

  <div class="mb-3.5 min-w-0">
    <label for="bookTitle" class="mb-1.5 block text-[15.5px] font-bold text-[#1F2937]">
      📖 本の たいとる
    </label>
    <input
      id="bookTitle"
      type="text"
      value={kidsStore.data.bookTitle}
      oninput={(e) => updateKidsTextField('bookTitle', e.currentTarget.value)}
      placeholder="れい：ルドルフとイッパイアッテナ"
      class="min-h-[44px] w-full rounded-2xl border-2 border-[#CBD5E1] bg-white px-3.5 py-3 text-base leading-relaxed text-[#1F2937] focus:border-[#C2410C]"
    />
  </div>

  <div class="mb-4 min-w-0">
    <label for="bookSummary" class="mb-1.5 block text-[15.5px] font-bold text-[#1F2937]">
      📝 どんな お話？（1文だけ みじかく！）
    </label>
    <input
      id="bookSummary"
      type="text"
      value={kidsStore.data.bookSummary}
      oninput={(e) => updateKidsTextField('bookSummary', e.currentTarget.value)}
      placeholder="れい：まいごになった くろねこが、ともだちと 家を さがす お話"
      class="min-h-[44px] w-full rounded-2xl border-2 border-[#CBD5E1] bg-white px-3.5 py-3 text-base leading-relaxed text-[#1F2937] focus:border-[#C2410C]"
    />
  </div>

  <div class="grid grid-cols-1 gap-3.5 md:grid-cols-3">
    <div class="min-w-0 rounded-2xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-3.5">
      <span
        class="mb-1.5 inline-block rounded-full bg-[#38BDF8] px-3 py-0.5 text-[12.5px] font-bold text-[#1F2937]"
      >
        はこ① 本の どこで
      </span>
      <label for="box1" class="mb-1 block text-[15.5px] font-bold text-[#1F2937]">
        ふせんを はった ばめんは？
      </label>
      <span class="mb-2 block text-[13px] text-[#4B5563]">1つだけに しぼろう！</span>
      <textarea
        id="box1"
        rows={4}
        value={kidsStore.data.box1}
        oninput={(e) => updateKidsTextField('box1', e.currentTarget.value)}
        placeholder="れい：主人公が てんこうした日、きゅうしょくを だれとも 話さずに たべた ばめん"
        class="w-full rounded-xl border-2 border-[#CBD5E1] bg-white p-3 text-base leading-relaxed text-[#1F2937]"
      ></textarea>
    </div>

    <div class="min-w-0 rounded-2xl border-[3px] border-[#2563EB] bg-[#EFF6FF] p-3.5">
      <span
        class="mb-1.5 inline-block rounded-full bg-[#FF8A3D] px-3 py-0.5 text-[12.5px] font-bold text-[#1F2937]"
      >
        はこ② ★いちばん大事！
      </span>
      <label for="box2" class="mb-1 block text-[15.5px] font-bold text-[#1F2937]">
        じぶんに にた けいけんは？
      </label>
      <span class="mb-2 block text-[13px] text-[#374151]">いつ・どこで・だれと・どんなきもち？</span
      >
      <textarea
        id="box2"
        rows={4}
        value={kidsStore.data.box2}
        oninput={(e) => updateKidsTextField('box2', e.currentTarget.value)}
        placeholder="れい：2年生の クラスがえで 仲よしの子と べつになって、4月の きゅうしょくを ひとりで たべて さびしかった"
        class="w-full rounded-xl border-2 border-[#93C5FD] bg-white p-3 text-base leading-relaxed text-[#1F2937]"
      ></textarea>
    </div>

    <div class="min-w-0 rounded-2xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-3.5">
      <span
        class="mb-1.5 inline-block rounded-full bg-[#34D399] px-3 py-0.5 text-[12.5px] font-bold text-[#1F2937]"
      >
        はこ③ だから 思ったこと
      </span>
      <label for="box3" class="mb-1 block text-[15.5px] font-bold text-[#1F2937]">
        主人公との ちがい・あしたから やってみたいこと
      </label>
      <span class="mb-2 block text-[13px] text-[#4B5563]">小さな こうどうを 1つ かこう</span>
      <textarea
        id="box3"
        rows={4}
        value={kidsStore.data.box3}
        oninput={(e) => updateKidsTextField('box3', e.currentTarget.value)}
        placeholder="れい：主人公は 3日目に じぶんから 話しかけたけど、ぼくは まっていただけだった。あしたは じぶんから あいさつしてみる"
        class="w-full rounded-xl border-2 border-[#CBD5E1] bg-white p-3 text-base leading-relaxed text-[#1F2937]"
      ></textarea>
    </div>
  </div>

  <div class="mt-4 flex flex-wrap items-center gap-3">
    <button
      type="button"
      data-testid="build-blueprint-btn"
      onclick={handleBuildBlueprint}
      class="kids-cta min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#C2410C] px-6 py-3 text-[16px] font-bold transition-transform hover:-translate-y-0.5"
    >
      ✨ 4つの だんらく 設計図を つくる！
    </button>
    <button
      bind:this={clearTriggerBtn}
      type="button"
      data-testid="kids-clear-btn"
      onclick={openClearModal}
      class="min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#94A3B8] bg-[#E2E8F0] px-5 py-3 text-[15.5px] font-bold text-[#1F2937] hover:bg-[#CBD5E1]"
    >
      ぜんぶ けす
    </button>
  </div>

  {#if showBlueprint}
    <div
      bind:this={blueprintEl}
      data-testid="kids-blueprint"
      class="mt-5 min-w-0 rounded-2xl border-[3px] border-[#10B981] bg-[#F0FDF4] p-4 sm:p-5"
    >
      <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 class="m-0 text-[18px] font-bold text-[#065F46]">
          🎉 きみだけの かんそうぶん 設計図（4だんらく・{kidsStore.data.targetLength.toLocaleString()}字）
        </h3>
        <button
          type="button"
          data-testid="kids-copy-blueprint-btn"
          onclick={handleCopyBlueprint}
          class="min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#047857] bg-[#34D399] px-4 py-2 text-[14.5px] font-bold text-[#1F2937] hover:bg-[#6EE7B7]"
        >
          📋 設計図を コピーする
        </button>
      </div>

      <p class="mt-0 mb-3 text-[14px] text-[#374151]">
        これを見ながら げんこう用紙に 書いてみよう！（だんらくの さいしょは 1マス あけてね）
      </p>

      {#if copyStatus}
        <p
          role="status"
          aria-live="polite"
          data-testid="kids-copy-status"
          class="mb-3 rounded-xl border border-[#10B981] bg-white px-3.5 py-2 text-[14px] font-bold text-[#065F46]"
        >
          {copyStatus}
        </p>
      {/if}

      {#if fallbackCopyText}
        <div
          data-testid="kids-copy-fallback"
          class="mb-3 rounded-xl border-2 border-[#D97706] bg-[#FFFBEB] p-3"
        >
          <label for="kidsFallbackCopy" class="mb-1.5 block text-[13.5px] font-bold text-[#1F2937]">
            下の わくを 長おし（または Ctrl+C / Cmd+C）で コピーしてね：
          </label>
          <textarea
            bind:this={fallbackTextareaEl}
            id="kidsFallbackCopy"
            readonly
            rows={6}
            value={fallbackCopyText}
            class="w-full rounded-lg border border-[#D97706] bg-white p-2.5 text-base text-[#1F2937]"
          ></textarea>
        </div>
      {/if}

      <div class="flex flex-col gap-2.5">
        <div class="min-w-0 rounded-xl border-l-[6px] border-[#64748B] bg-white p-3.5">
          <strong class="mb-1 block text-[15px] text-[#1F2937]">
            ① 第1だんらく：書き出し ＋ みじかい あらすじ（{allocations[0]
              ?.chars}字くらい・{allocations[0]?.ratioLabel}・3行まで）
          </strong>
          <p class="m-0 text-[14.5px] text-[#374151]">
            ヒント：「{box1Text}」や じぶんの けいけんから 書き始めてみよう！『{titleText}』は、{summaryText}。
          </p>
        </div>

        <div class="min-w-0 rounded-xl border-l-[6px] border-[#0EA5E9] bg-white p-3.5">
          <strong class="mb-1 block text-[15px] text-[#1F2937]">
            ② 第2だんらく：心が うごいた ばめん（{allocations[1]?.chars}字くらい・{allocations[1]
              ?.ratioLabel}）
          </strong>
          <p class="m-0 text-[14.5px] text-[#374151]">
            ヒント：「主人公が {box1Text} のとき、わたし（ぼく）は……」のように、本の 話と じぶんの きもちを
            つなげて 書こう。
          </p>
          <p
            data-testid="blueprint-feelings"
            class="mt-1.5 mb-0 text-[14px] font-bold text-[#0369A1]"
          >
            💡 {feelingHint}
          </p>
        </div>

        <div class="min-w-0 rounded-xl border-l-[6px] border-[#2563EB] bg-[#EFF6FF] p-3.5">
          <strong class="mb-1 block text-[15px] text-[#1F2937]">
            ③ 第3だんらく：★しゅやく！じぶんの けいけん（{allocations[2]
              ?.chars}字くらい・{allocations[2]?.ratioLabel}・いちばん長く！）
          </strong>
          <p class="m-0 text-[14.5px] text-[#1F2937]">
            ヒント：{box2Text}。<br />
            「いつ・どこで・だれと・なにがあったか」を くわしく 書いて、「主人公は 〇〇したけど、わたし（ぼく）は
            △△だった」と くらべてみよう！
          </p>
        </div>

        <div class="min-w-0 rounded-xl border-l-[6px] border-[#10B981] bg-white p-3.5">
          <strong class="mb-1 block text-[15px] text-[#1F2937]">
            ④ 第4だんらく：これからの じぶん（{allocations[3]?.chars}字くらい・{allocations[3]
              ?.ratioLabel}）
          </strong>
          <p class="m-0 text-[14.5px] text-[#374151]">
            ヒント：{box3Text}。<br />
            本を 読む前と 読んだあとで かわった ことと、あしたから できる 小さな こうどうを 1つ 書こう！
          </p>
        </div>
      </div>

      <p class="mt-3 mb-0 text-[13px] text-[#4B5563]">
        ※ ブラウザの ほぞんは 7日くらいで きえることが あるので、大事な メモは「設計図を
        コピーする」で のこしておくと あんしんだよ。
      </p>
    </div>
  {/if}

  <!-- カスタム2段階確認モーダル -->
  {#if showClearModal}
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kids-clear-modal-title"
      tabindex="-1"
      data-testid="kids-clear-modal"
      onkeydown={handleModalKeydown}
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div class="w-full max-w-md rounded-2xl border-2 border-[#FB7185] bg-white p-6 shadow-xl">
        <h3 id="kids-clear-modal-title" class="m-0 mb-2 text-[18px] font-bold text-[#1F2937]">
          ほんとうに けしても いい？
        </h3>
        <p class="m-0 mb-5 text-[15px] text-[#374151]">
          「3つの はこメモ」に 書いた タイトル・あらすじ・はこ①〜③が ぜんぶ きえます。
        </p>
        <div class="flex flex-wrap justify-end gap-3">
          <button
            bind:this={cancelModalBtn}
            type="button"
            data-testid="kids-clear-cancel"
            onclick={closeClearModal}
            class="min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#94A3B8] bg-[#E2E8F0] px-5 py-2.5 text-[15px] font-bold text-[#1F2937] hover:bg-[#CBD5E1]"
          >
            やめる
          </button>
          <button
            type="button"
            data-testid="kids-clear-confirm"
            onclick={confirmClearAll}
            class="min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#BE123C] bg-[#FB7185] px-5 py-2.5 text-[15px] font-bold text-[#1F2937] hover:bg-[#FDA4AF]"
          >
            ぜんぶ けす
          </button>
        </div>
      </div>
    </div>
  {/if}
</div>
