import { ChevronLeft, ChevronRight, ChevronUp, Sparkles, Wind } from 'lucide-react';
import { PointerEvent, useState } from 'react';
import { SPELL_MANA_COST } from '../game/types';

interface TouchControlsProps {
  visible: boolean;
  mana: number;
  dashReady: number; // 0..1
  onLeftChange: (pressed: boolean) => void;
  onRightChange: (pressed: boolean) => void;
  onJumpChange: (pressed: boolean) => void;
  onAttackPress: () => void;
  onDashPress: () => void;
}

export function TouchControls({
  visible,
  mana,
  dashReady,
  onLeftChange,
  onRightChange,
  onJumpChange,
  onAttackPress,
  onDashPress,
}: TouchControlsProps) {
  const [activeLeft, setActiveLeft] = useState(false);
  const [activeRight, setActiveRight] = useState(false);
  const [activeJump, setActiveJump] = useState(false);

  if (!visible) return null;

  const canCast = mana >= SPELL_MANA_COST;
  const canDash = dashReady >= 0.99;

  const bindPress =
    (
      setActive: (v: boolean) => void,
      notify: (v: boolean) => void
    ) => ({
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        setActive(true);
        notify(true);
      },
      onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
        e.preventDefault();
        setActive(false);
        notify(false);
      },
      onPointerCancel: () => {
        setActive(false);
        notify(false);
      },
      onPointerLeave: (e: PointerEvent<HTMLButtonElement>) => {
        if (e.buttons === 0) {
          setActive(false);
          notify(false);
        }
      },
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    });

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-4 pb-4 sm:px-8 sm:pb-6"
      style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto flex max-w-5xl items-end justify-between gap-2">
        {/* Left & Right forged steel directional controls */}
        <div className="pointer-events-auto flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            aria-label="เดินไปทางซ้าย"
            data-active={activeLeft}
            {...bindPress(setActiveLeft, onLeftChange)}
            className="game-touch-btn game-touch-dir flex h-15 w-15 sm:h-[70px] sm:w-[70px] items-center justify-center rounded-full text-[#F5D06B] backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FEF08A]"
          >
            <ChevronLeft className="h-8 w-8 sm:h-9 sm:w-9 -ml-0.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]" strokeWidth={2.6} />
          </button>

          <button
            type="button"
            aria-label="เดินไปทางขวา"
            data-active={activeRight}
            {...bindPress(setActiveRight, onRightChange)}
            className="game-touch-btn game-touch-dir flex h-15 w-15 sm:h-[70px] sm:w-[70px] items-center justify-center rounded-full text-[#F5D06B] backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FEF08A]"
          >
            <ChevronRight className="h-8 w-8 sm:h-9 sm:w-9 -mr-0.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]" strokeWidth={2.6} />
          </button>
        </div>

        {/* Right cluster: Magic Bolt, Dash, and Golden Ring Jump orb */}
        <div className="pointer-events-auto flex items-end gap-2.5 sm:gap-3.5">
          <button
            type="button"
            aria-label="พุ่งหลบ (Shift)"
            onPointerDown={(e) => {
              e.preventDefault();
              onDashPress();
            }}
            onContextMenu={(e) => e.preventDefault()}
            className={`game-touch-btn game-touch-dir relative flex h-13 w-13 sm:h-15 sm:w-15 flex-col items-center justify-center rounded-full backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FEF08A] ${
              canDash ? 'text-[#E2E8F0] opacity-100' : 'text-slate-500 opacity-60'
            }`}
          >
            <Wind className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.2} />
            <span className="text-[10px] font-medium leading-none mt-0.5">พุ่ง</span>
          </button>

          <button
            type="button"
            aria-label="ยิงเวทแสง (J)"
            onPointerDown={(e) => {
              e.preventDefault();
              onAttackPress();
            }}
            onContextMenu={(e) => e.preventDefault()}
            className={`game-touch-btn game-touch-dir relative flex h-14 w-14 sm:h-16 sm:w-16 flex-col items-center justify-center rounded-full backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FEF08A] ${
              canCast ? 'text-[#BAE6FD] opacity-100' : 'text-slate-500 opacity-55'
            }`}
          >
            <Sparkles className="h-5.5 w-5.5 sm:h-6 sm:w-6" strokeWidth={2.2} />
            <span className="text-[10px] font-medium leading-none mt-0.5">เวท</span>
          </button>

          <button
            type="button"
            aria-label="กระโดด (Space)"
            data-active={activeJump}
            {...bindPress(setActiveJump, onJumpChange)}
            className="game-touch-btn game-touch-jump flex h-[74px] w-[74px] sm:h-[84px] sm:w-[84px] flex-col items-center justify-center rounded-full backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <ChevronUp className="h-8 w-8 sm:h-9 sm:w-9 -mb-1" strokeWidth={3} />
            <span className="text-[11px] font-bold tracking-wide leading-none">
              กระโดด
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
