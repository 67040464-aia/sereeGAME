export type GameStatus = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
export type Difficulty = 'normal' | 'legend';

export type CrystalKind = 'pink' | 'blue' | 'gold';
export type MonsterKind = 'slime' | 'shroom' | 'moth';
export type ObstacleKind = 'log' | 'bramble';
export type WinReason = 'all_crystals' | 'reached_gate';

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  facing: 1 | -1;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpsRemaining: number;
  invincibleTimer: number;
  dashTimer: number;
  dashCooldown: number;
  dashDir: 1 | -1;
  attackCooldown: number;
  attackFlash: number;
  mana: number;
  maxMana: number;
  squashX: number;
  squashY: number;
  walkCycle: number;
  scarfWave: number;
  blinkTimer: number;
  wandGlow: number;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  trail: Array<{ x: number; y: number }>;
}

export interface HealingPotion {
  id: string;
  x: number;
  y: number;
  collected: boolean;
  bobOffset: number;
}

export interface CheckpointBeacon {
  x: number;
  y: number;
  lit: boolean;
  reviveUsed: boolean;
  flamePhase: number;
}

export interface Platform {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  style: 'moss' | 'rune';
  hasFlowers?: boolean;
  hasVines?: boolean;
  bobPhase?: number;
}

export interface Crystal {
  id: string;
  x: number;
  y: number;
  radius: number;
  kind: CrystalKind;
  points: number;
  collected: boolean;
  bobOffset: number;
  sparkleTimer: number;
}

export interface Monster {
  id: string;
  kind: MonsterKind;
  x: number;
  y: number;
  baseY: number;
  width: number;
  height: number;
  minX: number;
  maxX: number;
  vx: number;
  phase: number;
  facing: 1 | -1;
  defeated: boolean;
  squash: number;
  hitFlash: number;
}

export interface Obstacle {
  id: string;
  kind: ObstacleKind;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DecorProp {
  x: number;
  y: number;
  scale: number;
  kind:
    | 'mushroom_pink'
    | 'mushroom_blue'
    | 'flower'
    | 'lantern'
    | 'bush'
    | 'sign_post'
    | 'ruin_pillar'
    | 'banner';
  phase: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'star' | 'ring' | 'magic_circle';
  gravity: number;
  rotation?: number;
}

export interface Afterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  squashX: number;
  squashY: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface Firefly {
  x: number;
  y: number;
  radius: number;
  speedX: number;
  speedY: number;
  phase: number;
  hue: 'gold' | 'pink' | 'blue';
}

export interface StarSpec {
  x: number;
  y: number;
  size: number;
  phase: number;
  twinkleSpeed: number;
  isCross: boolean;
}

export interface FinishGate {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GameWorld {
  width: number;
  height: number;
  groundY: number;
  difficulty: Difficulty;
  player: PlayerState;
  platforms: Platform[];
  crystals: Crystal[];
  potions: HealingPotion[];
  projectiles: Projectile[];
  checkpoint: CheckpointBeacon;
  monsters: Monster[];
  obstacles: Obstacle[];
  decor: DecorProp[];
  particles: Particle[];
  afterimages: Afterimage[];
  shootingStars: ShootingStar[];
  floatingTexts: FloatingText[];
  fireflies: Firefly[];
  stars: StarSpec[];
  finishGate: FinishGate;
  cameraX: number;
  shakeTimer: number;
  shakeIntensity: number;
  elapsedTime: number;
  score: number;
  hp: number;
  maxHp: number;
  crystalsCollected: number;
  totalCrystals: number;
  monstersDefeated: number;
  winReason: WinReason | null;
  crystalCombo: number;
  crystalComboTimer: number;
  afterimageTimer: number;
  shootingStarTimer: number;
  currentZone: 0 | 1 | 2;
  zoneBannerTimer: number;
  zoneBannerTitle: string;
  zoneBannerSub: string;
  nextProjectileId: number;
}

export interface HudSnapshot {
  status: GameStatus;
  difficulty: Difficulty;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  dashReady: number; // 0..1
  checkpointLit: boolean;
  crystalsCollected: number;
  totalCrystals: number;
  progress: number;
  monstersDefeated: number;
  combo: number;
  starsEarned: number;
  zoneBannerTitle: string;
  zoneBannerSub: string;
  zoneBannerVisible: boolean;
  winReason: WinReason | null;
  elapsedSeconds: number;
  muted: boolean;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  attackPressed: boolean;
  dashPressed: boolean;
}

export const WORLD_WIDTH = 3680;
export const WORLD_HEIGHT = 560;
export const GROUND_Y = 438;
export const MAX_HP = 3;
export const MAX_MANA = 100;
export const SPELL_MANA_COST = 28;
export const DASH_COOLDOWN = 1.15;
