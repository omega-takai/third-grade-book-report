<script lang="ts">
  import { dopaStore } from '../lib/dopa-effects.svelte';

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

  const COLORS = ['#FF8A3D', '#38BDF8', '#34D399', '#FBBF24', '#FB7185', '#A78BFA'] as const;
  const MAX_PARTICLES = 180;

  let canvasEl = $state<HTMLCanvasElement>();
  let particles: Particle[] = [];
  let rafId: number | null = null;
  let lastBurstId = 0;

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
    const width = canvas.width;
    const height = canvas.height;
    const originX = width * xRatio;
    const originY = height * yRatio;

    for (let i = 0; i < count; i += 1) {
      if (particles.length >= MAX_PARTICLES) {
        particles.shift();
      }
      const angle =
        kind === 'confetti'
          ? -Math.PI / 2 + (Math.random() - 0.5) * 1.9
          : Math.random() * Math.PI * 2;
      const speed = kind === 'confetti' ? 3 + Math.random() * 6 : 2 + Math.random() * 5;
      const color = COLORS[i % COLORS.length] ?? '#FF8A3D';
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (kind === 'confetti' ? 2 : 1),
        size: kind === 'confetti' ? 6 + Math.random() * 5 : 4 + Math.random() * 4,
        color,
        life: 0,
        maxLife: kind === 'confetti' ? 75 + Math.random() * 35 : 32 + Math.random() * 20,
        gravity: kind === 'confetti' ? 0.14 : 0.18,
        shape: kind === 'confetti' ? 'rect' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
      });
    }

    if (rafId === null) {
      rafId = window.requestAnimationFrame(drawFrame);
    }
  }

  function drawFrame(): void {
    const canvas = canvasEl;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      rafId = null;
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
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
    if (particles.length > 0) {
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

  function cutInClass(tone: 'spark' | 'combo' | 'bonus' | 'celebrate'): string {
    if (tone === 'celebrate') {
      return 'border-[#C2410C] bg-[#FEF08A] text-[#1F2937]';
    }
    if (tone === 'bonus') {
      return 'border-[#059669] bg-[#ECFDF5] text-[#065F46]';
    }
    if (tone === 'combo') {
      return 'border-[#1D4ED8] bg-[#DBEAFE] text-[#1E3A8A]';
    }
    return 'border-[#C2410C] bg-[#FFEDD5] text-[#9A3412]';
  }
</script>

<div class="no-print pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
  <canvas bind:this={canvasEl} class="block h-full w-full"></canvas>
</div>

<div
  class="no-print pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-3"
  role="status"
  aria-live="polite"
>
  {#if dopaStore.cutIn && dopaStore.dopaEnabled}
    {#key dopaStore.cutIn.id}
      <div
        data-testid="dopa-cutin"
        class={`dopa-cutin-pop max-w-[92vw] rounded-2xl border-[3px] px-5 py-2.5 text-center shadow-lg ${cutInClass(dopaStore.cutIn.tone)}`}
      >
        <p class="m-0 text-[17px] font-bold">{dopaStore.cutIn.headline}</p>
        <p class="m-0 mt-0.5 text-[13px] font-bold text-[#1F2937]">{dopaStore.cutIn.subtext}</p>
      </div>
    {/key}
  {/if}
</div>
