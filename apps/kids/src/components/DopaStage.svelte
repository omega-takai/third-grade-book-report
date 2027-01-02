<script lang="ts">
  import { dopaStore } from '../lib/dopa-effects.svelte';
  import { getRarityBadgeText } from '../lib/dopa-gacha';

  interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    color: string;
    life: number;
    maxLife: number;
    gravity: number;
    shape: 'circle' | 'rect';
    rotation: number;
    vRot: number;
  }

  interface FloatingText {
    x: number;
    y: number;
    vy: number;
    label: string;
    color: string;
    size: number;
    life: number;
    maxLife: number;
  }

  const COLORS = ['#22D3EE', '#E879F9', '#A3E635', '#FACC15', '#FB7185', '#FF8A3D'] as const;
  const MAX_PARTICLES = 200;

  let canvasEl = $state<HTMLCanvasElement>();
  let particles: Particle[] = [];
  let floats: FloatingText[] = [];
  let rafId: number | null = null;
  let lastBurstId = 0;
  let lastImpactId = 0;
  let speedTick = 0;

  function ensureLoop(): void {
    if (rafId === null) {
      rafId = window.requestAnimationFrame(drawFrame);
    }
  }

  function spawnBurst(
    kind: 'spark' | 'confetti',
    count: number,
    xRatio: number,
    yRatio: number
  ): void {
    const canvas = canvasEl;
    if (!canvas) {
      return;
    }
    const originX = canvas.width * xRatio;
    const originY = canvas.height * yRatio;

    for (let i = 0; i < count; i += 1) {
      if (particles.length >= MAX_PARTICLES) {
        particles.shift();
      }
      const angle =
        kind === 'confetti'
          ? -Math.PI / 2 + (Math.random() - 0.5) * 2.0
          : Math.random() * Math.PI * 2;
      const speed = kind === 'confetti' ? 3.5 + Math.random() * 6.5 : 2.5 + Math.random() * 5.5;
      const color = COLORS[i % COLORS.length] ?? '#22D3EE';
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (kind === 'confetti' ? 2.2 : 1),
        size: kind === 'confetti' ? 7 + Math.random() * 5 : 4 + Math.random() * 4,
        color,
        life: 0,
        maxLife: kind === 'confetti' ? 75 + Math.random() * 35 : 34 + Math.random() * 20,
        gravity: kind === 'confetti' ? 0.14 : 0.18,
        shape: kind === 'confetti' ? 'rect' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.28,
      });
    }
    ensureLoop();
  }

  function spawnFloat(label: string, isCritical: boolean): void {
    const canvas = canvasEl;
    if (!canvas) {
      return;
    }
    floats.push({
      x: canvas.width * (0.28 + Math.random() * 0.44),
      y: canvas.height * (0.36 + Math.random() * 0.16),
      vy: isCritical ? -2.8 : -2.0,
      label,
      color: isCritical ? '#FACC15' : '#22D3EE',
      size: isCritical ? 30 : 22,
      life: 0,
      maxLife: isCritical ? 48 : 34,
    });
    ensureLoop();
  }

  function drawSpeedLines(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    speedTick += 1;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const radius = Math.hypot(cx, cy);
    const lines = 22;
    ctx.save();
    for (let i = 0; i < lines; i += 1) {
      const angle = (i / lines) * Math.PI * 2 + speedTick * 0.04;
      const inner = radius * (0.58 + ((i * 7 + speedTick) % 10) * 0.02);
      ctx.strokeStyle = COLORS[(i + Math.floor(speedTick * 0.2)) % COLORS.length] ?? '#FACC15';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFrame(): void {
    const canvas = canvasEl;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      rafId = null;
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (dopaStore.feverActive && dopaStore.dopaEnabled) {
      drawSpeedLines(ctx, canvas.width, canvas.height);
    }

    const nextParticles: Particle[] = [];
    for (const p of particles) {
      p.life += 1;
      if (p.life >= p.maxLife) {
        continue;
      }
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.rotation += p.vRot;
      const alpha = Math.max(0, 1 - p.life / p.maxLife);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, (p.size * 2) / 3);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      nextParticles.push(p);
    }
    particles = nextParticles;

    const nextFloats: FloatingText[] = [];
    for (const f of floats) {
      f.life += 1;
      if (f.life >= f.maxLife) {
        continue;
      }
      f.y += f.vy;
      f.vy *= 0.96;
      const alpha = Math.max(0, 1 - f.life / f.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${f.size}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#0B1026';
      ctx.strokeText(f.label, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.label, f.x, f.y);
      ctx.restore();
      nextFloats.push(f);
    }
    floats = nextFloats;

    if (
      particles.length > 0 ||
      floats.length > 0 ||
      (dopaStore.feverActive && dopaStore.dopaEnabled)
    ) {
      rafId = window.requestAnimationFrame(drawFrame);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      rafId = null;
    }
  }

  function resizeCanvas(): void {
    if (!canvasEl || typeof window === 'undefined') {
      return;
    }
    canvasEl.width = window.innerWidth;
    canvasEl.height = window.innerHeight;
  }

  $effect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
  });

  $effect(() => {
    const burst = dopaStore.lastBurst;
    if (burst && burst.id !== lastBurstId && dopaStore.dopaEnabled) {
      lastBurstId = burst.id;
      spawnBurst(burst.kind, burst.count, burst.xRatio, burst.yRatio);
    }
  });

  $effect(() => {
    const impact = dopaStore.lastImpact;
    if (impact && impact.id !== lastImpactId && dopaStore.dopaEnabled) {
      lastImpactId = impact.id;
      spawnFloat(impact.label, impact.isCritical);
    }
  });

  $effect(() => {
    if (dopaStore.feverActive && dopaStore.dopaEnabled) {
      ensureLoop();
    }
  });

  function cutInClass(tone: 'spark' | 'combo' | 'bonus' | 'celebrate'): string {
    if (tone === 'celebrate') {
      return 'border-[#FACC15] bg-[#1E1B4B] text-[#FEF08A]';
    }
    if (tone === 'bonus') {
      return 'border-[#A3E635] bg-[#064E3B] text-[#ECFDF5]';
    }
    if (tone === 'combo') {
      return 'border-[#22D3EE] bg-[#0C4A6E] text-[#E0F2FE]';
    }
    return 'border-[#E879F9] bg-[#3B0764] text-[#FDF4FF]';
  }

  function gachaToastClass(rarity: 'N' | 'R' | 'SR' | 'SSR'): string {
    if (rarity === 'SSR') return 'dopa-rainbow-border border-[#FACC15] bg-[#1E1B4B] text-[#FEF08A]';
    if (rarity === 'SR') return 'border-[#E879F9] bg-[#3B0764] text-[#FAE8FF]';
    if (rarity === 'R') return 'border-[#22D3EE] bg-[#0C4A6E] text-[#E0F2FE]';
    return 'border-[#94A3B8] bg-[#1E293B] text-[#F1F5F9]';
  }
</script>

<div class="no-print pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
  <canvas bind:this={canvasEl} class="block h-full w-full"></canvas>
</div>

{#if dopaStore.feverActive && dopaStore.dopaEnabled}
  <div
    data-testid="dopa-fever-banner"
    class="no-print pointer-events-none fixed inset-x-0 top-1 z-50 flex justify-center px-3"
  >
    <p
      class="dopa-rainbow-border m-0 rounded-full border-2 bg-[#0B1026]/95 px-5 py-1 text-[15px] font-black tracking-wider text-[#FACC15] shadow-lg"
    >
      🔥 FEVER TIME!! パワー2ばい!! 🔥
    </p>
  </div>
{/if}

<div
  class="no-print pointer-events-none fixed inset-x-0 top-10 z-50 flex justify-center px-3"
  role="status"
  aria-live="polite"
>
  {#if dopaStore.cutIn && dopaStore.dopaEnabled}
    {#key dopaStore.cutIn.id}
      <div
        data-testid="dopa-cutin"
        class={`dopa-cutin-pop max-w-[92vw] rounded-2xl border-[3px] px-5 py-2 text-center shadow-2xl ${cutInClass(dopaStore.cutIn.tone)}`}
      >
        <p class="m-0 text-[17px] font-black">{dopaStore.cutIn.headline}</p>
        <p class="m-0 mt-0.5 text-[12.5px] font-bold opacity-95">{dopaStore.cutIn.subtext}</p>
      </div>
    {/key}
  {/if}
</div>

<div
  class="no-print pointer-events-none fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-3"
>
  {#if dopaStore.lastGachaResult && dopaStore.dopaEnabled}
    {#key dopaStore.lastGachaResult.id}
      {@const res = dopaStore.lastGachaResult}
      <div
        data-testid="dopa-gacha-toast"
        class={`dopa-gacha-pop max-w-[92vw] rounded-2xl border-[3px] px-5 py-3 text-center shadow-2xl ${gachaToastClass(res.card.rarity)}`}
      >
        <p class="m-0 text-[12px] font-black tracking-wider">
          🎰 ガチャ GET! {getRarityBadgeText(res.card.rarity)}
          {res.isDuplicate ? `（Lv.${res.count}）` : '（NEW!）'}
        </p>
        <p class="m-0 mt-0.5 text-[17px] font-black">
          <span aria-hidden="true">{res.card.emoji}</span>
          {res.card.name}
        </p>
        <p class="m-0 mt-0.5 text-[12px] font-bold opacity-95">{res.card.tip}</p>
      </div>
    {/key}
  {/if}
</div>
