import {
  Crystal,
  CrystalKind,
  DecorProp,
  Difficulty,
  Firefly,
  GameWorld,
  GROUND_Y,
  HealingPotion,
  MAX_HP,
  MAX_MANA,
  Monster,
  Obstacle,
  Platform,
  StarSpec,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './types';

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function createWorld(difficulty: Difficulty = 'normal'): GameWorld {
  const speedScale = difficulty === 'legend' ? 1.32 : 1;

  const platforms: Platform[] = [
    // Act I: Mistwood Trail
    { id: 'p1', x: 350, y: GROUND_Y - 78, width: 145, height: 26, style: 'moss', hasVines: true },
    { id: 'p2', x: 565, y: GROUND_Y - 128, width: 136, height: 26, style: 'rune', bobPhase: 0.4 },
    { id: 'p3', x: 785, y: GROUND_Y - 82, width: 160, height: 26, style: 'moss', hasVines: true },

    // Act II: Ruined Causeway (near the mid-level Beacon)
    { id: 'p4', x: 1110, y: GROUND_Y - 96, width: 150, height: 26, style: 'rune', bobPhase: 1.2 },
    { id: 'p5', x: 1335, y: GROUND_Y - 154, width: 142, height: 26, style: 'rune', bobPhase: 2.1 },
    { id: 'p6', x: 1555, y: GROUND_Y - 94, width: 160, height: 26, style: 'moss', hasVines: true },
    { id: 'p7', x: 1965, y: GROUND_Y - 120, width: 145, height: 26, style: 'rune', bobPhase: 0.9 },
    { id: 'p8', x: 2195, y: GROUND_Y - 86, width: 155, height: 26, style: 'moss', hasVines: true },

    // Act III: Citadel Approach
    { id: 'p9', x: 2495, y: GROUND_Y - 108, width: 148, height: 26, style: 'rune', bobPhase: 1.7 },
    { id: 'p10', x: 2720, y: GROUND_Y - 162, width: 140, height: 26, style: 'rune', bobPhase: 2.8 },
    { id: 'p11', x: 2950, y: GROUND_Y - 102, width: 158, height: 26, style: 'moss', hasVines: true },
  ];

  platforms.forEach((p, i) => {
    const jitterY = Math.round(randRange(-8, 8));
    const jitterX = Math.round(randRange(-12, 12));
    p.y = Math.max(GROUND_Y - 178, Math.min(GROUND_Y - 70, p.y + jitterY));
    if (i > 0) p.x += jitterX;
  });

  // Ground obstacles (solid mossy ruin blocks + ember-lit obsidian spikes)
  const obstacleZones = [
    { minX: 485, maxX: 525 },
    { minX: 965, maxX: 1035 },
    { minX: 1455, maxX: 1525 },
    { minX: 2075, maxX: 2145 },
    { minX: 2615, maxX: 2675 },
    { minX: 3095, maxX: 3165 },
  ];

  const obstacles: Obstacle[] = obstacleZones.map((zone, idx) => {
    const kind = idx % 2 === 0 ? 'log' : 'bramble';
    const width = kind === 'log' ? 50 : 48;
    const height = kind === 'log' ? 30 : 34;
    return {
      id: `obs-${idx}`,
      kind,
      x: Math.round(randRange(zone.minX, zone.maxX)),
      y: GROUND_Y - height,
      width,
      height,
    };
  });

  // Relics (18 total: Golden Rings, Elven Star-Shards, Ember-Rubies)
  const crystals: Crystal[] = [];
  let cId = 0;
  const addCrystal = (x: number, y: number, forcedKind?: CrystalKind) => {
    const kind: CrystalKind =
      forcedKind ?? (Math.random() < 0.24 ? 'gold' : Math.random() < 0.5 ? 'pink' : 'blue');
    crystals.push({
      id: `cry-${cId++}`,
      x: Math.round(x),
      y: Math.round(y),
      radius: kind === 'gold' ? 16 : 14,
      kind,
      points: kind === 'gold' ? 25 : 10,
      collected: false,
      bobOffset: randRange(0, Math.PI * 2),
      sparkleTimer: randRange(0, 1.2),
    });
  };

  addCrystal(245, GROUND_Y - 58, 'blue');
  platforms.forEach((p, idx) => {
    const isHigh = p.y < GROUND_Y - 120;
    const offsetX = randRange(-p.width * 0.22, p.width * 0.22);
    const kind: CrystalKind | undefined = isHigh && (idx === 4 || idx === 9) ? 'gold' : undefined;
    addCrystal(p.x + p.width / 2 + offsetX, p.y - randRange(36, 48), kind);
  });

  addCrystal(obstacles[1].x + obstacles[1].width / 2, GROUND_Y - 114, 'blue');
  addCrystal(obstacles[3].x + obstacles[3].width / 2, GROUND_Y - 118, 'gold');
  addCrystal(1685 + randRange(-20, 20), GROUND_Y - 56, 'pink');
  addCrystal(2340 + randRange(-25, 25), GROUND_Y - 64, 'pink');
  addCrystal(2870 + randRange(-20, 20), GROUND_Y - 62, 'blue');
  addCrystal(3235 + randRange(-20, 20), GROUND_Y - 72, 'gold');

  // Elven Healing Flasks placed along rewarding high/mid spots
  const potions: HealingPotion[] = [
    {
      id: 'pot-1',
      x: platforms[4].x + platforms[4].width * 0.5,
      y: platforms[4].y - 84,
      collected: false,
      bobOffset: 0.3,
    },
    {
      id: 'pot-2',
      x: platforms[9].x + platforms[9].width * 0.5,
      y: platforms[9].y - 84,
      collected: false,
      bobOffset: 1.8,
    },
  ];

  // Shadow Wraiths, Armored Goblins & Fell Ravens patrolling the 3 acts
  const monsters: Monster[] = [
    {
      id: 'm1',
      kind: 'slime',
      x: randRange(610, 710),
      y: GROUND_Y - 38,
      baseY: GROUND_Y - 38,
      width: 44,
      height: 38,
      minX: 560,
      maxX: 800,
      vx: 52 * speedScale,
      phase: randRange(0, Math.PI * 2),
      facing: 1,
      defeated: false,
      squash: 1,
      hitFlash: 0,
    },
    {
      id: 'm2',
      kind: 'moth',
      x: randRange(890, 960),
      y: GROUND_Y - 166,
      baseY: GROUND_Y - 166,
      width: 46,
      height: 32,
      minX: 830,
      maxX: 1080,
      vx: 64 * speedScale,
      phase: randRange(0, Math.PI * 2),
      facing: -1,
      defeated: false,
      squash: 1,
      hitFlash: 0,
    },
    {
      id: 'm3',
      kind: 'shroom',
      x: randRange(1210, 1340),
      y: GROUND_Y - 40,
      baseY: GROUND_Y - 40,
      width: 42,
      height: 40,
      minX: 1140,
      maxX: 1410,
      vx: 48 * speedScale,
      phase: randRange(0, Math.PI * 2),
      facing: 1,
      defeated: false,
      squash: 1,
      hitFlash: 0,
    },
    {
      id: 'm4',
      kind: 'slime',
      x: randRange(1620, 1740),
      y: GROUND_Y - 38,
      baseY: GROUND_Y - 38,
      width: 44,
      height: 38,
      minX: 1560,
      maxX: 1780,
      vx: -64 * speedScale,
      phase: randRange(0, Math.PI * 2),
      facing: -1,
      defeated: false,
      squash: 1,
      hitFlash: 0,
    },
    {
      id: 'm5',
      kind: 'moth',
      x: randRange(2220, 2360),
      y: GROUND_Y - 152,
      baseY: GROUND_Y - 152,
      width: 46,
      height: 32,
      minX: 2150,
      maxX: 2440,
      vx: 72 * speedScale,
      phase: randRange(0, Math.PI * 2),
      facing: 1,
      defeated: false,
      squash: 1,
      hitFlash: 0,
    },
    {
      id: 'm6',
      kind: 'shroom',
      x: randRange(2360, 2500),
      y: GROUND_Y - 40,
      baseY: GROUND_Y - 40,
      width: 42,
      height: 40,
      minX: 2290,
      maxX: 2560,
      vx: 54 * speedScale,
      phase: randRange(0, Math.PI * 2),
      facing: -1,
      defeated: false,
      squash: 1,
      hitFlash: 0,
    },
    {
      id: 'm7',
      kind: 'slime',
      x: randRange(2780, 2940),
      y: GROUND_Y - 38,
      baseY: GROUND_Y - 38,
      width: 44,
      height: 38,
      minX: 2710,
      maxX: 3020,
      vx: 70 * speedScale,
      phase: randRange(0, Math.PI * 2),
      facing: 1,
      defeated: false,
      squash: 1,
      hitFlash: 0,
    },
    {
      id: 'm8',
      kind: 'moth',
      x: randRange(3050, 3220),
      y: GROUND_Y - 144,
      baseY: GROUND_Y - 144,
      width: 46,
      height: 32,
      minX: 2960,
      maxX: 3290,
      vx: -76 * speedScale,
      phase: randRange(0, Math.PI * 2),
      facing: -1,
      defeated: false,
      squash: 1,
      hitFlash: 0,
    },
  ];

  // Rich storytelling props across the 3 zones
  const decor: DecorProp[] = [
    { x: 185, y: GROUND_Y, scale: 1, kind: 'sign_post', phase: 0 },
    // Broken Elven ruined pillars in Act II
    { x: 1200, y: GROUND_Y, scale: 1.05, kind: 'ruin_pillar', phase: 0.4 },
    { x: 1640, y: GROUND_Y, scale: 0.85, kind: 'ruin_pillar', phase: 1.1 },
    { x: 2150, y: GROUND_Y, scale: 1.15, kind: 'ruin_pillar', phase: 0.7 },
    // Royal Citadel banners lining Act III approach
    { x: 2690, y: GROUND_Y, scale: 1, kind: 'banner', phase: 0.2 },
    { x: 2920, y: GROUND_Y, scale: 1.06, kind: 'banner', phase: 1.3 },
    { x: 3240, y: GROUND_Y, scale: 1.1, kind: 'banner', phase: 0.8 },
  ];

  for (let x = 80; x < WORLD_WIDTH - 260; x += randRange(96, 158)) {
    const kind = pick<DecorProp['kind']>([
      'mushroom_pink',
      'mushroom_blue',
      'flower',
      'lantern',
      'bush',
    ]);
    decor.push({
      x: Math.round(x),
      y: GROUND_Y,
      scale: randRange(0.8, 1.2),
      kind,
      phase: randRange(0, Math.PI * 2),
    });
  }

  // Drifting embers and silver motes
  const fireflies: Firefly[] = [];
  for (let i = 0; i < 64; i++) {
    fireflies.push({
      x: randRange(0, WORLD_WIDTH),
      y: randRange(65, GROUND_Y - 22),
      radius: randRange(1.6, 3.6),
      speedX: randRange(-16, 16),
      speedY: randRange(-18, -4), // gently rising ember feel!
      phase: randRange(0, Math.PI * 2),
      hue: pick(['gold', 'gold', 'pink', 'blue'] as const),
    });
  }

  const stars: StarSpec[] = [];
  for (let i = 0; i < 72; i++) {
    stars.push({
      x: randRange(0, 1),
      y: randRange(0.03, 0.56),
      size: randRange(1.0, 2.5),
      phase: randRange(0, Math.PI * 2),
      twinkleSpeed: randRange(1.2, 3.0),
      isCross: Math.random() < 0.18,
    });
  }

  return {
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    groundY: GROUND_Y,
    difficulty,
    player: {
      x: 110,
      y: GROUND_Y - 56,
      vx: 0,
      vy: 0,
      width: 34,
      height: 56,
      facing: 1,
      onGround: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpsRemaining: 2,
      invincibleTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashDir: 1,
      attackCooldown: 0,
      attackFlash: 0,
      mana: MAX_MANA,
      maxMana: MAX_MANA,
      squashX: 1,
      squashY: 1,
      walkCycle: 0,
      scarfWave: 0,
      blinkTimer: randRange(1.5, 4),
      wandGlow: 0,
    },
    platforms,
    crystals,
    potions,
    projectiles: [],
    checkpoint: {
      x: 1850,
      y: GROUND_Y,
      lit: false,
      reviveUsed: false,
      flamePhase: 0,
    },
    monsters,
    obstacles,
    decor,
    particles: [],
    afterimages: [],
    shootingStars: [],
    floatingTexts: [],
    fireflies,
    stars,
    finishGate: {
      x: 3360,
      y: GROUND_Y - 190,
      width: 148,
      height: 190,
    },
    cameraX: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    elapsedTime: 0,
    score: 0,
    hp: MAX_HP,
    maxHp: MAX_HP,
    crystalsCollected: 0,
    totalCrystals: crystals.length,
    monstersDefeated: 0,
    winReason: null,
    crystalCombo: 0,
    crystalComboTimer: 0,
    afterimageTimer: 0,
    shootingStarTimer: 1.6,
    currentZone: 0,
    zoneBannerTimer: 2.8,
    zoneBannerTitle: 'Mistwood Trail',
    zoneBannerSub: 'ป่าหมอกโบราณ',
    nextProjectileId: 1,
  };
}
