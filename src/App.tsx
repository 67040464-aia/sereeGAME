import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { OverlayScreens } from './components/OverlayScreens';
import { TouchControls } from './components/TouchControls';
import { stepWorld } from './game/engine';
import { createWorld } from './game/level';
import { getViewportWorldWidth, renderGame } from './game/renderer';
import { sound } from './game/sound';
import {
  DASH_COOLDOWN,
  Difficulty,
  GameStatus,
  GameWorld,
  HudSnapshot,
  InputState,
  MAX_HP,
  WORLD_HEIGHT,
} from './game/types';

const BACKDROP_URL = '/src/assets/images/lotr_forest_backdrop_1798194553960.jpg';
const BEST_SCORE_KEY = 'magic_adventure_best_score';

function readBestScore(): number {
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_KEY);
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(value: number): void {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(Math.floor(value)));
  } catch {
    // Ignore storage errors in private/restricted iframes.
  }
}

function computeStars(world: GameWorld): number {
  if (world.crystalsCollected >= world.totalCrystals || (world.score >= 250 && world.hp === world.maxHp)) {
    return 3;
  }
  if (world.crystalsCollected >= Math.ceil(world.totalCrystals * 0.5) || world.score >= 150) {
    return 2;
  }
  return 1;
}

function snapshotFromWorld(
  world: GameWorld,
  status: GameStatus,
  bestScore: number,
  isNewBest: boolean
): HudSnapshot {
  const progress = Math.max(
    0,
    Math.min(1, world.player.x / Math.max(1, world.finishGate.x))
  );
  const dashReady = Math.max(0, Math.min(1, 1 - world.player.dashCooldown / DASH_COOLDOWN));
  return {
    status,
    difficulty: world.difficulty,
    score: world.score,
    bestScore,
    isNewBest,
    hp: world.hp,
    maxHp: world.maxHp,
    mana: world.player.mana,
    maxMana: world.player.maxMana,
    dashReady,
    checkpointLit: world.checkpoint.lit,
    crystalsCollected: world.crystalsCollected,
    totalCrystals: world.totalCrystals,
    progress,
    monstersDefeated: world.monstersDefeated,
    combo: world.crystalComboTimer > 0 ? world.crystalCombo : 0,
    starsEarned: status === 'VICTORY' ? computeStars(world) : 0,
    zoneBannerTitle: world.zoneBannerTitle,
    zoneBannerSub: world.zoneBannerSub,
    zoneBannerVisible: world.zoneBannerTimer > 0,
    winReason: world.winReason,
    elapsedSeconds: Math.floor(world.elapsedTime),
    muted: sound.isMuted(),
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const difficultyRef = useRef<Difficulty>('normal');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');

  const worldRef = useRef<GameWorld>(createWorld('normal'));
  const statusRef = useRef<GameStatus>('TITLE_MENU');
  const bestScoreRef = useRef<number>(readBestScore());
  const isNewBestRef = useRef<boolean>(false);
  const backdropRef = useRef<HTMLImageElement | null>(null);
  const reducedMotionRef = useRef<boolean>(false);

  const keyInputRef = useRef({ left: false, right: false, jump: false });
  const touchInputRef = useRef({ left: false, right: false, jump: false });
  const pendingAttackRef = useRef(false);
  const pendingDashRef = useRef(false);
  const prevJumpHeldRef = useRef(false);

  const lastHudSyncRef = useRef({
    status: 'TITLE_MENU' as GameStatus,
    score: 0,
    hp: MAX_HP,
    manaBucket: 20,
    dashBucket: 10,
    checkpointLit: false,
    zoneVisible: true,
    zoneTitle: '',
    crystals: 0,
    combo: 0,
    progressBucket: 0,
    muted: sound.isMuted(),
  });

  const [hud, setHud] = useState<HudSnapshot>(() =>
    snapshotFromWorld(worldRef.current, 'TITLE_MENU', bestScoreRef.current, false)
  );

  const syncHud = useCallback((force: boolean = false) => {
    const world = worldRef.current;
    const status = statusRef.current;
    const progress = Math.max(0, Math.min(1, world.player.x / Math.max(1, world.finishGate.x)));
    const progressBucket = Math.round(progress * 50);
    const manaBucket = Math.round(world.player.mana / 5);
    const dashReady = Math.max(0, Math.min(1, 1 - world.player.dashCooldown / DASH_COOLDOWN));
    const dashBucket = Math.round(dashReady * 10);
    const zoneVisible = world.zoneBannerTimer > 0;
    const combo = world.crystalComboTimer > 0 ? world.crystalCombo : 0;
    const muted = sound.isMuted();
    const prev = lastHudSyncRef.current;

    if (
      !force &&
      prev.status === status &&
      prev.score === world.score &&
      prev.hp === world.hp &&
      prev.manaBucket === manaBucket &&
      prev.dashBucket === dashBucket &&
      prev.checkpointLit === world.checkpoint.lit &&
      prev.zoneVisible === zoneVisible &&
      prev.zoneTitle === world.zoneBannerTitle &&
      prev.crystals === world.crystalsCollected &&
      prev.combo === combo &&
      prev.progressBucket === progressBucket &&
      prev.muted === muted
    ) {
      return;
    }

    lastHudSyncRef.current = {
      status,
      score: world.score,
      hp: world.hp,
      manaBucket,
      dashBucket,
      checkpointLit: world.checkpoint.lit,
      zoneVisible,
      zoneTitle: world.zoneBannerTitle,
      crystals: world.crystalsCollected,
      combo,
      progressBucket,
      muted,
    };

    setHud(snapshotFromWorld(world, status, bestScoreRef.current, isNewBestRef.current));
  }, []);

  const resetInputs = useCallback(() => {
    keyInputRef.current = { left: false, right: false, jump: false };
    touchInputRef.current = { left: false, right: false, jump: false };
    pendingAttackRef.current = false;
    pendingDashRef.current = false;
    prevJumpHeldRef.current = false;
  }, []);

  const handleDifficultyChange = useCallback((next: Difficulty) => {
    difficultyRef.current = next;
    setDifficulty(next);
    sound.unlock();
    sound.playButton();
  }, []);

  const startGame = useCallback(() => {
    sound.unlock();
    sound.playButton();
    resetInputs();
    worldRef.current = createWorld(difficultyRef.current);
    isNewBestRef.current = false;
    statusRef.current = 'PLAYING';
    syncHud(true);
  }, [resetInputs, syncHud]);

  const togglePause = useCallback(() => {
    sound.unlock();
    if (statusRef.current === 'PLAYING') {
      sound.playButton();
      resetInputs();
      statusRef.current = 'PAUSED';
      syncHud(true);
    } else if (statusRef.current === 'PAUSED') {
      sound.playButton();
      statusRef.current = 'PLAYING';
      syncHud(true);
    }
  }, [resetInputs, syncHud]);

  const toggleMute = useCallback(() => {
    sound.toggleMute();
    syncHud(true);
  }, [syncHud]);

  useEffect(() => {
    const img = new Image();
    img.src = BACKDROP_URL;
    backdropRef.current = img;

    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq) {
      reducedMotionRef.current = mq.matches;
      const listener = (e: MediaQueryListEvent) => {
        reducedMotionRef.current = e.matches;
      };
      mq.addEventListener('change', listener);
      return () => mq.removeEventListener('change', listener);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', ' '].includes(e.key) || e.code === 'Space') {
        e.preventDefault();
      }

      if (e.code === 'KeyM') {
        toggleMute();
        return;
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (statusRef.current === 'PLAYING' || statusRef.current === 'PAUSED') {
          togglePause();
        }
        return;
      }

      if (
        e.code === 'Enter' &&
        (statusRef.current === 'TITLE_MENU' ||
          statusRef.current === 'VICTORY' ||
          statusRef.current === 'GAME_OVER')
      ) {
        startGame();
        return;
      }

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keyInputRef.current.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keyInputRef.current.right = true;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        sound.unlock();
        keyInputRef.current.jump = true;
      }
      if (!e.repeat && (e.code === 'KeyJ' || e.code === 'KeyX' || e.code === 'KeyF')) {
        sound.unlock();
        pendingAttackRef.current = true;
      }
      if (!e.repeat && (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK')) {
        sound.unlock();
        pendingDashRef.current = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keyInputRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keyInputRef.current.right = false;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        keyInputRef.current.jump = false;
      }
    };

    const onBlur = () => resetInputs();

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [resetInputs, startGame, toggleMute, togglePause]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssW = window.innerWidth;
    let cssH = window.innerHeight;

    const resize = () => {
      cssW = window.innerWidth;
      cssH = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(cssW * dpr));
      canvas.height = Math.max(1, Math.floor(cssH * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.04, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const jumpHeld = keyInputRef.current.jump || touchInputRef.current.jump;
      const input: InputState = {
        left: keyInputRef.current.left || touchInputRef.current.left,
        right: keyInputRef.current.right || touchInputRef.current.right,
        jumpHeld,
        jumpPressed: jumpHeld && !prevJumpHeldRef.current,
        attackPressed: pendingAttackRef.current,
        dashPressed: pendingDashRef.current,
      };
      pendingAttackRef.current = false;
      pendingDashRef.current = false;
      prevJumpHeldRef.current = jumpHeld;

      const viewW = getViewportWorldWidth(cssW, cssH, WORLD_HEIGHT);
      const prevStatus = statusRef.current;
      const result = stepWorld(worldRef.current, input, prevStatus, dt, viewW);

      if (result.nextStatus !== prevStatus) {
        statusRef.current = result.nextStatus;
        if (result.nextStatus === 'VICTORY' || result.nextStatus === 'GAME_OVER') {
          resetInputs();
          if (worldRef.current.score > bestScoreRef.current) {
            bestScoreRef.current = worldRef.current.score;
            isNewBestRef.current = true;
            saveBestScore(bestScoreRef.current);
          }
        }
        syncHud(true);
      } else {
        syncHud(false);
      }

      renderGame(ctx, {
        world: worldRef.current,
        backdrop: backdropRef.current,
        canvasWidth: cssW,
        canvasHeight: cssH,
        reducedMotion: reducedMotionRef.current,
      });

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [resetInputs, syncHud]);

  const handleTouchLeft = useCallback((pressed: boolean) => {
    sound.unlock();
    touchInputRef.current.left = pressed;
  }, []);

  const handleTouchRight = useCallback((pressed: boolean) => {
    sound.unlock();
    touchInputRef.current.right = pressed;
  }, []);

  const handleTouchJump = useCallback((pressed: boolean) => {
    sound.unlock();
    touchInputRef.current.jump = pressed;
  }, []);

  const handleTouchAttack = useCallback(() => {
    sound.unlock();
    pendingAttackRef.current = true;
  }, []);

  const handleTouchDash = useCallback(() => {
    sound.unlock();
    pendingDashRef.current = true;
  }, []);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#080C16]">
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-label="ฉากเกมผจญภัยโลกเวทมนตร์"
      />

      <GameHud
        hud={hud}
        onTogglePause={togglePause}
        onToggleMute={toggleMute}
      />

      <TouchControls
        visible={hud.status === 'PLAYING'}
        mana={hud.mana}
        dashReady={hud.dashReady}
        onLeftChange={handleTouchLeft}
        onRightChange={handleTouchRight}
        onJumpChange={handleTouchJump}
        onAttackPress={handleTouchAttack}
        onDashPress={handleTouchDash}
      />

      <OverlayScreens
        hud={hud}
        difficulty={difficulty}
        onDifficultyChange={handleDifficultyChange}
        onStart={startGame}
        onResume={togglePause}
        onRestart={startGame}
      />
    </main>
  );
}
