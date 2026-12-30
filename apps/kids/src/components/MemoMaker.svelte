<script lang="ts">
  import { tick } from 'svelte';
  import { copyTextToClipboard, type TargetLength } from '@bookreport/shared';
  import { buildKidsBlueprint, formatKidsBlueprintText } from '../lib/blueprint';
  import {
    clearKidsMemoFields,
    flushKidsState,
    hydrateKidsState,
    kidsStore,
    setKidsTargetLength,
    updateKidsTextField,
  } from '../lib/kids-state.svelte';
  import BlueprintPreview from './BlueprintPreview.svelte';
  import ClearConfirmDialog from './ClearConfirmDialog.svelte';

  let showBlueprint = $state(false);
  let copyStatus = $state('');
  let fallbackCopyText = $state('');
  let showClearModal = $state(false);
  let blueprintEl: HTMLDivElement | undefined;

  $effect(() => {
    hydrateKidsState();
  });

  const blueprintModel = $derived(buildKidsBlueprint(kidsStore.data));

  function clearCopyFeedback(): void {
    if (copyStatus || fallbackCopyText) {
      copyStatus = '';
      fallbackCopyText = '';
    }
  }

  function selectLength(length: TargetLength): void {
    setKidsTargetLength(length);
    clearCopyFeedback();
  }

  function handleFieldInput(
    field: 'bookTitle' | 'bookSummary' | 'box1' | 'box2' | 'box3',
    value: string
  ): void {
    updateKidsTextField(field, value);
    clearCopyFeedback();
  }

  async function handleBuildBlueprint(): Promise<void> {
    flushKidsState();
    showBlueprint = true;
    clearCopyFeedback();
    await tick();
    blueprintEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
    }
  }

  function confirmClearAll(): void {
    clearKidsMemoFields();
    showBlueprint = false;
    clearCopyFeedback();
  }
</script>

<div class="min-w-0">
  {#if kidsStore.storageWarning}
    <div
      role="status"
      aria-live="polite"
      data-testid="memo-storage-warning"
      class="no-print mb-4 rounded-2xl border-2 border-[#D97706] bg-[#FEF3C7] px-4 py-3 text-sm font-bold text-[#1F2937]"
    >
      <span aria-hidden="true">⚠️</span> このブラウザでは 自動ほぞんが できない じょうたいだよ。つくった
      メモや 設計図は コピーして のこしてね！
    </div>
  {/if}

  <div class="no-print">
    <p class="mt-0 mb-2 text-[15px] text-[#374151]">
      文に しなくて だいじょうぶ！思いついた ことばを ならべるだけで、かんそうぶんの
      <ruby>設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby>が できるよ。
    </p>
    <p
      class="mt-0 mb-4 rounded-xl border border-[#D97706] bg-[#FFFBEB] px-3.5 py-2.5 text-[14px] text-[#1F2937]"
    >
      <span aria-hidden="true">💡</span>
      <strong>ヒント：</strong>キーボードで 打つのが たいへんなときは、<strong
        >おうちの人に 打ってもらったり、マイクの <ruby
          >音声入力<rp>(</rp><rt aria-hidden="true">おんせいにゅうりょく</rt><rp>)</rp></ruby
        >を つかっても OK</strong
      >だよ！
    </p>

    <!-- 800字 / 1,200字 切替ボタングループ -->
    <div class="mb-4">
      <span id="kids-length-label" class="mb-1.5 block text-[15px] font-bold text-[#1F2937]">
        <span aria-hidden="true">📏</span> げんこう<ruby
          >用紙<rp>(</rp><rt aria-hidden="true">ようし</rt><rp>)</rp></ruby
        >の まいすうを えらぼう
      </span>
      <div
        role="group"
        aria-labelledby="kids-length-label"
        class="inline-flex flex-wrap gap-2 rounded-2xl bg-[#F1F5F9] p-1.5"
      >
        <button
          type="button"
          data-testid="kids-length-800"
          aria-pressed={kidsStore.data.targetLength === 800}
          onclick={() => selectLength(800)}
          class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border-2 px-4 py-2 text-[14.5px] font-bold transition-colors ${
            kidsStore.data.targetLength === 800
              ? 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
              : 'border-[#64748B] bg-white text-[#1F2937] hover:bg-[#FFF7ED]'
          }`}
        >
          800字（2まい・おすすめ）
        </button>
        <button
          type="button"
          data-testid="kids-length-1200"
          aria-pressed={kidsStore.data.targetLength === 1200}
          onclick={() => selectLength(1200)}
          class={`min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border-2 px-4 py-2 text-[14.5px] font-bold transition-colors ${
            kidsStore.data.targetLength === 1200
              ? 'border-[#C2410C] bg-[#FF8A3D] text-[#1F2937]'
              : 'border-[#64748B] bg-white text-[#1F2937] hover:bg-[#FFF7ED]'
          }`}
        >
          1,200字（3まい）
        </button>
      </div>
    </div>

    <div class="mb-3.5 min-w-0">
      <label for="bookTitle" class="mb-1.5 block text-[15.5px] font-bold text-[#1F2937]">
        <span aria-hidden="true">📖</span> 本の たいとる
      </label>
      <input
        id="bookTitle"
        type="text"
        maxlength={100}
        value={kidsStore.data.bookTitle}
        oninput={(e) => handleFieldInput('bookTitle', e.currentTarget.value)}
        placeholder="れい：ルドルフとイッパイアッテナ"
        class="min-h-[44px] w-full rounded-2xl border-2 border-[#64748B] bg-white px-3.5 py-3 text-base leading-relaxed text-[#1F2937] focus:border-[#C2410C]"
      />
    </div>

    <div class="mb-4 min-w-0">
      <label for="bookSummary" class="mb-1.5 block text-[15.5px] font-bold text-[#1F2937]">
        <span aria-hidden="true">📝</span> どんな お話？（1文だけ みじかく！）
      </label>
      <input
        id="bookSummary"
        type="text"
        maxlength={200}
        value={kidsStore.data.bookSummary}
        oninput={(e) => handleFieldInput('bookSummary', e.currentTarget.value)}
        placeholder="れい：まいごになった くろねこが、ともだちと 家を さがす お話"
        class="min-h-[44px] w-full rounded-2xl border-2 border-[#64748B] bg-white px-3.5 py-3 text-base leading-relaxed text-[#1F2937] focus:border-[#C2410C]"
      />
    </div>

    <div class="grid grid-cols-1 gap-3.5 md:grid-cols-3">
      <div class="min-w-0 rounded-2xl border-2 border-[#64748B] bg-[#F8FAFC] p-3.5">
        <span
          class="mb-1.5 inline-block rounded-full bg-[#38BDF8] px-3 py-0.5 text-[12.5px] font-bold text-[#1F2937]"
        >
          はこ① 本の どこで
        </span>
        <label for="box1" class="mb-1 block text-[15.5px] font-bold text-[#1F2937]">
          ふせんを はった ばめんは？
        </label>
        <span id="box1-hint" class="mb-2 block text-[13px] text-[#4B5563]"
          >1つだけに しぼろう！</span
        >
        <textarea
          id="box1"
          rows={4}
          maxlength={500}
          aria-describedby="box1-hint"
          value={kidsStore.data.box1}
          oninput={(e) => handleFieldInput('box1', e.currentTarget.value)}
          placeholder="れい：しゅじんこうが てんこうした日、きゅうしょくを だれとも 話さずに たべた ばめん"
          class="w-full rounded-xl border-2 border-[#64748B] bg-white p-3 text-base leading-relaxed text-[#1F2937]"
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
        <span id="box2-hint" class="mb-2 block text-[13px] text-[#374151]"
          >いつ・どこで・だれと・どんなきもち？</span
        >
        <textarea
          id="box2"
          rows={4}
          maxlength={500}
          aria-describedby="box2-hint"
          value={kidsStore.data.box2}
          oninput={(e) => handleFieldInput('box2', e.currentTarget.value)}
          placeholder="れい：2年生の クラスがえで なかよしの子と べつになって、4月の きゅうしょくを ひとりで たべて さびしかった"
          class="w-full rounded-xl border-2 border-[#2563EB] bg-white p-3 text-base leading-relaxed text-[#1F2937]"
        ></textarea>
      </div>

      <div class="min-w-0 rounded-2xl border-2 border-[#64748B] bg-[#F8FAFC] p-3.5">
        <span
          class="mb-1.5 inline-block rounded-full bg-[#34D399] px-3 py-0.5 text-[12.5px] font-bold text-[#1F2937]"
        >
          はこ③ だから 思ったこと
        </span>
        <label for="box3" class="mb-1 block text-[15.5px] font-bold text-[#1F2937]">
          しゅじんこうとの ちがい・あしたから やってみたいこと
        </label>
        <span id="box3-hint" class="mb-2 block text-[13px] text-[#4B5563]"
          >小さな こうどうを 1つ かこう</span
        >
        <textarea
          id="box3"
          rows={4}
          maxlength={500}
          aria-describedby="box3-hint"
          value={kidsStore.data.box3}
          oninput={(e) => handleFieldInput('box3', e.currentTarget.value)}
          placeholder="れい：しゅじんこうは 3日目に じぶんから 話しかけたけど、ぼくは まっていただけだった。あしたは じぶんから あいさつしてみる"
          class="w-full rounded-xl border-2 border-[#64748B] bg-white p-3 text-base leading-relaxed text-[#1F2937]"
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
        <span aria-hidden="true">✨</span> 4つの だんらく
        <ruby>設計図<rp>(</rp><rt aria-hidden="true">せっけいず</rt><rp>)</rp></ruby>を つくる！
      </button>
      <button
        type="button"
        data-testid="kids-clear-btn"
        onclick={() => {
          showClearModal = true;
        }}
        class="min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#64748B] bg-[#E2E8F0] px-5 py-3 text-[15.5px] font-bold text-[#1F2937] hover:bg-[#CBD5E1]"
      >
        ぜんぶ けす
      </button>
    </div>
  </div>

  {#if showBlueprint}
    <BlueprintPreview
      model={blueprintModel}
      {copyStatus}
      {fallbackCopyText}
      onCopy={handleCopyBlueprint}
      onBindRoot={(el) => {
        blueprintEl = el;
      }}
    />
  {/if}

  <ClearConfirmDialog
    open={showClearModal}
    onConfirm={confirmClearAll}
    onClose={() => {
      showClearModal = false;
    }}
  />
</div>
