import {
  Crystal,
  DecorProp,
  FinishGate,
  GameWorld,
  Monster,
  Obstacle,
  Platform,
  PlayerState,
} from './types';

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export interface RenderOptions {
  world: GameWorld;
  backdrop: HTMLImageElement | null;
  canvasWidth: number;
  canvasHeight: number;
  reducedMotion: boolean;
}

const MIN_VIEW_WORLD_WIDTH = 560;

export function getViewportScale(canvasWidth: number, canvasHeight: number, worldHeight: number): number {
  return Math.min(canvasHeight / worldHeight, canvasWidth / MIN_VIEW_WORLD_WIDTH);
}

export function getViewportWorldWidth(canvasWidth: number, canvasHeight: number, worldHeight: number): number {
  const scale = getViewportScale(canvasWidth, canvasHeight, worldHeight);
  return Math.max(MIN_VIEW_WORLD_WIDTH, canvasWidth / scale);
}

export function renderGame(ctx: CanvasRenderingContext2D, opts: RenderOptions): void {
  const { world, backdrop, canvasWidth, canvasHeight, reducedMotion } = opts;
  const scale = getViewportScale(canvasWidth, canvasHeight, world.height);
  const viewW = canvasWidth / scale;
  const extraPxH = Math.max(0, canvasHeight - world.height * scale);
  const offsetY = extraPxH > 0 ? Math.min(extraPxH * 0.42, canvasHeight * 0.24) : 0;
  const worldOffsetY = offsetY / scale;
  const bottomWorldY = (canvasHeight - offsetY) / scale;

  ctx.save();

  // Moody obsidian-midnight storm sky fallback
  const skyGrad = ctx.createLinearGradient(0, 0, 0, canvasHeight);
  skyGrad.addColorStop(0, '#070B14');
  skyGrad.addColorStop(0.46, '#131E33');
  skyGrad.addColorStop(0.72, '#2B2B38');
  skyGrad.addColorStop(1, '#080C15');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  // Epic painted Middle-earth backdrop with subtle parallax
  if (backdrop && backdrop.complete && backdrop.naturalWidth > 0) {
    const imgAspect = backdrop.naturalWidth / backdrop.naturalHeight;
    const drawH = Math.max(world.height * scale * 0.98, canvasHeight * 0.82);
    const drawW = Math.max(drawH * imgAspect, canvasWidth * 1.18);
    const maxParallax = Math.max(0, drawW - canvasWidth);
    const scrollRatio = Math.max(0, Math.min(1, world.cameraX / Math.max(1, world.width - viewW)));
    const bgX = -maxParallax * scrollRatio * 0.85;
    const bgY = Math.max(0, offsetY + world.groundY * scale - drawH * 0.85);

    ctx.drawImage(backdrop, bgX, bgY, drawW, drawH);

    // Subtle cinematic edge vignette & misty horizon blend
    const wash = ctx.createLinearGradient(0, 0, 0, canvasHeight);
    wash.addColorStop(0, 'rgba(6, 10, 20, 0.34)');
    wash.addColorStop(0.55, 'rgba(12, 18, 30, 0.06)');
    wash.addColorStop(0.76, 'rgba(10, 14, 24, 0.44)');
    wash.addColorStop(1, 'rgba(7, 10, 18, 0.94)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }

  // Diagonal cool-silver moonlight shafts piercing through the valley mist
  if (!reducedMotion) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const sway = Math.sin(world.elapsedTime * 0.32 + i * 2.1) * 24;
      const rx = canvasWidth * (0.2 + i * 0.3) + sway - (world.cameraX * 0.04) % 240;
      const beamW = 68 + i * 28;
      const rayGrad = ctx.createLinearGradient(rx, 0, rx - 130, canvasHeight * 0.85);
      rayGrad.addColorStop(0, i === 1 ? 'rgba(245, 208, 107, 0.08)' : 'rgba(203, 213, 225, 0.065)');
      rayGrad.addColorStop(1, 'rgba(203, 213, 225, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + beamW, 0);
      ctx.lineTo(rx + beamW - 160, canvasHeight * 0.88);
      ctx.lineTo(rx - 160, canvasHeight * 0.88);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Faint distant stars peeking through breaks in the clouds
  for (const s of world.stars) {
    const alpha = reducedMotion
      ? 0.42
      : 0.2 + Math.sin(world.elapsedTime * s.twinkleSpeed + s.phase) * 0.28;
    const sx =
      (((s.x * canvasWidth * 1.3 - world.cameraX * 0.06) % (canvasWidth + 20)) + canvasWidth + 20) %
        (canvasWidth + 20) -
      10;
    const sy = s.y * canvasHeight;
    ctx.fillStyle = `rgba(226, 232, 240, ${Math.max(0.08, alpha).toFixed(3)})`;
    if (s.isCross) {
      drawStarPath(ctx, sx, sy, 4, s.size * 2, s.size * 0.48);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(sx, sy, s.size * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Occasional golden shooting stars / distant meteors
  if (!reducedMotion) {
    for (const ss of world.shootingStars) {
      const t = ss.life / ss.maxLife;
      const alpha = Math.sin(t * Math.PI);
      const sx = ss.x * canvasWidth;
      const sy = ss.y * canvasHeight;
      const tx = sx - (ss.vx / Math.hypot(ss.vx, ss.vy)) * ss.length;
      const ty = sy - (ss.vy / Math.hypot(ss.vx, ss.vy)) * ss.length;
      const tail = ctx.createLinearGradient(sx, sy, tx, ty);
      tail.addColorStop(0, `rgba(254, 240, 138, ${(alpha * 0.92).toFixed(3)})`);
      tail.addColorStop(0.4, `rgba(249, 115, 22, ${(alpha * 0.42).toFixed(3)})`);
      tail.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.strokeStyle = tail;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 251, 235, ${alpha.toFixed(3)})`;
      drawStarPath(ctx, sx, sy, 4, 5, 1.5);
      ctx.fill();
    }
  }

  // Enter world coordinate space
  ctx.scale(scale, scale);

  let shakeX = 0;
  let shakeY = 0;
  if (!reducedMotion && world.shakeTimer > 0) {
    const power = world.shakeIntensity * (world.shakeTimer / 0.22);
    shakeX = (Math.random() - 0.5) * power * 2;
    shakeY = (Math.random() - 0.5) * power * 2;
  }

  ctx.save();
  ctx.translate(-world.cameraX + shakeX, worldOffsetY + shakeY);

  // Far misty jagged mountain peaks
  drawDistantPeaks(ctx, world.cameraX, viewW, world.groundY);

  // Midground towering ancient pine silhouettes
  drawAncientPines(ctx, world.cameraX, viewW, world.groundY);

  // Creeping silver ground mist bank drifting right behind the playable lane
  drawValleyMist(ctx, world.cameraX, viewW, world.groundY, world.elapsedTime);

  // Ancient carved mossy stone path & deep slate bedrock
  drawGround(
    ctx,
    world.cameraX,
    viewW,
    world.groundY,
    Math.max(world.height, bottomWorldY + 40),
    world.elapsedTime
  );

  // Environmental storytelling props (torch braziers, carved signposts, fallen stones, pale ferns)
  for (const d of world.decor) {
    if (d.x < world.cameraX - 80 || d.x > world.cameraX + viewW + 80) continue;
    drawDecorProp(ctx, d, world.elapsedTime);
  }

  // Towering Gates of the White Citadel (Finish Line)
  drawFinishGate(ctx, world.finishGate, world.elapsedTime);

  // Mid-level Waystone Checkpoint Beacon ("The Beacons are lit!")
  drawCheckpointBeacon(ctx, world.checkpoint, world.elapsedTime);

  // Floating carved Elven stone slabs & mossy ruin ledges (with subtle hover & hanging vines)
  for (const p of world.platforms) {
    if (p.x + p.width < world.cameraX - 40 || p.x > world.cameraX + viewW + 40) continue;
    drawPlatform(ctx, p, world.elapsedTime);
  }

  // Ancient ruins / fallen mossy timber & obsidian shadow-thorns
  for (const obs of world.obstacles) {
    if (obs.x + obs.width < world.cameraX - 40 || obs.x > world.cameraX + viewW + 40) continue;
    drawObstacle(ctx, obs, world.elapsedTime);
  }

  // Relic collectibles (Golden Ring, Elven Star-Shard, Ember-Ruby)
  for (const c of world.crystals) {
    if (c.collected) continue;
    if (c.x < world.cameraX - 60 || c.x > world.cameraX + viewW + 60) continue;
    drawRelic(ctx, c, world.elapsedTime);
  }

  // Elven Healing Flasks
  for (const pot of world.potions) {
    if (pot.collected) continue;
    if (pot.x < world.cameraX - 60 || pot.x > world.cameraX + viewW + 60) continue;
    drawHealingPotion(ctx, pot, world.elapsedTime);
  }

  // Dark fantasy shadow foes (Wraith, Iron-Helm Goblin/Sentinel, Fell Raven)
  for (const m of world.monsters) {
    if (m.defeated) continue;
    if (m.x + m.width < world.cameraX - 60 || m.x > world.cameraX + viewW + 60) continue;
    drawEnemy(ctx, m, world.elapsedTime);
  }

  // Blazing Staff Starlight Bolt Projectiles
  for (const bolt of world.projectiles) {
    drawProjectile(ctx, bolt, world.elapsedTime);
  }

  // Hooded cloak afterimages while airborne/sprinting
  for (const ai of world.afterimages) {
    const t = 1 - ai.life / ai.maxLife;
    ctx.save();
    ctx.globalAlpha = t * 0.34;
    ctx.translate(ai.x + world.player.width / 2, ai.y + world.player.height);
    ctx.scale(ai.facing * ai.squashX, ai.squashY);
    ctx.fillStyle = ai.color;
    ctx.beginPath();
    ctx.moveTo(-18, -4);
    ctx.lineTo(-10, -40);
    ctx.quadraticCurveTo(0, -56, 8, -40);
    ctx.lineTo(14, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Hero: Hooded Wandering Mage (inspired by Strider + Gandalf!)
  drawHeroMage(ctx, world.player, world.elapsedTime);

  // Drifting golden forge embers & silver moonlight motes
  for (const fly of world.fireflies) {
    if (fly.x < world.cameraX - 30 || fly.x > world.cameraX + viewW + 30) continue;
    const glow = 0.4 + Math.sin(fly.phase * 1.8) * 0.38;
    const rgb =
      fly.hue === 'gold'
        ? '251, 191, 36'
        : fly.hue === 'pink'
          ? '249, 115, 22'
          : '203, 213, 225';
    const rg = ctx.createRadialGradient(fly.x, fly.y, 0.4, fly.x, fly.y, fly.radius * 3.8);
    rg.addColorStop(0, `rgba(${rgb}, ${glow.toFixed(3)})`);
    rg.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(fly.x, fly.y, fly.radius * 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Spell particles, fiery rings & rotating Elven Ring-script double-jump circle
  for (const p of world.particles) {
    const t = 1 - p.life / p.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, t);
    if (p.shape === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1, 3.2 * t);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.shape === 'magic_circle') {
      ctx.translate(p.x, p.y);
      ctx.scale(1, 0.34);
      ctx.rotate(p.rotation ?? 0);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1.2, 3 * t);
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#F97316';
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = Math.max(1, 2.2 * t);
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#FEF08A';
      drawStarPath(ctx, 0, 0, 8, p.size * 0.72, p.size * 0.45);
      ctx.stroke();
    } else if (p.shape === 'star') {
      ctx.fillStyle = p.color;
      drawStarPath(ctx, p.x, p.y, 4, p.size * (0.65 + 0.35 * t), p.size * 0.28);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * t, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Crisp gold-edged floating combat/score callouts
  for (const ft of world.floatingTexts) {
    const t = 1 - ft.life / ft.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.4);
    ctx.font = `700 ${Math.round(18 * ft.scale)}px "Cinzel", "Kanit", serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(7, 10, 18, 0.92)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();
  drawForegroundRocks(ctx, world.cameraX, viewW, worldOffsetY + world.groundY + 58, bottomWorldY);
  ctx.restore();
}

function drawDistantPeaks(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  viewW: number,
  groundY: number
): void {
  const step = 190;
  const shift = cameraX * 0.14;
  const start = Math.floor((cameraX - shift - step) / step) * step;
  ctx.save();
  ctx.fillStyle = 'rgba(17, 24, 39, 0.56)';
  ctx.beginPath();
  ctx.moveTo(cameraX - 40, groundY + 12);
  for (let x = start; x <= cameraX + viewW + step * 2; x += step) {
    const px = x + shift * 0.52;
    const h = 60 + Math.abs(Math.sin(x * 0.011)) * 96;
    ctx.lineTo(px - step * 0.45, groundY - h * 0.55);
    ctx.lineTo(px, groundY - h);
    ctx.lineTo(px + step * 0.4, groundY - h * 0.35);
  }
  ctx.lineTo(cameraX + viewW + 60, groundY + 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawAncientPines(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  viewW: number,
  groundY: number
): void {
  const start = Math.floor((cameraX - 180) / 210) * 210;
  ctx.save();
  for (let tx = start; tx < cameraX + viewW + 220; tx += 210) {
    const hash = Math.abs(Math.sin(tx * 0.017));
    const h = 150 + hash * 105;
    const ox = tx + (hash - 0.5) * 60;
    const w = 13 + hash * 9;

    // Dark weathered trunk
    ctx.fillStyle = 'rgba(15, 22, 34, 0.62)';
    ctx.fillRect(ox - w * 0.45, groundY - h, w * 0.9, h);

    // Layered jagged pine boughs silhouetted against mist
    ctx.fillStyle = hash > 0.5 ? 'rgba(22, 36, 38, 0.56)' : 'rgba(17, 27, 38, 0.54)';
    for (let tier = 0; tier < 4; tier++) {
      const ty = groundY - h * (0.38 + tier * 0.17);
      const tw = (52 - tier * 9) + hash * 14;
      ctx.beginPath();
      ctx.moveTo(ox, ty - 48);
      ctx.lineTo(ox - tw, ty + 6);
      ctx.lineTo(ox + tw, ty + 6);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawValleyMist(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  viewW: number,
  groundY: number,
  time: number
): void {
  const mist = ctx.createLinearGradient(0, groundY - 58, 0, groundY + 4);
  mist.addColorStop(0, 'rgba(148, 163, 184, 0)');
  mist.addColorStop(1, 'rgba(148, 163, 184, 0.18)');
  ctx.fillStyle = mist;
  ctx.fillRect(cameraX - 20, groundY - 58, viewW + 40, 62);

  // Slowly drifting silver fog wisps
  ctx.fillStyle = 'rgba(203, 213, 225, 0.08)';
  const step = 300;
  const start = Math.floor((cameraX - 200) / step) * step;
  for (let fx = start; fx < cameraX + viewW + 260; fx += step) {
    const drift = Math.sin(time * 0.35 + fx * 0.01) * 32;
    ctx.beginPath();
    ctx.ellipse(fx + drift, groundY - 12, 130, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawForegroundRocks(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  viewW: number,
  baseY: number,
  bottomY: number
): void {
  const start = Math.floor((cameraX * 0.3) / 280) * 280;
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 15, 0.62)';
  const y = Math.min(bottomY + 12, baseY + 66);
  for (let i = start; i < cameraX * 0.3 + viewW + 300; i += 280) {
    const x = i - cameraX * 0.3;
    ctx.beginPath();
    ctx.moveTo(x - 16, bottomY + 30);
    ctx.lineTo(x + 12, y - 10);
    ctx.lineTo(x + 56, y + 6);
    ctx.lineTo(x + 88, bottomY + 30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawGround(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  viewW: number,
  groundY: number,
  worldHeight: number,
  time: number
): void {
  const xStart = Math.max(-40, Math.floor(cameraX - 40));
  const width = viewW + 80;

  // Deep obsidian slate bedrock
  const earthGrad = ctx.createLinearGradient(0, groundY, 0, worldHeight + 40);
  earthGrad.addColorStop(0, '#222A3A');
  earthGrad.addColorStop(0.24, '#131926');
  earthGrad.addColorStop(1, '#070A12');
  ctx.fillStyle = earthGrad;
  ctx.fillRect(xStart, groundY, width, worldHeight - groundY + 40);

  // Carved ancient flagstone blocks & subtle inlaid gold sigils
  const tileStart = Math.floor(xStart / 96) * 96;
  for (let gx = tileStart; gx < xStart + width; gx += 96) {
    ctx.fillStyle = 'rgba(71, 85, 105, 0.22)';
    drawRoundedRect(ctx, gx + 6, groundY + 20, 42, 18, 4);
    ctx.fill();
    drawRoundedRect(ctx, gx + 54, groundY + 20, 36, 18, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(51, 65, 85, 0.2)';
    drawRoundedRect(ctx, gx + 20, groundY + 44, 52, 16, 4);
    ctx.fill();

    if (Math.floor(gx / 96) % 4 === 0) {
      const shimmer = 0.24 + Math.sin(time * 2.1 + gx * 0.03) * 0.14;
      ctx.fillStyle = `rgba(212, 175, 55, ${shimmer.toFixed(3)})`;
      drawStarPath(ctx, gx + 46, groundY + 52, 4, 4.2, 1.4);
      ctx.fill();
    }
  }

  // Deep pine-moss & silver-slate road edge
  const rimGrad = ctx.createLinearGradient(0, groundY - 4, 0, groundY + 18);
  rimGrad.addColorStop(0, '#4B6B5F');
  rimGrad.addColorStop(0.42, '#2B423D');
  rimGrad.addColorStop(1, '#1A2433');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(xStart, groundY - 2, width, 16);

  // Crisp moonlight-silver top highlight for clean gameplay readability
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(xStart, groundY - 2, width, 2);

  // Swaying dark forest grass blades
  ctx.strokeStyle = 'rgba(134, 181, 162, 0.56)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let gx = tileStart; gx < xStart + width; gx += 48) {
    const sway = Math.sin(time * 2.2 + gx * 0.04) * 2.2;
    ctx.beginPath();
    ctx.moveTo(gx + 10, groundY - 1);
    ctx.quadraticCurveTo(gx + 10 + sway, groundY - 6, gx + 8 + sway * 1.4, groundY - 9);
    ctx.stroke();

    ctx.fillStyle = '#253936';
    ctx.beginPath();
    ctx.arc(gx + 14, groundY + 13, 8, 0, Math.PI);
    ctx.arc(gx + 32, groundY + 12, 10, 0, Math.PI);
    ctx.fill();
  }
}

function drawDecorProp(ctx: CanvasRenderingContext2D, d: DecorProp, time: number): void {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.scale(d.scale, d.scale);

  if (d.kind === 'sign_post') {
    // Weathered iron-bound wayfinder pointing to the Citadel
    ctx.fillStyle = '#3B2F2F';
    drawRoundedRect(ctx, -4, -56, 8, 58, 2);
    ctx.fill();
    ctx.fillStyle = '#4B3C36';
    ctx.beginPath();
    ctx.moveTo(-24, -48);
    ctx.lineTo(18, -48);
    ctx.lineTo(31, -35);
    ctx.lineTo(18, -22);
    ctx.lineTo(-24, -22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#F5D06B';
    ctx.beginPath();
    ctx.moveTo(-6, -38);
    ctx.lineTo(10, -38);
    ctx.lineTo(10, -42);
    ctx.lineTo(18, -35);
    ctx.lineTo(10, -28);
    ctx.lineTo(10, -32);
    ctx.lineTo(-6, -32);
    ctx.closePath();
    ctx.fill();
  } else if (d.kind === 'lantern') {
    // Forged iron beacon brazier burning with warm amber fire!
    ctx.fillStyle = '#1E293B';
    drawRoundedRect(ctx, -4, -48, 8, 48, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, -56);
    ctx.lineTo(12, -56);
    ctx.lineTo(7, -45);
    ctx.lineTo(-7, -45);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#B48828';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const flicker = Math.sin(time * 9 + d.phase) * 2.5;
    const glow = ctx.createRadialGradient(0, -62, 2, 0, -62, 34 + flicker);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.72)');
    glow.addColorStop(0.5, 'rgba(249, 115, 22, 0.25)');
    glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -62, 34 + flicker, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(-7, -56);
    ctx.quadraticCurveTo(-5, -70, flicker * 0.5, -76 - Math.abs(flicker) * 0.6);
    ctx.quadraticCurveTo(6, -70, 7, -56);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(-3.5, -56);
    ctx.quadraticCurveTo(0, -67, 3.5, -56);
    ctx.closePath();
    ctx.fill();
  } else if (d.kind === 'mushroom_pink' || d.kind === 'mushroom_blue') {
    // Ancient mossy standing rune stone / cairn marker
    ctx.fillStyle = d.kind === 'mushroom_pink' ? '#334155' : '#2E3B4E';
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-7, -26);
    ctx.lineTo(0, -32);
    ctx.lineTo(8, -24);
    ctx.lineTo(11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const pulse = 0.4 + Math.sin(time * 2.5 + d.phase) * 0.25;
    ctx.fillStyle = d.kind === 'mushroom_pink'
      ? `rgba(251, 146, 60, ${pulse.toFixed(3)})`
      : `rgba(186, 230, 253, ${pulse.toFixed(3)})`;
    drawStarPath(ctx, 0, -16, 4, 4.5, 1.5);
    ctx.fill();
  } else if (d.kind === 'flower') {
    // Pale silver-white Elven star-blossom (simbelmynë!)
    const sway = Math.sin(time * 2.1 + d.phase) * 1.8;
    ctx.strokeStyle = '#5B8073';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway, -9, sway, -16);
    ctx.stroke();
    ctx.fillStyle = '#F1F5F9';
    drawStarPath(ctx, sway, -17, 5, 4.5, 2);
    ctx.fill();
    ctx.fillStyle = '#F5D06B';
    ctx.beginPath();
    ctx.arc(sway, -17, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'ruin_pillar') {
    // Broken ancient Elven fluted column draped in moss
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, -18, -12, 36, 12, 2);
    ctx.fill();
    const colGrad = ctx.createLinearGradient(-12, 0, 12, 0);
    colGrad.addColorStop(0, '#64748B');
    colGrad.addColorStop(0.5, '#475569');
    colGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = colGrad;
    ctx.beginPath();
    ctx.moveTo(-12, -12);
    ctx.lineTo(-11, -86);
    ctx.lineTo(-4, -98);
    ctx.lineTo(3, -89);
    ctx.lineTo(11, -104);
    ctx.lineTo(12, -12);
    ctx.closePath();
    ctx.fill();
    // Carved flutes & faint golden rune mark
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.2)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-5, -14);
    ctx.lineTo(-5, -82);
    ctx.moveTo(5, -14);
    ctx.lineTo(5, -86);
    ctx.stroke();
    const runeGlow = 0.28 + Math.sin(time * 2 + d.phase) * 0.16;
    ctx.fillStyle = `rgba(212, 175, 55, ${runeGlow.toFixed(3)})`;
    drawStarPath(ctx, 0, -52, 4, 5, 1.8);
    ctx.fill();
    // Hanging moss cluster
    ctx.fillStyle = '#2B423D';
    ctx.beginPath();
    ctx.arc(-8, -82, 7, 0, Math.PI * 2);
    ctx.arc(0, -86, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.kind === 'banner') {
    // Tall Royal Citadel war-banner fluttering dramatically in the wind
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, -2.5, -110, 5, 110, 2);
    ctx.fill();
    ctx.fillStyle = '#D4AF37';
    drawStarPath(ctx, 0, -112, 4, 6, 2.2);
    ctx.fill();
    const sway = Math.sin(time * 3.4 + d.phase) * 6;
    ctx.fillStyle = '#172554';
    ctx.beginPath();
    ctx.moveTo(2, -104);
    ctx.lineTo(30 + sway, -96);
    ctx.lineTo(26 + sway * 1.2, -62);
    ctx.lineTo(14 + sway * 0.9, -46);
    ctx.lineTo(2, -62);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Gold emblem star on banner
    ctx.fillStyle = '#F5D06B';
    drawStarPath(ctx, 15 + sway * 0.5, -80, 5, 6, 2.5);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(30, 44, 42, 0.78)';
    ctx.beginPath();
    ctx.arc(-10, -4, 11, 0, Math.PI * 2);
    ctx.arc(4, -8, 14, 0, Math.PI * 2);
    ctx.arc(16, -3, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPlatform(ctx: CanvasRenderingContext2D, p: Platform, time: number): void {
  ctx.save();

  // Subtle moonlight/gold aura underneath floating carved slabs
  const underGlow = ctx.createRadialGradient(
    p.x + p.width / 2,
    p.y + p.height + 6,
    6,
    p.x + p.width / 2,
    p.y + p.height + 6,
    p.width * 0.56
  );
  underGlow.addColorStop(
    0,
    p.style === 'rune' ? 'rgba(212, 175, 55, 0.24)' : 'rgba(148, 163, 184, 0.2)'
  );
  underGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = underGlow;
  ctx.beginPath();
  ctx.ellipse(p.x + p.width / 2, p.y + p.height + 6, p.width * 0.55, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  if (p.style === 'rune') {
    // Ancient white-slate Elven bridge slab inlaid with gold runes
    const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.height);
    grad.addColorStop(0, '#475569');
    grad.addColorStop(1, '#1E293B');
    ctx.fillStyle = grad;
    drawRoundedRect(ctx, p.x, p.y, p.width, p.height, 6);
    ctx.fill();

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.8)';
    ctx.lineWidth = 1.8;
    drawRoundedRect(ctx, p.x + 1, p.y + 1, p.width - 2, p.height - 2, 5);
    ctx.stroke();

    const pulse = 0.5 + Math.sin(time * 2.8 + p.x * 0.02) * 0.35;
    ctx.fillStyle = `rgba(245, 208, 107, ${pulse.toFixed(3)})`;
    const cx = p.x + p.width / 2;
    const cy = p.y + p.height / 2 + 1;
    drawStarPath(ctx, cx, cy, 4, 5.5, 2);
    ctx.fill();
    drawRoundedRect(ctx, p.x + 16, cy - 1, 22, 2, 1);
    ctx.fill();
    drawRoundedRect(ctx, p.x + p.width - 38, cy - 1, 22, 2, 1);
    ctx.fill();
  } else {
    // Craggy mossy ancient cliff ledge
    const rockGrad = ctx.createLinearGradient(p.x, p.y + 8, p.x, p.y + p.height + 6);
    rockGrad.addColorStop(0, '#334155');
    rockGrad.addColorStop(1, '#111827');
    ctx.fillStyle = rockGrad;
    drawRoundedRect(ctx, p.x + 4, p.y + 8, p.width - 8, p.height - 2, 6);
    ctx.fill();

    const mossGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + 13);
    mossGrad.addColorStop(0, '#6B8F7E');
    mossGrad.addColorStop(0.5, '#35544B');
    mossGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = mossGrad;
    drawRoundedRect(ctx, p.x, p.y, p.width, 13, 5);
    ctx.fill();

    // Crisp moonlight rim
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.fillRect(p.x + 3, p.y, p.width - 6, 2);

    // Swaying hanging forest vines underneath cliff ledges
    if (p.hasVines) {
      ctx.strokeStyle = 'rgba(75, 107, 95, 0.78)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (const offsetRatio of [0.18, 0.52, 0.82]) {
        const vx = p.x + p.width * offsetRatio;
        const vy = p.y + p.height + 2;
        const len = 18 + ((vx * 13) % 14);
        const sway = Math.sin(time * 2.2 + vx * 0.04) * 3.5;
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.quadraticCurveTo(vx + sway, vy + len * 0.5, vx + sway * 1.3, vy + len);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

function drawCheckpointBeacon(
  ctx: CanvasRenderingContext2D,
  cp: GameWorld['checkpoint'],
  time: number
): void {
  ctx.save();
  ctx.translate(cp.x, cp.y);

  // Stacked stone altar pedestal
  ctx.fillStyle = '#334155';
  drawRoundedRect(ctx, -26, -16, 52, 16, 3);
  ctx.fill();
  ctx.fillStyle = '#475569';
  drawRoundedRect(ctx, -18, -36, 36, 22, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Iron fire bowl
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.moveTo(-22, -52);
  ctx.lineTo(22, -52);
  ctx.lineTo(14, -36);
  ctx.lineTo(-14, -36);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = cp.lit ? '#F5D06B' : '#64748B';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  if (cp.lit) {
    // Roaring golden Beacon of Gondor flame!
    const flicker = Math.sin(time * 12 + cp.flamePhase) * 4;
    const glow = ctx.createRadialGradient(0, -68, 4, 0, -68, 96 + flicker);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
    glow.addColorStop(0.45, 'rgba(249, 115, 22, 0.3)');
    glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -68, 96 + flicker, 0, Math.PI * 2);
    ctx.fill();

    // Vertical beacon plume
    const plume = ctx.createLinearGradient(0, -180, 0, -52);
    plume.addColorStop(0, 'rgba(253, 224, 71, 0)');
    plume.addColorStop(1, 'rgba(249, 115, 22, 0.24)');
    ctx.fillStyle = plume;
    ctx.fillRect(-18, -180, 36, 128);

    ctx.fillStyle = '#EA580C';
    ctx.beginPath();
    ctx.moveTo(-16, -52);
    ctx.quadraticCurveTo(-12, -82, flicker * 0.6, -104 - Math.abs(flicker));
    ctx.quadraticCurveTo(14, -82, 16, -52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(-8, -52);
    ctx.quadraticCurveTo(0, -82, 8, -52);
    ctx.closePath();
    ctx.fill();
  } else {
    // Faint silver unlit rune shimmer inviting hero to light it
    const pulse = 0.25 + Math.sin(time * 2.5) * 0.18;
    ctx.fillStyle = `rgba(203, 213, 225, ${pulse.toFixed(3)})`;
    drawStarPath(ctx, 0, -64, 4, 7, 2.2);
    ctx.fill();
  }

  ctx.restore();
}

function drawHealingPotion(
  ctx: CanvasRenderingContext2D,
  pot: GameWorld['potions'][number],
  time: number
): void {
  const py = pot.y + Math.sin(pot.bobOffset) * 5;
  ctx.save();
  ctx.translate(pot.x, py);

  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
  glow.addColorStop(0, 'rgba(74, 222, 128, 0.6)');
  glow.addColorStop(1, 'rgba(74, 222, 128, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();

  // Cork & glass neck
  ctx.fillStyle = '#926815';
  drawRoundedRect(ctx, -4, -17, 8, 5, 2);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  drawRoundedRect(ctx, -5, -13, 10, 6, 2);
  ctx.fill();

  // Faceted emerald flask body
  const fg = ctx.createLinearGradient(-10, -8, 10, 12);
  fg.addColorStop(0, '#86EFAC');
  fg.addColorStop(0.5, '#16A34A');
  fg.addColorStop(1, '#14532D');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-5, -7);
  ctx.lineTo(5, -7);
  ctx.lineTo(12, 8);
  ctx.quadraticCurveTo(0, 15, -12, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Tiny white healing cross glint
  const glint = 0.75 + Math.sin(time * 5 + pot.bobOffset) * 0.25;
  ctx.fillStyle = `rgba(255, 255, 255, ${glint.toFixed(3)})`;
  ctx.fillRect(-1.2, -1, 2.4, 8);
  ctx.fillRect(-4, 1.8, 8, 2.4);

  ctx.restore();
}

function drawProjectile(
  ctx: CanvasRenderingContext2D,
  bolt: GameWorld['projectiles'][number],
  time: number
): void {
  ctx.save();
  // Shimmering ribbon trail
  if (bolt.trail.length > 1) {
    for (let i = 0; i < bolt.trail.length; i++) {
      const t = (i + 1) / bolt.trail.length;
      ctx.fillStyle = `rgba(245, 208, 107, ${(t * 0.55).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(bolt.trail[i].x, bolt.trail[i].y, bolt.radius * 0.75 * t, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Blazing white-gold Starlight Bolt core
  const halo = ctx.createRadialGradient(bolt.x, bolt.y, 1, bolt.x, bolt.y, 26);
  halo.addColorStop(0, 'rgba(255, 251, 235, 0.96)');
  halo.addColorStop(0.4, 'rgba(245, 208, 107, 0.65)');
  halo.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(bolt.x, bolt.y, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(bolt.x, bolt.y);
  ctx.rotate(time * 12);
  ctx.fillStyle = '#FFFBEB';
  drawStarPath(ctx, 0, 0, 4, 11, 4.2);
  ctx.fill();
  ctx.restore();
}

function drawObstacle(ctx: CanvasRenderingContext2D, obs: Obstacle, time: number): void {
  ctx.save();
  if (obs.kind === 'log') {
    // Ancient mossy carved ruin block / fallen oak timber (solid stepping stone)
    const grad = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.height);
    grad.addColorStop(0, '#5D4B43');
    grad.addColorStop(1, '#2B2220');
    ctx.fillStyle = grad;
    drawRoundedRect(ctx, obs.x, obs.y, obs.width, obs.height, 5);
    ctx.fill();

    ctx.fillStyle = '#4B6B5F';
    drawRoundedRect(ctx, obs.x + 3, obs.y, obs.width - 6, 6, 3);
    ctx.fill();

    ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(obs.x + obs.width - 11, obs.y + obs.height / 2 + 2, 6, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Jagged dark obsidian shadow-spikes glowing fiery ember-red (clear jump warning!)
    const pulse = 0.55 + Math.sin(time * 4.5 + obs.x) * 0.28;
    const rg = ctx.createRadialGradient(
      obs.x + obs.width / 2,
      obs.y + obs.height / 2,
      4,
      obs.x + obs.width / 2,
      obs.y + obs.height / 2,
      36
    );
    rg.addColorStop(0, `rgba(234, 88, 12, ${(pulse * 0.46).toFixed(3)})`);
    rg.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(obs.x + obs.width / 2, obs.y + obs.height / 2, 36, 0, Math.PI * 2);
    ctx.fill();

    // Jagged dark iron/obsidian thorns
    const spikes = [
      [obs.x + 10, obs.y + 8, 10],
      [obs.x + 24, obs.y + 0, 12],
      [obs.x + 38, obs.y + 9, 10],
    ];
    for (const [sx, sy, halfW] of spikes) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(sx - halfW, obs.y + obs.height);
      ctx.lineTo(sx, sy);
      ctx.lineTo(sx + halfW, obs.y + obs.height);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawRelic(ctx: CanvasRenderingContext2D, c: Crystal, time: number): void {
  const cy = c.y + Math.sin(c.bobOffset) * 5.5;
  ctx.save();
  ctx.translate(c.x, cy);

  const isGold = c.kind === 'gold';
  const auraColor = isGold
    ? 'rgba(245, 208, 107, 0.58)'
    : c.kind === 'pink'
      ? 'rgba(249, 115, 22, 0.48)'
      : 'rgba(186, 230, 253, 0.52)';

  const rg = ctx.createRadialGradient(0, 0, 2, 0, 0, c.radius * 2.25);
  rg.addColorStop(0, auraColor);
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(0, 0, c.radius * 2.25, 0, Math.PI * 2);
  ctx.fill();

  const scalePulse = 1 + Math.sin(time * 4.2 + c.bobOffset) * 0.05;
  ctx.scale(scalePulse, scalePulse);

  if (isGold) {
    // Forged Golden Ring Relic (+25 bonus!)
    const spinX = 0.62 + Math.abs(Math.cos(time * 2.4 + c.bobOffset)) * 0.38;
    ctx.save();
    ctx.rotate(-0.22);
    ctx.scale(spinX, 1);

    // Inner fiery ring glow
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.55)';
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.arc(0, 0, c.radius - 2, 0, Math.PI * 2);
    ctx.stroke();

    // Forged antique gold band
    const ringGrad = ctx.createLinearGradient(-c.radius, -c.radius, c.radius, c.radius);
    ringGrad.addColorStop(0, '#FEF9C3');
    ringGrad.addColorStop(0.45, '#D4AF37');
    ringGrad.addColorStop(1, '#92400E');
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(0, 0, c.radius - 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FFFBEB';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, c.radius - 2, -2.4, -1.1);
    ctx.stroke();
    ctx.restore();
  } else {
    // Sharp Elven Star-Shard (silver-cyan) or Ember-Ruby Shard (fiery amber-red)
    const topC = c.kind === 'pink' ? '#FED7AA' : '#F8FAFC';
    const midC = c.kind === 'pink' ? '#F97316' : '#7DD3FC';
    const botC = c.kind === 'pink' ? '#991B1B' : '#1E3A8A';

    const g = ctx.createLinearGradient(0, -c.radius - 4, 0, c.radius + 4);
    g.addColorStop(0, topC);
    g.addColorStop(0.5, midC);
    g.addColorStop(1, botC);

    ctx.beginPath();
    ctx.moveTo(0, -c.radius - 4);
    ctx.lineTo(c.radius * 0.72, -1);
    ctx.lineTo(0, c.radius + 4);
    ctx.lineTo(-c.radius * 0.72, -1);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, -c.radius - 2);
    ctx.lineTo(c.radius * 0.34, -1);
    ctx.lineTo(0, c.radius * 0.15);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -c.radius - 4);
    ctx.lineTo(c.radius * 0.72, -1);
    ctx.lineTo(0, c.radius + 4);
    ctx.lineTo(-c.radius * 0.72, -1);
    ctx.closePath();
    ctx.stroke();
  }

  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, m: Monster, time: number): void {
  ctx.save();
  const cx = m.x + m.width / 2;
  const bottomY = m.y + m.height;

  if (m.kind !== 'moth') {
    ctx.fillStyle = 'rgba(3, 6, 12, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, m.baseY + m.height + 1, m.width * 0.44, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(cx, bottomY);
  ctx.scale(m.facing * m.squash, 2 - m.squash);

  if (m.kind === 'slime') {
    // Hooded Shadow Wraith (Nazgûl-inspired spectral foe!)
    const drift = Math.sin(time * 5 + m.phase) * 3;
    const aura = ctx.createRadialGradient(0, -20, 4, 0, -20, 30);
    aura.addColorStop(0, 'rgba(234, 88, 12, 0.25)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -20, 30, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0B0F1A';
    ctx.beginPath();
    ctx.moveTo(-20, -1 + drift * 0.3);
    ctx.lineTo(-14, -28);
    ctx.quadraticCurveTo(0, -44, 13, -28);
    ctx.lineTo(19, -2);
    ctx.lineTo(10, -7);
    ctx.lineTo(2, 0);
    ctx.lineTo(-8, -6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Glowing fiery amber wraith eyes under deep cowl
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.ellipse(-1, -22, 3.2, 1.8, 0.18, 0, Math.PI * 2);
    ctx.ellipse(8.5, -22, 3.2, 1.8, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, -22, 1.1, 0, Math.PI * 2);
    ctx.arc(8, -22, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (m.kind === 'shroom') {
    // Iron-Helm Goblin / Dark Armored Sentinel
    // Heavy slate body
    ctx.fillStyle = '#1E293B';
    drawRoundedRect(ctx, -14, -26, 28, 26, 6);
    ctx.fill();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Pauldrons (iron shoulders)
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(-13, -20, 7, 0, Math.PI * 2);
    ctx.arc(13, -20, 7, 0, Math.PI * 2);
    ctx.fill();

    // Notched bronze-iron horned war helm
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(0, -27, 13, Math.PI, Math.PI * 2);
    ctx.lineTo(13, -24);
    ctx.lineTo(-13, -24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#B48828';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Curved war horns
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.moveTo(-11, -30);
    ctx.lineTo(-19, -40);
    ctx.lineTo(-7, -34);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(11, -30);
    ctx.lineTo(19, -40);
    ctx.lineTo(7, -34);
    ctx.closePath();
    ctx.fill();

    // Fierce glowing visor eyes
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.rect(-5, -23, 5, 2.5);
    ctx.rect(4, -23, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-3, -23, 2, 2);
    ctx.fillRect(6, -23, 2, 2);
  } else {
    // Fell Shadow-Raven / Winged Wraith
    const flap = Math.sin(time * 13 + m.phase) * 0.48;
    // Left sweeping jagged wing
    ctx.save();
    ctx.translate(-3, -18);
    ctx.rotate(-0.35 + flap);
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-24, -12);
    ctx.lineTo(-18, 2);
    ctx.lineTo(-10, -2);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    // Right sweeping jagged wing
    ctx.save();
    ctx.translate(3, -18);
    ctx.rotate(0.35 - flap);
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(24, -12);
    ctx.lineTo(18, 2);
    ctx.lineTo(10, -2);
    ctx.lineTo(5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    // Dark armored torso + piercing eyes
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(0, -16, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(3, -18, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Sharp beak silhouette
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.moveTo(8, -17);
    ctx.lineTo(16, -15);
    ctx.lineTo(8, -13);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawHeroMage(ctx: CanvasRenderingContext2D, p: PlayerState, time: number): void {
  ctx.save();

  if (p.invincibleTimer > 0 && Math.floor(p.invincibleTimer * 12) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }

  const cx = p.x + p.width / 2;
  const bottomY = p.y + p.height;

  ctx.fillStyle = 'rgba(2, 6, 14, 0.48)';
  ctx.beginPath();
  ctx.ellipse(cx, bottomY + 1, 17, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, bottomY);
  ctx.scale(p.facing * p.squashX, p.squashY);

  const isWalking = p.onGround && Math.abs(p.vx) > 20;
  const bob = isWalking ? Math.abs(Math.sin(p.walkCycle)) * -3 : Math.sin(time * 2.6) * -1.4;
  ctx.translate(0, bob);

  // Sweeping weathered traveler cape flowing dynamically behind hero
  const capeBillow = Math.sin(p.scarfWave) * 5 + Math.abs(p.vx) * 0.045;
  const capeGrad = ctx.createLinearGradient(-22, -32, 0, -4);
  capeGrad.addColorStop(0, '#1E293B');
  capeGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = capeGrad;
  ctx.beginPath();
  ctx.moveTo(-6, -33);
  ctx.quadraticCurveTo(-20 - capeBillow * 0.6, -22, -26 - capeBillow, -6);
  ctx.lineTo(-14 - capeBillow * 0.4, -3);
  ctx.lineTo(-2, -14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.52)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Tall weathered ranger boots
  const footStride = isWalking ? Math.sin(p.walkCycle) * 6.5 : 0;
  ctx.fillStyle = '#29201C';
  drawRoundedRect(ctx, -10 + footStride, -11, 8.5, 11, 3);
  ctx.fill();
  drawRoundedRect(ctx, 2 - footStride, -11, 8.5, 11, 3);
  ctx.fill();

  // Midnight-indigo armored tunic with silver-gold trim & leather belt
  const tunicGrad = ctx.createLinearGradient(0, -34, 0, -7);
  tunicGrad.addColorStop(0, '#273552');
  tunicGrad.addColorStop(1, '#141B2D');
  ctx.fillStyle = tunicGrad;
  ctx.beginPath();
  ctx.moveTo(-10, -32);
  ctx.lineTo(10, -32);
  ctx.lineTo(13, -8);
  ctx.quadraticCurveTo(0, -5, -13, -8);
  ctx.closePath();
  ctx.fill();
  // Silver-gold center trim
  ctx.strokeStyle = 'rgba(245, 208, 107, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-12, -9);
  ctx.quadraticCurveTo(0, -6, 12, -9);
  ctx.stroke();
  // Leather belt & antique gold buckle
  ctx.fillStyle = '#4A3123';
  ctx.fillRect(-11, -20, 22, 4);
  ctx.fillStyle = '#D4AF37';
  ctx.fillRect(-2, -21, 6, 6);

  // Ornate Elven gold leaf cloak clasp
  ctx.fillStyle = '#F5D06B';
  ctx.beginPath();
  ctx.ellipse(2, -31, 5.5, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tall ancient gnarled wooden mage staff angled forward heroically
  ctx.strokeStyle = '#6B4730';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -5);
  ctx.lineTo(22, -46);
  ctx.stroke();
  // Root prongs cradling the blazing white-gold crystal flame
  ctx.strokeStyle = '#8C6242';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(22, -45);
  ctx.lineTo(18, -53);
  ctx.moveTo(22, -45);
  ctx.lineTo(27, -52);
  ctx.stroke();

  // Blazing white-gold staff crystal flame + warm illumination halo
  const haloR = 20 + p.wandGlow * 10;
  const wandHalo = ctx.createRadialGradient(22.5, -51, 1, 22.5, -51, haloR);
  wandHalo.addColorStop(0, 'rgba(255, 251, 235, 0.96)');
  wandHalo.addColorStop(0.32, 'rgba(245, 208, 107, 0.65)');
  wandHalo.addColorStop(0.65, 'rgba(249, 115, 22, 0.25)');
  wandHalo.addColorStop(1, 'rgba(245, 208, 107, 0)');
  ctx.fillStyle = wandHalo;
  ctx.beginPath();
  ctx.arc(22.5, -51, haloR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFBEB';
  ctx.beginPath();
  ctx.moveTo(22.5, -58);
  ctx.lineTo(26.5, -51);
  ctx.lineTo(22.5, -45);
  ctx.lineTo(18.5, -51);
  ctx.closePath();
  ctx.fill();

  // Leather gloved hand gripping staff
  ctx.fillStyle = '#4A3429';
  ctx.beginPath();
  ctx.arc(13, -24, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Dramatic hooded ranger-mage head!
  // Deep shadow inside hood
  ctx.fillStyle = '#0A0E17';
  ctx.beginPath();
  ctx.arc(1, -39, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Determined glowing amber-gold eyes piercing from beneath the hood
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.ellipse(2.5, -39, 2.2, 1.3, 0, 0, Math.PI * 2);
  ctx.ellipse(7.5, -39, 2.2, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(3, -39, 0.9, 0, Math.PI * 2);
  ctx.arc(8, -39, 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Sweeping pointed traveler hood trimmed with embroidered silver-gold runes
  const hoodSway = Math.sin(p.scarfWave * 0.85) * 2.5 - p.vx * 0.015;
  const hoodGrad = ctx.createLinearGradient(-12, -56, 12, -32);
  hoodGrad.addColorStop(0, '#334155');
  hoodGrad.addColorStop(0.55, '#1E293B');
  hoodGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = hoodGrad;
  ctx.beginPath();
  ctx.moveTo(-12, -31);
  ctx.quadraticCurveTo(-18 + hoodSway * 0.5, -48, -11 + hoodSway, -56);
  ctx.quadraticCurveTo(6, -54, 13, -40);
  ctx.quadraticCurveTo(4, -44, -2, -40);
  ctx.quadraticCurveTo(-5, -34, -12, -31);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.65)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.restore();
}

function drawFinishGate(ctx: CanvasRenderingContext2D, g: FinishGate, time: number): void {
  ctx.save();
  const cx = g.x + g.width / 2;

  // Monumental moonlight-gold beacon soaring toward the storm clouds
  const beaconGrad = ctx.createLinearGradient(cx, g.y - 280, cx, g.y + g.height);
  beaconGrad.addColorStop(0, 'rgba(245, 208, 107, 0)');
  beaconGrad.addColorStop(0.5, 'rgba(203, 213, 225, 0.14)');
  beaconGrad.addColorStop(1, 'rgba(245, 208, 107, 0.42)');
  ctx.fillStyle = beaconGrad;
  ctx.fillRect(cx - 56, g.y - 280, 112, g.height + 280);

  // Inner radiant citadel portal glow
  const portalGrad = ctx.createLinearGradient(cx, g.y + 52, cx, g.y + g.height);
  portalGrad.addColorStop(0, '#FFFBEB');
  portalGrad.addColorStop(0.42, '#D4AF37');
  portalGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = portalGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 42, g.y + g.height);
  ctx.lineTo(cx - 42, g.y + 96);
  ctx.arc(cx, g.y + 96, 42, Math.PI, Math.PI * 2);
  ctx.lineTo(cx + 42, g.y + g.height);
  ctx.closePath();
  ctx.fill();

  // Concentric spinning ancient Elven Ring-script vortex rings
  ctx.save();
  ctx.translate(cx, g.y + 124);
  ctx.rotate(time * 1.1);
  ctx.strokeStyle = 'rgba(255, 248, 214, 0.78)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([14, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(-time * 2.2);
  ctx.strokeStyle = 'rgba(249, 115, 22, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Towering white-slate Elven Citadel twin pillars
  const stoneGrad = ctx.createLinearGradient(g.x, g.y, g.x + 28, g.y);
  stoneGrad.addColorStop(0, '#CBD5E1');
  stoneGrad.addColorStop(0.45, '#64748B');
  stoneGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = stoneGrad;
  drawRoundedRect(ctx, g.x + 4, g.y + 30, 30, g.height - 30, 4);
  ctx.fill();
  drawRoundedRect(ctx, g.x + g.width - 34, g.y + 30, 30, g.height - 30, 4);
  ctx.fill();

  // Carved glowing gold runes down the citadel pillars
  ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
  for (let ry = g.y + 84; ry < g.y + g.height - 22; ry += 30) {
    drawStarPath(ctx, g.x + 19, ry, 4, 4.4, 1.4);
    ctx.fill();
    drawStarPath(ctx, g.x + g.width - 19, ry, 4, 4.4, 1.4);
    ctx.fill();
  }

  // Carved archway lintel with gold trim
  ctx.fillStyle = '#334155';
  drawRoundedRect(ctx, g.x + 10, g.y + 42, g.width - 20, 24, 6);
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Sharp Gothic-Elven spire roofs
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.moveTo(g.x - 2, g.y + 32);
  ctx.lineTo(g.x + 19, g.y - 20);
  ctx.lineTo(g.x + 40, g.y + 32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(g.x + g.width - 40, g.y + 32);
  ctx.lineTo(g.x + g.width - 19, g.y - 20);
  ctx.lineTo(g.x + g.width + 2, g.y + 32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Blazing twin war-beacons on top of both gate towers
  const flicker = Math.sin(time * 11) * 3;
  for (const bx of [g.x + 19, g.x + g.width - 19]) {
    const fy = g.y - 22;
    const fg = ctx.createRadialGradient(bx, fy, 1, bx, fy, 26);
    fg.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
    fg.addColorStop(0.5, 'rgba(249, 115, 22, 0.45)');
    fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(bx, fy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(bx - 6, fy + 2);
    ctx.quadraticCurveTo(bx, fy - 14 - Math.abs(flicker), bx + 6, fy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.moveTo(bx - 3, fy + 2);
    ctx.quadraticCurveTo(bx, fy - 8, bx + 3, fy + 2);
    ctx.closePath();
    ctx.fill();
  }

  // Crowning Golden Ring emblem above the Citadel archway
  const crownY = g.y + 8 + Math.sin(time * 2.8) * 4;
  ctx.strokeStyle = '#F5D06B';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(cx, crownY, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#FFFBEB';
  drawStarPath(ctx, cx, crownY, 8, 9, 4);
  ctx.fill();

  ctx.restore();
}
