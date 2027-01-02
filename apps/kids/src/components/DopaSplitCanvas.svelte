<script lang="ts">
  import { dopaStore, setSplitMode, type SplitMode } from '../lib/dopa-effects.svelte';

  interface SplashParticle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    color: string;
    life: number;
    maxLife: number;
  }

  interface Coin {
    lane: number;
    z: number;
    hit: boolean;
  }

  interface SlimeOrb {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    color: string;
    wobble: number;
  }

  interface Ball {
    x: number;
    y: number;
    vx: number;
    vy: number;
    color: string;
  }

  interface Brick {
    x: number;
    y: number;
    w: number;
    h: number;
    color: string;
    alive: boolean;
  }

  const NEON_COLORS = ['#22D3EE', '#E879F9', '#A3E635', '#FACC15', '#FB7185', '#60A5FA'] as const;

  let containerEl = $state<HTMLDivElement>();
  let canvasEl = $state<HTMLCanvasElement>();
  let rafId: number | null = null;
  let lastImpactId = 0;

  // 共通エフェクト状態
  let tick = 0;
  let turbo = 0;
  let runnerLane = 1;
  let runnerJump = 0;
  let runnerScore = 0;
  let coins: Coin[] = [];
  let splashes: SplashParticle[] = [];
  let orbs: SlimeOrb[] = [];
  let balls: Ball[] = [];
  let bricks: Brick[] = [];
  let paddleX = 0.5;
  let laserFlash = 0;

  function pickColor(idx: number): string {
    return NEON_COLORS[Math.abs(idx) % NEON_COLORS.length] ?? '#22D3EE';
  }

  function addSplash(x: number, y: number, count: number, color?: string): void {
    for (let i = 0; i < count; i += 1) {
      if (splashes.length > 90) {
        splashes.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.8 + Math.random() * 4.5;
      splashes.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        r: 2.5 + Math.random() * 4,
        color: color ?? pickColor(i + Math.floor(tick)),
        life: 0,
        maxLife: 24 + Math.random() * 18,
      });
    }
  }

  function resetCoins(): void {
    coins = Array.from({ length: 10 }, (_, idx) => ({
      lane: idx % 3,
      z: (idx + 1) * 0.11,
      hit: false,
    }));
  }

  function resetOrbs(w: number, h: number): void {
    orbs = Array.from({ length: 11 }, (_, idx) => ({
      x: 24 + Math.random() * Math.max(40, w - 48),
      y: 24 + Math.random() * Math.max(40, h - 56),
      vx: (Math.random() - 0.5) * 3.4,
      vy: (Math.random() - 0.5) * 3.0,
      r: 14 + Math.random() * 16,
      color: pickColor(idx),
      wobble: Math.random() * Math.PI * 2,
    }));
  }

  function resetBricks(w: number): void {
    const cols = 6;
    const rows = 4;
    const pad = 6;
    const brickW = Math.max(18, (w - pad * (cols + 1)) / cols);
    const brickH = 16;
    bricks = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        bricks.push({
          x: pad + c * (brickW + pad),
          y: 20 + r * (brickH + pad),
          w: brickW,
          h: brickH,
          color: pickColor(r + c),
          alive: true,
        });
      }
    }
  }

  function resetBalls(w: number, h: number): void {
    balls = [
      { x: w * 0.35, y: h * 0.68, vx: 3.1, vy: -3.6, color: '#22D3EE' },
      { x: w * 0.65, y: h * 0.62, vx: -2.8, vy: -3.4, color: '#E879F9' },
    ];
  }

  function triggerVisualBoost(): void {
    const w = canvasEl?.width ?? 320;
    const h = canvasEl?.height ?? 200;
    turbo = Math.min(1.8, turbo + 0.9);
    if (dopaStore.splitMode === 'runner') {
      runnerJump = 1;
      runnerLane = (runnerLane + 1 + Math.floor(Math.random() * 2)) % 3;
      runnerScore += 100;
      addSplash(w * 0.5, h * 0.72, 16, '#FACC15');
    } else if (dopaStore.splitMode === 'slime') {
      const target = orbs[Math.floor(Math.random() * orbs.length)];
      if (target) {
        addSplash(target.x, target.y, 18, target.color);
        target.x = 24 + Math.random() * Math.max(40, w - 48);
        target.y = 24 + Math.random() * Math.max(40, h - 56);
        target.color = pickColor(Math.floor(tick));
      } else {
        addSplash(w * 0.5, h * 0.5, 16);
      }
    } else {
      laserFlash = 14;
      if (balls.length < 7) {
        balls.push({
          x: paddleX * w,
          y: h - 30,
          vx: (Math.random() - 0.5) * 6.5 || 3.2,
          vy: -4.2,
          color: pickColor(balls.length + Math.floor(tick)),
        });
      }
      addSplash(paddleX * w, h - 24, 14, '#A3E635');
    }
  }

  function drawSplashes(ctx: CanvasRenderingContext2D): void {
    const next: SplashParticle[] = [];
    for (const s of splashes) {
      s.life += 1;
      if (s.life >= s.maxLife) {
        continue;
      }
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.14;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      next.push(s);
    }
    splashes = next;
  }

  function drawRunner(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const fever = dopaStore.feverActive;
    const speed = (0.012 + turbo * 0.018) * (fever ? 1.8 : 1);
    const horizonY = h * 0.3;

    // 背景グラデーション
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, fever ? '#3B0764' : '#0B1026');
    bg.addColorStop(1, '#11193A');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 疑似3D線路
    const topLeft = w * 0.38;
    const topRight = w * 0.62;
    const botLeft = w * 0.02;
    const botRight = w * 0.98;
    ctx.strokeStyle = fever ? pickColor(Math.floor(tick * 0.25)) : '#22D3EE';
    ctx.lineWidth = 2.5;
    for (let i = 0; i <= 3; i += 1) {
      const t = i / 3;
      ctx.beginPath();
      ctx.moveTo(topLeft + (topRight - topLeft) * t, horizonY);
      ctx.lineTo(botLeft + (botRight - botLeft) * t, h);
      ctx.stroke();
    }

    // 枕木スクロール
    const offset = (tick * speed * 10) % 1;
    for (let i = 0; i < 8; i += 1) {
      const p = (i + offset) / 8;
      const depth = p * p;
      const y = horizonY + (h - horizonY) * depth;
      const x1 = topLeft + (botLeft - topLeft) * depth;
      const x2 = topRight + (botRight - topRight) * depth;
      ctx.globalAlpha = 0.3 + depth * 0.5;
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.lineTo(x2, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // コイン移動＆回収
    for (const coin of coins) {
      coin.z += speed;
      if (coin.z > 1.05) {
        coin.z = 0.04;
        coin.lane = Math.floor(Math.random() * 3);
        coin.hit = false;
      }
      const d = coin.z * coin.z;
      const laneT = (coin.lane + 0.5) / 3;
      const lxTop = topLeft + (topRight - topLeft) * laneT;
      const lxBot = botLeft + (botRight - botLeft) * laneT;
      const cx = lxTop + (lxBot - lxTop) * d;
      const cy = horizonY + (h - horizonY) * d;
      if (!coin.hit && coin.z > 0.78 && coin.z < 0.96 && coin.lane === runnerLane) {
        coin.hit = true;
        runnerScore += fever ? 20 : 10;
        addSplash(cx, cy, 8, '#FACC15');
      }
      if (!coin.hit) {
        const cr = 4 + d * 10;
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // ランナー本体（ジャンプ＋ターボ炎）
    if (tick % 48 === 0 && Math.random() < 0.55) {
      runnerLane = (runnerLane + 1) % 3;
    }
    const rLaneT = (runnerLane + 0.5) / 3;
    const rxTop = topLeft + (topRight - topLeft) * rLaneT;
    const rxBot = botLeft + (botRight - botLeft) * rLaneT;
    const rx = rxTop + (rxBot - rxTop) * 0.84;
    const jumpArc = Math.sin(runnerJump * Math.PI) * 34;
    const ry = h * 0.8 - jumpArc;

    // 炎オーラ
    if (turbo > 0.2 || fever) {
      ctx.fillStyle = fever ? '#E879F9' : '#FB7185';
      ctx.beginPath();
      ctx.arc(rx, ry + 14, 10 + Math.sin(tick * 0.9) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.roundRect(rx - 13, ry - 20, 26, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(rx, ry - 28, 10, 0, Math.PI * 2);
    ctx.fill();

    // ミニHUD
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`RUN ${runnerScore}`, 10, 22);
    if (fever) {
      ctx.fillStyle = '#E879F9';
      ctx.fillText('TURBO x2!!', w - 84, 22);
    }
  }

  function drawSlime(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const fever = dopaStore.feverActive;
    ctx.fillStyle = '#0B1026';
    ctx.fillRect(0, 0, w, h);

    // ぷるぷるスライム波
    const waveY = h * 0.72;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 12) {
      const y = waveY + Math.sin(x * 0.04 + tick * 0.14) * (10 + turbo * 10);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = fever ? '#E879F9' : '#22D3EE';
    ctx.globalAlpha = 0.28;
    ctx.fill();
    ctx.globalAlpha = 1;

    // ぷにぷに玉
    for (const orb of orbs) {
      orb.wobble += 0.12 + turbo * 0.08;
      orb.x += orb.vx * (1 + turbo * 0.7);
      orb.y += orb.vy * (1 + turbo * 0.7);
      if (orb.x < orb.r || orb.x > w - orb.r) orb.vx *= -1;
      if (orb.y < orb.r || orb.y > h - orb.r) orb.vy *= -1;
      const sx = 1 + Math.sin(orb.wobble) * 0.12;
      const sy = 1 - Math.sin(orb.wobble) * 0.12;
      ctx.save();
      ctx.translate(orb.x, orb.y);
      ctx.scale(sx, sy);
      ctx.fillStyle = orb.color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(0, 0, orb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(-orb.r * 0.28, -orb.r * 0.28, orb.r * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#A3E635';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('SLIME POP!', 10, 22);
  }

  function drawBreakout(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = '#0B1026';
    ctx.fillRect(0, 0, w, h);

    if (bricks.every((b) => !b.alive)) {
      resetBricks(w);
    }
    for (const b of bricks) {
      if (!b.alive) continue;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, b.w, b.h);
    }

    // レーザー演出
    if (laserFlash > 0) {
      laserFlash -= 1;
      const lx = paddleX * w;
      ctx.strokeStyle = '#A3E635';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(lx, h - 22);
      ctx.lineTo(lx, 0);
      ctx.stroke();
      for (const b of bricks) {
        if (b.alive && lx >= b.x && lx <= b.x + b.w) {
          b.alive = false;
          addSplash(b.x + b.w / 2, b.y + b.h / 2, 6, b.color);
        }
      }
    }

    // ボール＆パドル自動追従
    const leadBall = balls[0];
    if (leadBall) {
      paddleX += (leadBall.x / Math.max(1, w) - paddleX) * 0.16;
    }
    paddleX = Math.max(0.14, Math.min(0.86, paddleX));
    const pw = 74;
    const px = paddleX * w - pw / 2;
    const py = h - 20;
    ctx.fillStyle = dopaStore.feverActive ? '#FACC15' : '#22D3EE';
    ctx.beginPath();
    ctx.roundRect(px, py, pw, 10, 5);
    ctx.fill();

    for (const ball of balls) {
      const mul = 1 + turbo * 0.45 + (dopaStore.feverActive ? 0.35 : 0);
      ball.x += ball.vx * mul;
      ball.y += ball.vy * mul;
      if (ball.x < 7 || ball.x > w - 7) ball.vx *= -1;
      if (ball.y < 7) ball.vy *= -1;
      if (ball.y >= py - 6 && ball.y <= py + 10 && ball.x >= px - 4 && ball.x <= px + pw + 4) {
        ball.vy = -Math.abs(ball.vy);
        addSplash(ball.x, py, 5, ball.color);
      }
      if (ball.y > h + 8) {
        ball.x = paddleX * w;
        ball.y = py - 12;
        ball.vy = -Math.abs(ball.vy);
      }
      for (const b of bricks) {
        if (
          b.alive &&
          ball.x >= b.x - 5 &&
          ball.x <= b.x + b.w + 5 &&
          ball.y >= b.y - 5 &&
          ball.y <= b.y + b.h + 5
        ) {
          b.alive = false;
          ball.vy *= -1;
          addSplash(b.x + b.w / 2, b.y + b.h / 2, 7, b.color);
          break;
        }
      }
      ctx.fillStyle = ball.color;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function frame(): void {
    const canvas = canvasEl;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      rafId = null;
      return;
    }
    tick += 1;
    turbo = Math.max(0, turbo * 0.94);
    runnerJump = Math.max(0, runnerJump - 0.045);

    if (dopaStore.splitMode === 'runner') {
      drawRunner(ctx, canvas.width, canvas.height);
    } else if (dopaStore.splitMode === 'slime') {
      drawSlime(ctx, canvas.width, canvas.height);
    } else {
      drawBreakout(ctx, canvas.width, canvas.height);
    }
    drawSplashes(ctx);

    rafId = window.requestAnimationFrame(frame);
  }

  function resize(): void {
    if (!canvasEl || !containerEl) {
      return;
    }
    const width = Math.max(240, Math.floor(containerEl.clientWidth));
    const height = window.innerWidth >= 1024 ? 420 : 190;
    if (canvasEl.width !== width || canvasEl.height !== height) {
      canvasEl.width = width;
      canvasEl.height = height;
      resetOrbs(width, height);
      resetBricks(width);
      resetBalls(width, height);
    }
  }

  $effect(() => {
    if (!dopaStore.dopaEnabled) {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      return;
    }
    resetCoins();
    resize();
    window.addEventListener('resize', resize);
    if (rafId === null) {
      rafId = window.requestAnimationFrame(frame);
    }
    return () => {
      window.removeEventListener('resize', resize);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
  });

  $effect(() => {
    const impact = dopaStore.lastImpact;
    if (impact && impact.id !== lastImpactId && dopaStore.dopaEnabled) {
      lastImpactId = impact.id;
      triggerVisualBoost();
    }
  });

  function modeBtnClass(mode: SplitMode): string {
    const active = dopaStore.splitMode === mode;
    return active
      ? 'border-[#22D3EE] bg-[#22D3EE] text-[#0B1026]'
      : 'border-[#475569] bg-[#1E293B] text-[#E2E8F0] hover:bg-[#334155]';
  }
</script>

{#if dopaStore.dopaEnabled}
  <aside
    aria-label="ドパガキ スプリット画面"
    class={`no-print overflow-hidden rounded-2xl border-2 bg-[#0B1026] shadow-xl ${
      dopaStore.feverActive ? 'dopa-rainbow-border border-[#FACC15]' : 'border-[#22D3EE]'
    }`}
  >
    <div class="flex flex-wrap items-center justify-between gap-1.5 border-b border-[#1E293B] p-2">
      <button
        type="button"
        data-testid="dopa-bg-runner"
        aria-pressed={dopaStore.splitMode === 'runner'}
        onclick={() => setSplitMode('runner')}
        class={`min-h-[44px] flex-1 cursor-pointer rounded-xl border-2 px-2 py-1 text-[12.5px] font-bold ${modeBtnClass('runner')}`}
      >
        🏃 ランナー
      </button>
      <button
        type="button"
        data-testid="dopa-bg-slime"
        aria-pressed={dopaStore.splitMode === 'slime'}
        onclick={() => setSplitMode('slime')}
        class={`min-h-[44px] flex-1 cursor-pointer rounded-xl border-2 px-2 py-1 text-[12.5px] font-bold ${modeBtnClass('slime')}`}
      >
        🫧 スライム
      </button>
      <button
        type="button"
        data-testid="dopa-bg-breakout"
        aria-pressed={dopaStore.splitMode === 'breakout'}
        onclick={() => setSplitMode('breakout')}
        class={`min-h-[44px] flex-1 cursor-pointer rounded-xl border-2 px-2 py-1 text-[12.5px] font-bold ${modeBtnClass('breakout')}`}
      >
        🧱 ブロック
      </button>
    </div>

    <div bind:this={containerEl} class="relative w-full">
      <canvas
        bind:this={canvasEl}
        data-testid="dopa-split-canvas"
        aria-hidden="true"
        onclick={triggerVisualBoost}
        class="block h-[190px] w-full cursor-pointer lg:h-[420px]"
      ></canvas>
      <p
        class="pointer-events-none absolute right-2 bottom-2 m-0 rounded-full bg-black/65 px-2.5 py-0.5 text-[11px] font-bold text-[#FACC15]"
      >
        打つ＆タップで ばくそう！
      </p>
    </div>
  </aside>
{/if}
