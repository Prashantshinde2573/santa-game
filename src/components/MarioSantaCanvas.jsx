import { useEffect, useRef } from 'react';
import {
  createInitialBlocks,
  createInitialCoins,
  createInitialEnemies,
  FLAGPOLE,
  GROUND_SEGMENTS,
  GROUND_Y,
  PHYSICS,
  PIPES,
  VIRTUAL_HEIGHT,
  WORLD_WIDTH,
} from '../game/levelData';
import { soundEngine } from '../audio/soundEngine';

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export default function MarioSantaCanvas({
  phase,
  runId,
  giftCount = 4,
  touchControlsRef,
  onGiftCollected,
  onStatsChange,
  onMissingGiftsHint,
  onLevelComplete,
}) {
  const canvasRef = useRef(null);
  const phaseRef = useRef(phase);
  const callbacksRef = useRef({
    onGiftCollected,
    onStatsChange,
    onMissingGiftsHint,
    onLevelComplete,
  });

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    callbacksRef.current = {
      onGiftCollected,
      onStatsChange,
      onMissingGiftsHint,
      onLevelComplete,
    };
  }, [onGiftCollected, onStatsChange, onMissingGiftsHint, onLevelComplete]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Mutable world state (reset cleanly whenever runId changes)
    const state = {
      player: {
        x: 90,
        y: GROUND_Y - 46,
        w: 34,
        h: 46,
        vx: 0,
        vy: 0,
        facing: 1,
        onGround: false,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        invulnTimer: 0,
        runCycle: 0,
        safeX: 90,
        safeY: GROUND_Y - 46,
      },
      blocks: createInitialBlocks(),
      coins: createInitialCoins(),
      enemies: createInitialEnemies(),
      giftsCollected: Array.from({ length: giftCount }, () => false),
      coinCount: 0,
      score: 0,
      camX: 0,
      particles: [],
      popups: [], // Popping coins, gifts, floating texts
      flagSequence: {
        active: false,
        timer: 0,
        flagY: FLAGPOLE.baseY - FLAGPOLE.height + 24,
      },
      hintCooldown: 0,
    };

    const snowFlakes = Array.from({ length: 85 }, () => ({
      x: Math.random() * 1400,
      y: Math.random() * VIRTUAL_HEIGHT,
      r: 1.5 + Math.random() * 2.5,
      vy: 26 + Math.random() * 44,
      drift: Math.random() * Math.PI * 2,
    }));

    const keys = { left: false, right: false, jumpHeld: false };
    let prevTouchJump = false;

    function triggerJumpBuffer() {
      state.player.jumpBufferTimer = PHYSICS.jumpBuffer;
    }

    function handleKeyDown(e) {
      if (phaseRef.current !== 'playing') return;
      if (['ArrowLeft', 'KeyA'].includes(e.code)) keys.left = true;
      if (['ArrowRight', 'KeyD'].includes(e.code)) keys.right = true;
      if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) {
        e.preventDefault();
        if (!keys.jumpHeld) triggerJumpBuffer();
        keys.jumpHeld = true;
      }
    }

    function handleKeyUp(e) {
      if (['ArrowLeft', 'KeyA'].includes(e.code)) keys.left = false;
      if (['ArrowRight', 'KeyD'].includes(e.code)) keys.right = false;
      if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) {
        keys.jumpHeld = false;
        if (state.player.vy < PHYSICS.minJumpVelocity) {
          state.player.vy = PHYSICS.minJumpVelocity;
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    function resizeCanvas() {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(parent.clientWidth * dpr);
      canvas.height = Math.floor(parent.clientHeight * dpr);
    }
    resizeCanvas();
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(canvas.parentElement);

    function spawnParticles(x, y, colors, count = 14) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 70 + Math.random() * 190;
        state.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 110,
          color: colors[i % colors.length],
          size: 3 + Math.random() * 4,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
        });
      }
    }

    function emitStats() {
      callbacksRef.current.onStatsChange?.({
        coins: state.coinCount,
        score: state.score,
      });
    }

    function getSolidRects() {
      const solids = [];
      GROUND_SEGMENTS.forEach((g) => {
        solids.push({ x: g.x, y: GROUND_Y, w: g.w, h: 120, isGround: true });
      });
      PIPES.forEach((p) => {
        solids.push({ x: p.x, y: GROUND_Y - p.h, w: p.w, h: p.h });
      });
      state.blocks.forEach((b) => {
        solids.push(b);
      });
      return solids;
    }

    function handleBlockHitFromBelow(block) {
      block.bumpY = -10;
      if (block.hit && block.kind !== 'brick') {
        soundEngine.playBlockBump();
        return;
      }

      if (block.kind === 'brick') {
        soundEngine.playBlockBump();
        spawnParticles(block.x + block.w / 2, block.y + 8, ['#D97706', '#FFFFFF'], 8);
        return;
      }

      block.hit = true;
      if (block.kind === 'coin_block') {
        soundEngine.playCoin();
        state.coinCount += 1;
        state.score += 100;
        emitStats();
        state.popups.push({
          x: block.x + block.w / 2,
          y: block.y - 8,
          vy: -190,
          kind: 'coin',
          life: 0,
          maxLife: 0.65,
        });
      } else if (block.kind === 'gift_block') {
        const gIdx = block.giftIndex;
        if (!state.giftsCollected[gIdx]) {
          state.giftsCollected[gIdx] = true;
          state.score += 500;
          emitStats();
          soundEngine.playPowerUpGift();
          spawnParticles(
            block.x + block.w / 2,
            block.y,
            ['#F5C542', '#C62828', '#FFFFFF', '#14532D'],
            24
          );
          state.popups.push({
            x: block.x + block.w / 2,
            y: block.y - 12,
            vy: -115,
            kind: 'gift',
            giftIndex: gIdx,
            life: 0,
            maxLife: 1.15,
          });
          callbacksRef.current.onGiftCollected?.(gIdx);
        }
      }
    }

    let lastTime = performance.now();
    let rafId = 0;

    function update(dt, elapsed) {
      // Update snow even on welcome/celebration
      snowFlakes.forEach((f) => {
        f.y += f.vy * dt;
        f.x += Math.sin(elapsed * 1.4 + f.drift) * 18 * dt;
        if (f.y > VIRTUAL_HEIGHT) {
          f.y = -6;
          f.x = Math.random() * 1400;
        }
      });

      // Block bounce recovery & popups
      state.blocks.forEach((b) => {
        if (b.bumpY < 0) {
          b.bumpY = Math.min(0, b.bumpY + 75 * dt);
        }
      });

      for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          state.particles.splice(i, 1);
          continue;
        }
        p.vy += 680 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      for (let i = state.popups.length - 1; i >= 0; i--) {
        const pop = state.popups[i];
        pop.life += dt;
        if (pop.life >= pop.maxLife) {
          state.popups.splice(i, 1);
          continue;
        }
        pop.y += pop.vy * dt;
        pop.vy += 180 * dt;
      }

      if (phaseRef.current !== 'playing') return;

      const p = state.player;
      state.hintCooldown = Math.max(0, state.hintCooldown - dt);

      // Flagpole Victory Sequence
      if (state.flagSequence.active) {
        state.flagSequence.timer += dt;
        const targetFlagY = FLAGPOLE.baseY - 36;
        state.flagSequence.flagY = Math.min(targetFlagY, state.flagSequence.flagY + 190 * dt);

        if (p.y + p.h < GROUND_Y) {
          p.y = Math.min(GROUND_Y - p.h, p.y + 195 * dt);
        } else {
          p.x = Math.min(FLAGPOLE.x + 110, p.x + 150 * dt);
          p.runCycle += dt * 10;
        }

        if (state.flagSequence.timer >= 1.55) {
          state.flagSequence.active = false;
          callbacksRef.current.onLevelComplete?.();
        }
        return;
      }

      // Combine keyboard + touch controls
      const tc = touchControlsRef?.current || { left: false, right: false, jump: false };
      if (tc.jump && !prevTouchJump) {
        triggerJumpBuffer();
      }
      if (!tc.jump && prevTouchJump && p.vy < PHYSICS.minJumpVelocity) {
        p.vy = PHYSICS.minJumpVelocity;
      }
      prevTouchJump = tc.jump;

      const moveLeft = keys.left || tc.left;
      const moveRight = keys.right || tc.right;

      if (moveLeft && !moveRight) {
        p.vx = Math.max(-PHYSICS.moveSpeed, p.vx - PHYSICS.accel * dt);
        p.facing = -1;
      } else if (moveRight && !moveLeft) {
        p.vx = Math.min(PHYSICS.moveSpeed, p.vx + PHYSICS.accel * dt);
        p.facing = 1;
      } else {
        if (p.vx > 0) p.vx = Math.max(0, p.vx - PHYSICS.friction * dt);
        if (p.vx < 0) p.vx = Math.min(0, p.vx + PHYSICS.friction * dt);
      }

      // Coyote & jump buffer
      p.coyoteTimer = p.onGround ? PHYSICS.coyoteTime : Math.max(0, p.coyoteTimer - dt);
      p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      p.invulnTimer = Math.max(0, p.invulnTimer - dt);

      if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
        p.vy = PHYSICS.jumpVelocity;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        soundEngine.playJump();
      }

      p.vy = Math.min(920, p.vy + PHYSICS.gravity * dt);

      const solids = getSolidRects();

      // Horizontal Move + Collision
      p.x += p.vx * dt;
      p.x = Math.max(12, Math.min(WORLD_WIDTH - p.w - 12, p.x));
      for (const s of solids) {
        if (rectsOverlap(p.x, p.y, p.w, p.h, s.x, s.y, s.w, s.h)) {
          if (p.vx > 0) p.x = s.x - p.w;
          else if (p.vx < 0) p.x = s.x + s.w;
          p.vx = 0;
        }
      }

      // Vertical Move + Collision
      p.y += p.vy * dt;
      p.onGround = false;
      for (const s of solids) {
        if (rectsOverlap(p.x, p.y, p.w, p.h, s.x, s.y, s.w, s.h)) {
          if (p.vy > 0) {
            p.y = s.y - p.h;
            p.vy = 0;
            p.onGround = true;
            if (s.isGround) {
              p.safeX = Math.max(60, p.x - 45);
              p.safeY = GROUND_Y - p.h;
            }
          } else if (p.vy < 0) {
            p.y = s.y + s.h;
            p.vy = 0;
            if (s.kind) {
              handleBlockHitFromBelow(s);
            }
          }
        }
      }

      if (p.onGround && Math.abs(p.vx) > 20) {
        p.runCycle += dt * (Math.abs(p.vx) * 0.052);
      }

      // Pit fall safety respawn (stress-free, keeps collected gifts!)
      if (p.y > VIRTUAL_HEIGHT + 40) {
        soundEngine.playHurt();
        p.x = p.safeX;
        p.y = p.safeY - 30;
        p.vx = 0;
        p.vy = 0;
        p.invulnTimer = 1.2;
      }

      // Coins collection
      state.coins.forEach((c) => {
        if (c.collected) return;
        if (rectsOverlap(p.x, p.y, p.w, p.h, c.x - 12, c.y - 12, 24, 24)) {
          c.collected = true;
          state.coinCount += 1;
          state.score += 50;
          emitStats();
          soundEngine.playCoin();
          spawnParticles(c.x, c.y, ['#F5C542', '#FFFFFF'], 8);
        }
      });

      // Enemies patrol + stomp / bump
      state.enemies.forEach((en) => {
        if (!en.alive) {
          en.squashTimer = Math.max(0, en.squashTimer - dt);
          return;
        }
        en.x += en.vx * dt;
        if (en.x <= en.minX) {
          en.x = en.minX;
          en.vx = Math.abs(en.vx);
        } else if (en.x + en.w >= en.maxX) {
          en.x = en.maxX - en.w;
          en.vx = -Math.abs(en.vx);
        }

        if (rectsOverlap(p.x, p.y, p.w, p.h, en.x, en.y, en.w, en.h)) {
          const isStomp = p.vy > 0 && p.y + p.h - p.vy * dt <= en.y + 16;
          if (isStomp) {
            en.alive = false;
            en.squashTimer = 0.45;
            p.vy = -440;
            state.score += 100;
            emitStats();
            soundEngine.playStomp();
            spawnParticles(en.x + en.w / 2, en.y + en.h / 2, ['#F5C542', '#FFFFFF'], 10);
          } else if (p.invulnTimer <= 0) {
            p.invulnTimer = 1.25;
            p.vy = -340;
            p.vx = p.x < en.x ? -210 : 210;
            soundEngine.playHurt();
          }
        }
      });

      // Goal Flagpole check
      if (p.x + p.w >= FLAGPOLE.x - 6) {
        const allCollected = state.giftsCollected.every(Boolean);
        if (allCollected) {
          state.flagSequence.active = true;
          state.flagSequence.timer = 0;
          p.x = FLAGPOLE.x - p.w + 8;
          p.vx = 0;
          p.vy = 0;
          p.facing = 1;
          soundEngine.playLevelClear();
        } else if (state.hintCooldown <= 0) {
          state.hintCooldown = 2.0;
          const remaining = state.giftsCollected.filter((g) => !g).length;
          callbacksRef.current.onMissingGiftsHint?.(remaining);
          p.x = FLAGPOLE.x - p.w - 14;
          p.vx = -160;
          soundEngine.playBlockBump();
        }
      }
    }

    function drawBackground(viewW, camX, elapsed) {
      // Crisp Winter Twilight Blue Sky so green pipes, red Santa & gold blocks pop!
      const skyGrad = ctx.createLinearGradient(0, 0, 0, VIRTUAL_HEIGHT);
      skyGrad.addColorStop(0, '#0B1528');
      skyGrad.addColorStop(0.6, '#183052');
      skyGrad.addColorStop(1, '#264B73');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, viewW, VIRTUAL_HEIGHT);

      // Moon
      const moonX = viewW * 0.82 - camX * 0.04;
      ctx.fillStyle = 'rgba(245, 197, 66, 0.16)';
      ctx.beginPath();
      ctx.arc(moonX, 92, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF7D6';
      ctx.beginPath();
      ctx.arc(moonX, 92, 34, 0, Math.PI * 2);
      ctx.fill();

      // Twinkling Stars
      for (let i = 0; i < 36; i++) {
        const sx = ((i * 173 - camX * 0.08) % (viewW + 100) + (viewW + 100)) % (viewW + 100) - 50;
        const sy = 28 + ((i * 67) % 190);
        const alpha = 0.4 + 0.55 * Math.sin(elapsed * 2.2 + i);
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, i % 3 === 0 ? 2.2 : 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Soft, muted distant Snow Hills (stay firmly in background)
      ctx.fillStyle = '#1B3654';
      for (let i = -1; i < 8; i++) {
        const hx = i * 320 - ((camX * 0.22) % 320);
        ctx.beginPath();
        ctx.moveTo(hx, GROUND_Y);
        ctx.quadraticCurveTo(hx + 160, 265, hx + 320, GROUND_Y);
        ctx.fill();
      }

      // Muted background Pine Silhouettes (low contrast so foreground pipes/trees stand out)
      for (let i = -1; i < 12; i++) {
        const tx = i * 240 - ((camX * 0.42) % 240) + 90;
        ctx.fillStyle = '#17364B';
        ctx.beginPath();
        ctx.moveTo(tx, 322);
        ctx.lineTo(tx - 44, GROUND_Y);
        ctx.lineTo(tx + 44, GROUND_Y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(219, 234, 254, 0.38)';
        ctx.beginPath();
        ctx.moveTo(tx, 322);
        ctx.lineTo(tx - 15, 368);
        ctx.lineTo(tx + 15, 368);
        ctx.closePath();
        ctx.fill();
      }
    }

    function drawSanta(p, elapsed) {
      if (p.invulnTimer > 0 && Math.floor(elapsed * 18) % 2 === 0) return;

      ctx.save();
      ctx.translate(p.x + p.w / 2, p.y + p.h);
      ctx.scale(p.facing, 1);

      const legSwing = p.onGround && Math.abs(p.vx) > 20 ? Math.sin(p.runCycle) * 7 : 0;

      // Boots
      ctx.fillStyle = '#1F2937';
      ctx.fillRect(-11 + legSwing, -10, 10, 10);
      ctx.fillRect(2 - legSwing, -10, 10, 10);

      // Red Suit Torso with crisp outline
      ctx.fillStyle = '#E11D48';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-14, -30, 28, 22, 6);
      ctx.fill();
      ctx.stroke();

      // White coat trim + Belt
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-15, -13, 30, 4);
      ctx.fillStyle = '#1F2937';
      ctx.fillRect(-14, -20, 28, 4);
      ctx.fillStyle = '#F5C542';
      ctx.fillRect(-3, -21, 6, 6);

      // Head
      ctx.fillStyle = '#FFD3B6';
      ctx.beginPath();
      ctx.arc(0, -36, 11, 0, Math.PI * 2);
      ctx.fill();

      // Beard
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(4, -31, 8, 0, Math.PI);
      ctx.fill();

      // Eye
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(5, -38, 2, 0, Math.PI * 2);
      ctx.fill();

      // Santa Hat
      ctx.fillStyle = '#C62828';
      ctx.beginPath();
      ctx.moveTo(-12, -42);
      ctx.lineTo(12, -42);
      ctx.lineTo(-4, -56);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-13, -44, 26, 5);
      ctx.beginPath();
      ctx.arc(-5, -56, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Mario Jump / Run Arm
      ctx.fillStyle = '#C62828';
      if (!p.onGround) {
        ctx.fillRect(6, -42, 7, 15);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(9.5, -43, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-4 + legSwing * 0.5, -27, 13, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(10 + legSwing * 0.5, -24, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    function render(elapsed) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const scale = canvas.height / VIRTUAL_HEIGHT;
      const viewW = canvas.width / scale;

      // Smooth camera follow clamped to world bounds
      const targetCamX = Math.max(0, Math.min(WORLD_WIDTH - viewW, state.player.x - viewW * 0.36));
      state.camX += (targetCamX - state.camX) * 0.14;

      ctx.save();
      ctx.scale(scale, scale);

      drawBackground(viewW, state.camX, elapsed);

      // World-space transform
      ctx.save();
      ctx.translate(-state.camX, 0);

      // Deep Chasm Abyss backdrop in pit gaps so holes are unmistakably obvious!
      for (let i = 0; i < GROUND_SEGMENTS.length - 1; i++) {
        const gapStart = GROUND_SEGMENTS[i].x + GROUND_SEGMENTS[i].w;
        const gapEnd = GROUND_SEGMENTS[i + 1].x;
        const gapW = gapEnd - gapStart;

        const pitGrad = ctx.createLinearGradient(0, GROUND_Y - 6, 0, VIRTUAL_HEIGHT);
        pitGrad.addColorStop(0, '#040914');
        pitGrad.addColorStop(1, '#02040A');
        ctx.fillStyle = pitGrad;
        ctx.fillRect(gapStart, GROUND_Y, gapW, 95);

        // Warning Candy-Cane Ledge Bollards on both sides of each hole
        [gapStart - 10, gapEnd + 2].forEach((bx) => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(bx, GROUND_Y - 26, 8, 26);
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(bx, GROUND_Y - 26, 8, 7);
          ctx.fillRect(bx, GROUND_Y - 13, 8, 7);
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bx, GROUND_Y - 26, 8, 26);
        });

        // Subtle "JUMP" arc prompt over the gap
        ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
        ctx.font = 'bold 12px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('JUMP!', gapStart + gapW / 2, GROUND_Y - 22 + Math.sin(elapsed * 4) * 3);
      }

      // Warm Earth & Brick Ground Segments with crisp Snow + Ice Rim
      GROUND_SEGMENTS.forEach((g) => {
        ctx.fillStyle = '#7C4523';
        ctx.fillRect(g.x, GROUND_Y, g.w, 85);

        // Crisp Brick pattern
        ctx.strokeStyle = '#4A2511';
        ctx.lineWidth = 2;
        for (let bx = g.x; bx < g.x + g.w; bx += 40) {
          ctx.strokeRect(bx, GROUND_Y + 18, 40, 32);
          ctx.strokeRect(bx + 20, GROUND_Y + 50, 40, 32);
        }

        // Cliff edge outline on left & right edges of gaps
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 3;
        ctx.strokeRect(g.x, GROUND_Y, g.w, 90);

        // Ice shadow lip + Thick Snow Cap
        ctx.fillStyle = '#93C5FD';
        ctx.fillRect(g.x, GROUND_Y + 12, g.w, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(g.x, GROUND_Y, g.w, 13);
        for (let sx = g.x + 12; sx < g.x + g.w - 8; sx += 24) {
          ctx.beginPath();
          ctx.arc(sx, GROUND_Y + 13, 6, 0, Math.PI);
          ctx.fill();
        }
      });

      // Vivid Green Mario Pipes with Crisp Dark Outlines & Snow Rim
      PIPES.forEach((pipe) => {
        const py = GROUND_Y - pipe.h;
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(pipe.x + 4, py + 20, pipe.w - 8, pipe.h - 20);
        ctx.fillStyle = '#4ADE80';
        ctx.fillRect(pipe.x + 11, py + 20, 12, pipe.h - 20);
        ctx.strokeStyle = '#052E16';
        ctx.lineWidth = 3;
        ctx.strokeRect(pipe.x + 4, py + 20, pipe.w - 8, pipe.h - 20);

        // Pipe rim
        ctx.fillStyle = '#15803D';
        ctx.fillRect(pipe.x, py, pipe.w, 22);
        ctx.fillStyle = '#4ADE80';
        ctx.fillRect(pipe.x + 6, py + 4, 14, 14);
        ctx.strokeRect(pipe.x, py, pipe.w, 22);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(pipe.x + 2, py, pipe.w - 4, 5);
      });

      // High-Contrast Blocks (? Gift Blocks, ? Coin Blocks, Bricks, Steps)
      state.blocks.forEach((b) => {
        const by = b.y + b.bumpY;
        if (b.kind === 'brick' || b.kind === 'step') {
          ctx.fillStyle = b.kind === 'step' ? '#C2410C' : '#EA580C';
          ctx.fillRect(b.x, by, b.w, b.h);
          ctx.strokeStyle = '#1C1917';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(b.x, by, b.w, b.h);
          // Brick mortar lines
          ctx.strokeStyle = '#7C2D12';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(b.x, by + b.h / 2);
          ctx.lineTo(b.x + b.w, by + b.h / 2);
          ctx.moveTo(b.x + b.w / 2, by);
          ctx.lineTo(b.x + b.w / 2, by + b.h / 2);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(b.x + 1, by + 1, b.w - 2, 5);
        } else if (b.kind === 'coin_block') {
          ctx.fillStyle = b.hit ? '#6B5B3E' : '#FACC15';
          ctx.fillRect(b.x, by, b.w, b.h);
          ctx.strokeStyle = '#1C1917';
          ctx.lineWidth = 3;
          ctx.strokeRect(b.x, by, b.w, b.h);
          if (!b.hit) {
            ctx.fillStyle = '#1E293B';
            ctx.font = 'bold 25px Fredoka, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('?', b.x + b.w / 2, by + b.h / 2 + 1);
          }
        } else if (b.kind === 'gift_block') {
          // Special Radiant Crimson + Gold Gift Mystery Block with clear beacon!
          if (!b.hit) {
            const pulse = 0.28 + 0.22 * Math.sin(elapsed * 5.5);
            ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(b.x + b.w / 2, by + b.h / 2, 36, 0, Math.PI * 2);
            ctx.fill();

            // Floating "GIFT #X" label above block
            const bob = Math.sin(elapsed * 4.5 + b.giftIndex) * 4;
            ctx.fillStyle = '#14251F';
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(b.x - 10, by - 32 + bob, b.w + 20, 21, 99);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#FACC15';
            ctx.font = 'bold 11px Plus Jakarta Sans, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`GIFT ${b.giftIndex + 1}`, b.x + b.w / 2, by - 21 + bob);

            // Bouncing upward hit arrow below block
            ctx.fillStyle = '#FACC15';
            ctx.font = 'bold 14px sans-serif';
            ctx.fillText('▲', b.x + b.w / 2, by + b.h + 14 - bob * 0.6);
          }

          ctx.fillStyle = b.hit ? '#6B5B3E' : '#DC2626';
          ctx.fillRect(b.x, by, b.w, b.h);
          ctx.strokeStyle = b.hit ? '#1C1917' : '#FACC15';
          ctx.lineWidth = 3.5;
          ctx.strokeRect(b.x, by, b.w, b.h);

          if (!b.hit) {
            ctx.fillStyle = '#FACC15';
            ctx.fillRect(b.x + b.w / 2 - 4, by, 8, b.h);
            ctx.fillRect(b.x, by + b.h / 2 - 4, b.w, 8);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 20px Fredoka, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`?${b.giftIndex + 1}`, b.x + b.w / 2, by + b.h / 2 + 1);
          }
        }
      });

      // Spinning Coins
      state.coins.forEach((c) => {
        if (c.collected) return;
        const spinW = Math.max(3, Math.abs(Math.cos(elapsed * 4.5 + c.x * 0.01)) * 11);
        ctx.fillStyle = '#F5C542';
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, spinW, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // Enemies (Grumpy Gingerbread Goombas)
      state.enemies.forEach((en) => {
        if (!en.alive && en.squashTimer <= 0) return;
        ctx.save();
        if (!en.alive) {
          ctx.fillStyle = '#92400E';
          ctx.fillRect(en.x, en.y + en.h - 10, en.w, 10);
        } else {
          ctx.fillStyle = '#F59E0B';
          ctx.strokeStyle = '#1C1917';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(en.x + en.w / 2, en.y + 15, 16, Math.PI, 0);
          ctx.lineTo(en.x + en.w - 3, en.y + en.h - 5);
          ctx.lineTo(en.x + 3, en.y + en.h - 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // White frosting & angry eyes
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(en.x + 5, en.y + 16, en.w - 10, 3);
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(en.x + 9, en.y + 9, 4, 5);
          ctx.fillRect(en.x + en.w - 13, en.y + 9, 4, 5);

          // Waddling feet
          const step = Math.sin(elapsed * 10 + en.x) * 3;
          ctx.fillStyle = '#451A03';
          ctx.fillRect(en.x + 4 + step, en.y + en.h - 6, 10, 6);
          ctx.fillRect(en.x + en.w - 14 - step, en.y + en.h - 6, 10, 6);
        }
        ctx.restore();
      });

      // Goal Flagpole & Cozy Santa Cabin
      const poleX = FLAGPOLE.x;
      const poleTop = FLAGPOLE.baseY - FLAGPOLE.height;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(poleX - 4, poleTop, 8, FLAGPOLE.height);
      ctx.fillStyle = '#C62828';
      for (let sy = poleTop + 14; sy < FLAGPOLE.baseY; sy += 26) {
        ctx.fillRect(poleX - 4, sy, 8, 12);
      }

      // Top Star
      ctx.fillStyle = '#F5C542';
      ctx.beginPath();
      ctx.arc(poleX, poleTop - 6, 14, 0, Math.PI * 2);
      ctx.fill();

      // Flag Banner
      const fy = state.flagSequence.flagY;
      ctx.fillStyle = '#C62828';
      ctx.beginPath();
      ctx.moveTo(poleX + 4, fy);
      ctx.lineTo(poleX + 58, fy + 16);
      ctx.lineTo(poleX + 4, fy + 32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F5C542';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('GOAL', poleX + 10, fy + 20);

      // Cozy Cabin at end of level
      const cabinX = FLAGPOLE.x + 85;
      ctx.fillStyle = '#7C2D12';
      ctx.fillRect(cabinX, GROUND_Y - 90, 105, 90);
      ctx.fillStyle = '#14532D';
      ctx.fillRect(cabinX + 39, GROUND_Y - 52, 28, 52);
      ctx.fillStyle = '#F5C542';
      ctx.fillRect(cabinX + 13, GROUND_Y - 68, 18, 18);
      ctx.fillStyle = '#C62828';
      ctx.beginPath();
      ctx.moveTo(cabinX - 10, GROUND_Y - 90);
      ctx.lineTo(cabinX + 52, GROUND_Y - 142);
      ctx.lineTo(cabinX + 115, GROUND_Y - 90);
      ctx.closePath();
      ctx.fill();

      // Player Santa
      drawSanta(state.player, elapsed);

      // Popups (Coins & Popping Gift Boxes)
      state.popups.forEach((pop) => {
        if (pop.kind === 'coin') {
          ctx.fillStyle = '#F5C542';
          ctx.beginPath();
          ctx.arc(pop.x, pop.y, 9, 0, Math.PI * 2);
          ctx.fill();
        } else if (pop.kind === 'gift') {
          ctx.fillStyle = '#C62828';
          ctx.fillRect(pop.x - 16, pop.y - 16, 32, 28);
          ctx.strokeStyle = '#F5C542';
          ctx.lineWidth = 3;
          ctx.strokeRect(pop.x - 16, pop.y - 16, 32, 28);
          ctx.fillStyle = '#F5C542';
          ctx.fillRect(pop.x - 3, pop.y - 16, 6, 28);
          ctx.fillRect(pop.x - 16, pop.y - 5, 32, 6);
        }
      });

      // Particles
      state.particles.forEach((pt) => {
        ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      });
      ctx.globalAlpha = 1;

      ctx.restore(); // end world transform

      // Foreground Snowflakes
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      snowFlakes.forEach((f) => {
        const sx = (f.x % viewW + viewW) % viewW;
        ctx.beginPath();
        ctx.arc(sx, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.restore();
      void dpr;
    }

    function loop(now) {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min((now - lastTime) / 1000, 0.04);
      lastTime = now;
      const elapsed = now / 1000;
      update(dt, elapsed);
      render(elapsed);
    }

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [runId, giftCount, touchControlsRef]);

  return <canvas ref={canvasRef} className="mario-canvas" />;
}
