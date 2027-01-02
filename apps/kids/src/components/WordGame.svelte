<script lang="ts">
  import { pickNonRepeatingIndex } from '@bookreport/shared';
  import { WORD_CHALLENGES } from '../data/challenges';
  import { triggerChallengeRoll } from '../lib/dopa-effects.svelte';

  let currentIndex = $state<number | null>(null);
  let lastClickAt = 0;

  const challengeText = $derived.by(() => {
    if (currentIndex === null) {
      return 'ボタンを おして おだいを だそう！';
    }
    const item = WORD_CHALLENGES[currentIndex];
    if (!item) {
      return 'ボタンを おして おだいを だそう！';
    }
    return `おだい：「${item.prompt}」について、「たのしかった」を つかわずに 30びょう 話してみよう！`;
  });

  function handleNextChallenge(): void {
    const now = Date.now();
    if (now - lastClickAt < 300) {
      return;
    }
    lastClickAt = now;
    currentIndex = pickNonRepeatingIndex(WORD_CHALLENGES.length, currentIndex);
    triggerChallengeRoll();
  }
</script>

<div class="min-w-0">
  <div
    data-testid="challenge-output"
    aria-live="polite"
    class="mb-3 min-h-[56px] rounded-xl border border-dashed border-[#DB2777] bg-white px-3.5 py-2.5 text-[15px] font-bold text-[#9D174D]"
  >
    {challengeText}
  </div>
  <button
    type="button"
    data-testid="challenge-btn"
    onclick={handleNextChallenge}
    class="kids-cta min-h-[44px] min-w-[44px] cursor-pointer rounded-full border-2 border-[#C2410C] px-5 py-2.5 text-[15px] font-bold transition-transform hover:-translate-y-0.5"
  >
    <span aria-hidden="true">🎲</span> お<ruby
      >題<rp>(</rp><rt aria-hidden="true">だい</rt><rp>)</rp></ruby
    >を だす
  </button>
</div>
