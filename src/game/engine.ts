import { sound } from './sound';
import {
  DASH_COOLDOWN,
  GameStatus,
  GameWorld,
  InputState,
  Particle,
  SPELL_MANA_COST,
  WinReason,
} from './types';

const GRAVITY = 1280;
const MAX_FALL_SPEED = 680;
const MOVE_ACCEL = 1900;
const AIR_ACCEL = 1450;
const MAX_SPEED = 285;
const GROUND_FRICTION = 1680;
const AIR_FRICTION = 440;
const JUMP_VELOCITY = -535;
const DOUBLE_JUMP_VELOCITY = -475;
const DASH_SPEED = 620;
const DASH_DURATION = 0.21;
const MANA_REGEN_PER_SEC = 21;
const PROJECTILE_SPEED = 640;
const COYOTE_DURATION = 0.11;
const JUMP_BUFFER_DURATION = 0.11;
const INVINCIBLE_DURATION = 1.55;

const ZONES = [
  { x: 0, title: 'Mistwood Trail', sub: 'ป่าหมอกโบราณ' },
  { x: 1090, title: 'Ruined Causeway', sub: 'ซากวิหารรูน' },
  { x: 2450, title: 'Citadel Approach', sub: 'เส้นทางสู่ศิลาขาว' },
] as const;

function scoreMult(world: GameWorld): number {
  return world.difficulty === 'legend' ? 1.5 : 1;
}

function addScore(world: GameWorld, base: number): number {
  const gained = Math.round(base * scoreMult(world));
  world.score += gained;
  return gained;
}

function spawnBurst(
  world: GameWorld,
  x: number,
  y: number,
  count: number,
  colors: string[],
  shape: Particle['shape'] = 'star',
  speedMin: number = 60,
  speedMax: number = 210
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const speed = speedMin + Math.random() * (speedMax - speedMin);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      size: 3.5 + Math.random() * 4.5,
      life: 0,
      maxLife: 0.42 + Math.random() * 0.42,
      color: colors[i % colors.length],
      shape,
      gravity: shape === 'circle' ? 240 : 170,
    });
  }
}

function spawnRing(world: GameWorld, x: number, y: number, color: string): void {
  world.particles.push({
    x,
    y,
    vx: 0,
    vy: 0,
    size: 14,
    life: 0,
    maxLife: 0.34,
    color,
    shape: 'ring',
    gravity: 0,
  });
}

function spawnMagicCircle(world: GameWorld, x: number, y: number, color: string): void {
  world.particles.push({
    x,
    y,
    vx: 0,
    vy: 8,
    size: 12,
    life: 0,
    maxLife: 0.48,
    color,
    shape: 'magic_circle',
    gravity: 0,
    rotation: Math.random() * Math.PI,
  });
}

function spawnText(
  world: GameWorld,
  x: number,
  y: number,
  text: string,
  color: string,
  scale: number = 1
): void {
  world.floatingTexts.push({
    x,
    y,
    vy: -68,
    text,
    color,
    life: 0,
    maxLife: 0.95,
    scale,
  });
}

export interface StepResult {
  nextStatus: GameStatus;
  winReason: WinReason | null;
}

export function stepWorld(
  world: GameWorld,
  input: InputState,
  status: GameStatus,
  rawDt: number,
  viewportWorldWidth: number
): StepResult {
  const dt = Math.min(rawDt, 0.04);

  if (status === 'PAUSED') {
    return { nextStatus: status, winReason: world.winReason };
  }

  world.elapsedTime += dt;
  world.checkpoint.flamePhase += dt * 7;

  // Ambient rising golden embers & silver motes
  for (const fly of world.fireflies) {
    fly.phase += dt * 2.1;
    fly.x += (fly.speedX + Math.sin(fly.phase) * 14) * dt;
    fly.y += fly.speedY * dt;
    if (fly.x < -30) fly.x = world.width + 20;
    if (fly.x > world.width + 30) fly.x = -20;
    if (fly.y < 30) fly.y = world.groundY - 12;
    if (fly.y > world.groundY - 10) fly.y = 45;
  }

  // Relic ambient shimmer
  for (const c of world.crystals) {
    c.bobOffset += dt * 3.1;
    c.sparkleTimer -= dt;
    if (!c.collected && c.sparkleTimer <= 0 && status !== 'GAME_OVER') {
      c.sparkleTimer = 0.72 + Math.random() * 1.1;
      const color = c.kind === 'gold' ? '#FDE047' : c.kind === 'pink' ? '#FB923C' : '#BAE6FD';
      world.particles.push({
        x: c.x + (Math.random() - 0.5) * 20,
        y: c.y + Math.sin(c.bobOffset) * 5 + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 18,
        vy: -24 - Math.random() * 20,
        size: 2.5 + Math.random() * 2.5,
        life: 0,
        maxLife: 0.55,
        color,
        shape: 'star',
        gravity: 0,
      });
    }
  }

  for (const pot of world.potions) {
    pot.bobOffset += dt * 2.8;
  }

  // Shooting stars across the storm-lit sky
  world.shootingStarTimer -= dt;
  if (world.shootingStarTimer <= 0 && world.shootingStars.length < 2) {
    world.shootingStarTimer = 2.8 + Math.random() * 4.2;
    world.shootingStars.push({
      x: 0.15 + Math.random() * 0.78,
      y: 0.04 + Math.random() * 0.22,
      vx: -0.26 - Math.random() * 0.14,
      vy: 0.11 + Math.random() * 0.07,
      length: 75 + Math.random() * 55,
      life: 0,
      maxLife: 0.75 + Math.random() * 0.35,
    });
  }
  for (let i = world.shootingStars.length - 1; i >= 0; i--) {
    const ss = world.shootingStars[i];
    ss.life += dt;
    ss.x += ss.vx * dt;
    ss.y += ss.vy * dt;
    if (ss.life >= ss.maxLife) world.shootingStars.splice(i, 1);
  }

  for (let i = world.afterimages.length - 1; i >= 0; i--) {
    world.afterimages[i].life += dt;
    if (world.afterimages[i].life >= world.afterimages[i].maxLife) {
      world.afterimages.splice(i, 1);
    }
  }

  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      world.particles.splice(i, 1);
      continue;
    }
    if (p.shape === 'ring') {
      p.size += dt * 155;
    } else if (p.shape === 'magic_circle') {
      p.size += dt * 86;
      p.y += p.vy * dt;
      p.rotation = (p.rotation ?? 0) + dt * 4.5;
    } else {
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
    const ft = world.floatingTexts[i];
    ft.life += dt;
    if (ft.life >= ft.maxLife) {
      world.floatingTexts.splice(i, 1);
      continue;
    }
    ft.y += ft.vy * dt;
    ft.vy *= 0.94;
  }

  if (world.shakeTimer > 0) {
    world.shakeTimer = Math.max(0, world.shakeTimer - dt);
  }

  if (status === 'TITLE_MENU') {
    updateMonsters(world, dt);
    world.player.scarfWave += dt * 4.5;
    world.player.wandGlow = 0.65 + Math.sin(world.elapsedTime * 3.4) * 0.35;
    const targetCam = Math.max(0, Math.min(180, world.player.x - viewportWorldWidth * 0.25));
    world.cameraX += (targetCam - world.cameraX) * Math.min(1, dt * 4);
    return { nextStatus: status, winReason: null };
  }

  if (status === 'VICTORY') {
    world.player.scarfWave += dt * 6;
    world.player.wandGlow = 1;
    if (Math.random() < dt * 3.2) {
      const fx = world.cameraX + viewportWorldWidth * (0.18 + Math.random() * 0.64);
      const fy = 80 + Math.random() * 190;
      spawnBurst(world, fx, fy, 14, ['#FDE047', '#F59E0B', '#FB923C', '#E2E8F0'], 'star', 70, 220);
    }
    return { nextStatus: status, winReason: world.winReason };
  }

  if (status === 'GAME_OVER') {
    world.player.scarfWave += dt * 1.8;
    return { nextStatus: status, winReason: null };
  }

  // --- ACTIVE PLAY ---
  const player = world.player;

  if (world.zoneBannerTimer > 0) {
    world.zoneBannerTimer = Math.max(0, world.zoneBannerTimer - dt);
  }

  if (world.crystalComboTimer > 0) {
    world.crystalComboTimer -= dt;
    if (world.crystalComboTimer <= 0) world.crystalCombo = 0;
  }

  if (player.invincibleTimer > 0) {
    player.invincibleTimer = Math.max(0, player.invincibleTimer - dt);
  }

  // Mana regeneration & ability cooldowns
  player.mana = Math.min(player.maxMana, player.mana + MANA_REGEN_PER_SEC * dt);
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  player.attackFlash = Math.max(0, player.attackFlash - dt);

  // Trigger Shadow-Step Dash
  if (input.dashPressed && player.dashCooldown <= 0 && player.dashTimer <= 0) {
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    player.dashDir = (moveDir !== 0 ? moveDir : player.facing) as 1 | -1;
    player.facing = player.dashDir;
    player.dashTimer = DASH_DURATION;
    player.dashCooldown = DASH_COOLDOWN;
    player.vy = Math.min(0, player.vy * 0.2);
    player.invincibleTimer = Math.max(player.invincibleTimer, DASH_DURATION + 0.08);
    player.squashX = 1.28;
    player.squashY = 0.78;
    sound.playDash();
    spawnRing(world, player.x + player.width / 2, player.y + player.height / 2, '#F5D06B');
    spawnBurst(
      world,
      player.x + player.width / 2,
      player.y + player.height / 2,
      10,
      ['#FDE047', '#F97316', '#94A3B8'],
      'star',
      45,
      150
    );
  }

  // Trigger Staff Starlight Bolt Attack
  if (input.attackPressed && player.attackCooldown <= 0 && player.mana >= SPELL_MANA_COST) {
    player.mana -= SPELL_MANA_COST;
    player.attackCooldown = 0.26;
    player.attackFlash = 0.22;
    const muzzleX = player.x + player.width / 2 + player.facing * 26;
    const muzzleY = player.y + 18;
    world.projectiles.push({
      id: `bolt-${world.nextProjectileId++}`,
      x: muzzleX,
      y: muzzleY,
      vx: player.facing * PROJECTILE_SPEED,
      vy: 0,
      radius: 10,
      life: 0,
      maxLife: 1.05,
      trail: [],
    });
    sound.playCast();
    spawnBurst(world, muzzleX, muzzleY, 6, ['#FFFBEB', '#F5D06B', '#FB923C'], 'star', 40, 120);
  }

  // Movement (normal vs active dash)
  if (player.dashTimer > 0) {
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    player.vx = player.dashDir * DASH_SPEED;
    player.vy = 0;
  } else {
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const accel = player.onGround ? MOVE_ACCEL : AIR_ACCEL;
    const friction = player.onGround ? GROUND_FRICTION : AIR_FRICTION;

    if (moveDir !== 0) {
      player.facing = moveDir as 1 | -1;
      player.vx += moveDir * accel * dt;
      if (Math.abs(player.vx) > MAX_SPEED) player.vx = Math.sign(player.vx) * MAX_SPEED;
      player.walkCycle += dt * (player.onGround ? 12.5 : 4);
      if (player.onGround && Math.random() < dt * 10) {
        world.particles.push({
          x: player.x + player.width / 2 - player.facing * 12,
          y: player.y + player.height - 4,
          vx: -player.facing * (25 + Math.random() * 25),
          vy: -18 - Math.random() * 25,
          size: 3 + Math.random() * 2,
          life: 0,
          maxLife: 0.36,
          color: '#F5D06B',
          shape: 'circle',
          gravity: 40,
        });
      }
    } else {
      if (Math.abs(player.vx) <= friction * dt) player.vx = 0;
      else player.vx -= Math.sign(player.vx) * friction * dt;
    }
  }

  player.scarfWave += dt * (4 + Math.abs(player.vx) * 0.025);
  player.wandGlow = 0.65 + Math.sin(world.elapsedTime * 4.5) * 0.35 + (player.attackFlash > 0 ? 0.5 : 0);

  // Coyote time & jump buffer
  if (player.onGround) {
    player.coyoteTimer = COYOTE_DURATION;
    player.jumpsRemaining = 2;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (input.jumpPressed) {
    player.jumpBufferTimer = JUMP_BUFFER_DURATION;
  } else {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  if (player.jumpBufferTimer > 0 && player.dashTimer <= 0) {
    if (player.coyoteTimer > 0) {
      player.vy = JUMP_VELOCITY;
      player.onGround = false;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.jumpsRemaining = 1;
      player.squashX = 0.78;
      player.squashY = 1.26;
      sound.playJump(false);
      spawnBurst(world, player.x + player.width / 2, player.y + player.height, 6, ['#FDE68A', '#CBD5E1', '#FB923C'], 'circle', 30, 100);
    } else if (player.jumpsRemaining > 0) {
      player.vy = DOUBLE_JUMP_VELOCITY;
      player.jumpBufferTimer = 0;
      player.jumpsRemaining = 0;
      player.squashX = 0.74;
      player.squashY = 1.28;
      sound.playJump(true);
      spawnMagicCircle(world, player.x + player.width / 2, player.y + player.height - 2, '#F5D06B');
      spawnRing(world, player.x + player.width / 2, player.y + player.height - 6, '#F97316');
      spawnBurst(world, player.x + player.width / 2, player.y + player.height - 4, 10, ['#FEF08A', '#D4AF37', '#F97316', '#CBD5E1'], 'star', 55, 145);
    }
  }

  // Sleek shadow/gold afterimages during dash, double-jump, or sprint
  world.afterimageTimer -= dt;
  const speedSq = player.vx * player.vx + player.vy * player.vy;
  if (
    world.afterimageTimer <= 0 &&
    (player.dashTimer > 0 || ((!player.onGround || Math.abs(player.vx) > MAX_SPEED * 0.85) && speedSq > 52000))
  ) {
    world.afterimageTimer = player.dashTimer > 0 ? 0.028 : 0.048;
    world.afterimages.push({
      x: player.x,
      y: player.y,
      facing: player.facing,
      squashX: player.squashX,
      squashY: player.squashY,
      life: 0,
      maxLife: player.dashTimer > 0 ? 0.3 : 0.24,
      color: player.dashTimer > 0 ? '#F5D06B' : !player.onGround && player.jumpsRemaining === 0 ? '#D4AF37' : '#475569',
    });
  }

  if (!input.jumpHeld && player.vy < -180 && player.dashTimer <= 0) {
    player.vy *= 0.91;
  }

  // Gravity & collisions
  const prevBottom = player.y + player.height;
  if (player.dashTimer <= 0) {
    player.vy = Math.min(MAX_FALL_SPEED, player.vy + GRAVITY * dt);
  }

  player.x += player.vx * dt;
  if (player.x < 16) {
    player.x = 16;
    player.vx = 0;
  }
  if (player.x + player.width > world.width - 40) {
    player.x = world.width - 40 - player.width;
    player.vx = 0;
  }

  // Solid log horizontal blocking
  for (const obs of world.obstacles) {
    if (obs.kind !== 'log') continue;
    const overlapY = player.y + player.height > obs.y + 8 && player.y < obs.y + obs.height;
    if (overlapY) {
      if (player.vx > 0 && player.x + player.width > obs.x && player.x < obs.x) {
        player.x = obs.x - player.width;
        player.vx = 0;
      } else if (player.vx < 0 && player.x < obs.x + obs.width && player.x + player.width > obs.x + obs.width) {
        player.x = obs.x + obs.width;
        player.vx = 0;
      }
    }
  }

  const wasOnGround = player.onGround;
  player.onGround = false;
  player.y += player.vy * dt;

  if (player.vy >= 0) {
    for (const p of world.platforms) {
      const withinX = player.x + player.width - 6 > p.x && player.x + 6 < p.x + p.width;
      if (withinX && prevBottom <= p.y + 10 && player.y + player.height >= p.y) {
        player.y = p.y - player.height;
        player.vy = 0;
        player.onGround = true;
        break;
      }
    }
    for (const obs of world.obstacles) {
      if (obs.kind !== 'log') continue;
      const withinX = player.x + player.width - 4 > obs.x && player.x + 4 < obs.x + obs.width;
      if (withinX && prevBottom <= obs.y + 12 && player.y + player.height >= obs.y) {
        player.y = obs.y - player.height;
        player.vy = 0;
        player.onGround = true;
        break;
      }
    }
  }

  if (player.y + player.height >= world.groundY) {
    player.y = world.groundY - player.height;
    player.vy = 0;
    player.onGround = true;
  }

  if (!wasOnGround && player.onGround) {
    player.squashX = 1.24;
    player.squashY = 0.78;
    spawnBurst(world, player.x + player.width / 2, player.y + player.height, 4, ['#CBD5E1', '#FDE68A'], 'circle', 25, 70);
  }

  player.squashX += (1 - player.squashX) * Math.min(1, dt * 14);
  player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);

  // Act Zone banner trigger
  const nextZone: 0 | 1 | 2 = player.x >= ZONES[2].x ? 2 : player.x >= ZONES[1].x ? 1 : 0;
  if (nextZone > world.currentZone) {
    world.currentZone = nextZone;
    world.zoneBannerTitle = ZONES[nextZone].title;
    world.zoneBannerSub = ZONES[nextZone].sub;
    world.zoneBannerTimer = 2.8;
  }

  // Update Starlight Bolt projectiles & enemy hits
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const bolt = world.projectiles[i];
    bolt.life += dt;
    bolt.trail.push({ x: bolt.x, y: bolt.y });
    if (bolt.trail.length > 9) bolt.trail.shift();
    bolt.x += bolt.vx * dt;
    bolt.y += bolt.vy * dt;

    if (bolt.life >= bolt.maxLife || bolt.x < world.cameraX - 60 || bolt.x > world.cameraX + viewportWorldWidth + 80) {
      world.projectiles.splice(i, 1);
      continue;
    }

    let hit = false;
    for (const m of world.monsters) {
      if (m.defeated) continue;
      if (
        bolt.x + bolt.radius > m.x &&
        bolt.x - bolt.radius < m.x + m.width &&
        bolt.y + bolt.radius > m.y &&
        bolt.y - bolt.radius < m.y + m.height
      ) {
        m.defeated = true;
        world.monstersDefeated += 1;
        const pts = addScore(world, 35);
        world.shakeTimer = 0.14;
        world.shakeIntensity = 4;
        sound.playBounce();
        spawnRing(world, bolt.x, bolt.y, '#FDE047');
        spawnBurst(world, m.x + m.width / 2, m.y + m.height / 2, 16, ['#FEF08A', '#D4AF37', '#F97316', '#CBD5E1'], 'star', 70, 210);
        spawnText(world, m.x + m.width / 2, m.y - 12, `+${pts}`, '#FDE047', 1.2);
        hit = true;
        break;
      }
    }
    if (hit) world.projectiles.splice(i, 1);
  }

  // Update enemies
  updateMonsters(world, dt);

  // Mid-level Checkpoint Waystone Beacon ("The Beacons are lit!")
  const cp = world.checkpoint;
  if (!cp.lit && player.x + player.width > cp.x - 24 && player.x < cp.x + 28) {
    cp.lit = true;
    sound.playBeacon();
    world.shakeTimer = 0.18;
    world.shakeIntensity = 4;
    if (world.hp < world.maxHp) {
      world.hp += 1;
      spawnText(world, cp.x, cp.y - 96, '+1 ♥', '#86EFAC', 1.2);
    } else {
      const pts = addScore(world, 40);
      spawnText(world, cp.x, cp.y - 96, `+${pts}`, '#FEF08A', 1.2);
    }
    spawnBurst(world, cp.x, cp.y - 68, 22, ['#FEF08A', '#F97316', '#D4AF37'], 'star', 70, 240);
    spawnRing(world, cp.x, cp.y - 68, '#FEF08A');
  }

  // Collect Elven Healing Flasks
  const pCenterX = player.x + player.width / 2;
  const pCenterY = player.y + player.height / 2;
  for (const pot of world.potions) {
    if (pot.collected) continue;
    const py = pot.y + Math.sin(pot.bobOffset) * 5;
    const dx = pCenterX - pot.x;
    const dy = pCenterY - py;
    if (dx * dx + dy * dy <= 34 * 34) {
      pot.collected = true;
      sound.playHeal();
      if (world.hp < world.maxHp) {
        world.hp += 1;
        spawnText(world, pot.x, py - 18, '+1 ♥', '#86EFAC', 1.25);
      } else {
        const pts = addScore(world, 40);
        spawnText(world, pot.x, py - 18, `+${pts}`, '#86EFAC', 1.2);
      }
      spawnRing(world, pot.x, py, '#4ADE80');
      spawnBurst(world, pot.x, py, 12, ['#86EFAC', '#FDE047', '#E2E8F0'], 'star', 50, 160);
    }
  }

  // Collect Relics (with magnetic pull + Mana refill!)
  for (const c of world.crystals) {
    if (c.collected) continue;
    const cy = c.y + Math.sin(c.bobOffset) * 5;
    const dx = pCenterX - c.x;
    const dy = pCenterY - cy;
    const distSq = dx * dx + dy * dy;
    if (distSq < 88 * 88 && distSq > 4) {
      const dist = Math.sqrt(distSq);
      const pull = (1 - dist / 88) * 220 * dt;
      c.x += (dx / dist) * pull;
      c.y += (dy / dist) * pull;
    }
    const hitDist = c.radius + 25;
    if (distSq <= hitDist * hitDist) {
      c.collected = true;
      world.crystalsCollected += 1;
      const pts = addScore(world, c.points);
      player.mana = Math.min(player.maxMana, player.mana + (c.kind === 'gold' ? 35 : 22));
      world.crystalComboTimer = 2.6;
      world.crystalCombo += 1;
      const isGold = c.kind === 'gold';
      sound.playCrystal(isGold, world.crystalCombo);

      const colors = isGold
        ? ['#FEF08A', '#D4AF37', '#F97316']
        : c.kind === 'pink'
          ? ['#FB923C', '#EF4444', '#FDE68A']
          : ['#E2E8F0', '#93C5FD', '#FEF9C3'];
      spawnBurst(world, c.x, cy, isGold ? 16 : 10, colors, 'star', 55, isGold ? 210 : 155);
      spawnRing(world, c.x, cy, colors[0]);
      spawnText(world, c.x, cy - 16, `+${pts}`, isGold ? '#FDE047' : '#F8FAFC', isGold ? 1.25 : 1);

      if (world.crystalsCollected >= world.totalCrystals) {
        addScore(world, 100);
        world.winReason = 'all_crystals';
        sound.playVictory();
        spawnBurst(world, pCenterX, pCenterY - 24, 28, ['#FEF08A', '#D4AF37', '#F97316', '#E2E8F0'], 'star', 80, 260);
        return { nextStatus: 'VICTORY', winReason: 'all_crystals' };
      }
    }
  }

  // Hazard obsidian spikes
  if (player.invincibleTimer <= 0) {
    for (const obs of world.obstacles) {
      if (obs.kind !== 'bramble') continue;
      const inset = 8;
      if (
        player.x + player.width - inset > obs.x + 6 &&
        player.x + inset < obs.x + obs.width - 6 &&
        player.y + player.height - 4 > obs.y + 8 &&
        player.y + 10 < obs.y + obs.height
      ) {
        if (damagePlayer(world, obs.x + obs.width / 2)) {
          return { nextStatus: 'GAME_OVER', winReason: null };
        }
        break;
      }
    }
  }

  // Enemy collisions (friendly stomp bounce OR damage)
  for (const m of world.monsters) {
    if (m.defeated) continue;
    const inset = 7;
    const overlaps =
      player.x + player.width - inset > m.x + 4 &&
      player.x + inset < m.x + m.width - 4 &&
      player.y + player.height > m.y + 4 &&
      player.y + 8 < m.y + m.height;
    if (!overlaps) continue;

    const playerFallingFromAbove = player.vy > 0 && prevBottom <= m.y + m.height * 0.56;
    if (playerFallingFromAbove) {
      m.defeated = true;
      world.monstersDefeated += 1;
      const pts = addScore(world, 30);
      player.vy = -415;
      player.jumpsRemaining = 1;
      player.mana = Math.min(player.maxMana, player.mana + 18);
      player.squashX = 1.2;
      player.squashY = 0.8;
      sound.playBounce();
      spawnBurst(world, m.x + m.width / 2, m.y + m.height / 2, 14, ['#F5D06B', '#FB923C', '#94A3B8'], 'star', 60, 190);
      spawnText(world, m.x + m.width / 2, m.y - 10, `+${pts}`, '#FDE68A', 1.15);
    } else if (player.invincibleTimer <= 0) {
      if (damagePlayer(world, m.x + m.width / 2)) {
        return { nextStatus: 'GAME_OVER', winReason: null };
      }
      break;
    }
  }

  // Finish Citadel Gate
  const gate = world.finishGate;
  if (
    player.x + player.width > gate.x + 34 &&
    player.x < gate.x + gate.width - 34 &&
    player.y + player.height > gate.y + 40
  ) {
    addScore(world, 50);
    world.winReason = 'reached_gate';
    sound.playVictory();
    spawnBurst(world, gate.x + gate.width / 2, gate.y + gate.height / 2, 26, ['#FEF08A', '#D4AF37', '#F97316', '#E2E8F0'], 'star', 85, 260);
    return { nextStatus: 'VICTORY', winReason: 'reached_gate' };
  }

  const lookAhead = player.facing * 56;
  const targetCameraX = Math.max(
    0,
    Math.min(world.width - viewportWorldWidth, player.x - viewportWorldWidth * 0.36 + lookAhead)
  );
  world.cameraX += (targetCameraX - world.cameraX) * Math.min(1, dt * 6.5);

  return { nextStatus: 'PLAYING', winReason: null };
}

function updateMonsters(world: GameWorld, dt: number): void {
  for (const m of world.monsters) {
    if (m.defeated) continue;
    m.hitFlash = Math.max(0, m.hitFlash - dt);
    m.phase += dt * (m.kind === 'moth' ? 4.4 : m.kind === 'shroom' ? 3.8 : 4.6);
    m.x += m.vx * dt;
    if (m.x <= m.minX) {
      m.x = m.minX;
      m.vx = Math.abs(m.vx);
    } else if (m.x + m.width >= m.maxX) {
      m.x = m.maxX - m.width;
      m.vx = -Math.abs(m.vx);
    }
    m.facing = m.vx >= 0 ? 1 : -1;

    if (m.kind === 'slime') {
      const hop = Math.abs(Math.sin(m.phase)) * 12;
      m.y = m.baseY - hop;
      m.squash = 1 + Math.cos(m.phase * 2) * 0.1;
    } else if (m.kind === 'shroom') {
      const hop = Math.max(0, Math.sin(m.phase)) * 15;
      m.y = m.baseY - hop;
      m.squash = 1 + (hop > 2 ? -0.06 : 0.05);
    } else {
      m.y = m.baseY + Math.sin(m.phase * 0.85) * 26;
      m.squash = 1;
    }
  }
}

function damagePlayer(world: GameWorld, hazardCenterX: number): boolean {
  const player = world.player;
  world.hp = Math.max(0, world.hp - 1);
  player.invincibleTimer = INVINCIBLE_DURATION;
  player.dashTimer = 0;
  world.shakeTimer = 0.24;
  world.shakeIntensity = 6.5;
  const knockDir = player.x + player.width / 2 < hazardCenterX ? -1 : 1;
  player.vx = knockDir * 195;
  player.vy = -290;
  player.onGround = false;

  spawnRing(world, player.x + player.width / 2, player.y + player.height / 2, '#FB7185');
  spawnBurst(world, player.x + player.width / 2, player.y + player.height / 2, 10, ['#FB7185', '#F97316', '#FDE047'], 'circle', 50, 155);
  spawnText(world, player.x + player.width / 2, player.y - 12, '-1 ♥', '#FDA4AF', 1.15);

  if (world.hp <= 0) {
    // One-time grace revival if the Beacon of Gondor (checkpoint) is lit!
    if (world.checkpoint.lit && !world.checkpoint.reviveUsed) {
      world.checkpoint.reviveUsed = true;
      world.hp = 2;
      player.x = world.checkpoint.x - player.width / 2;
      player.y = world.groundY - player.height - 8;
      player.vx = 0;
      player.vy = -220;
      player.mana = player.maxMana;
      player.invincibleTimer = 2.0;
      sound.playBeacon();
      spawnBurst(world, world.checkpoint.x, world.groundY - 56, 26, ['#FEF08A', '#D4AF37', '#F97316'], 'star', 70, 230);
      spawnText(world, world.checkpoint.x, world.groundY - 96, 'คืนชีพ!', '#FEF08A', 1.3);
      return false;
    }
    sound.playGameOver();
    return true;
  }
  sound.playHurt();
  return false;
}
