import { Crown, Flame, Gem, Heart, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onTogglePause: () => void;
  onToggleMute: () => void;
}

export function GameHud({ hud, onTogglePause, onToggleMute }: GameHudProps) {
  const isPlaying = hud.status === 'PLAYING' || hud.status === 'PAUSED';
  const lowHp = hud.hp === 1 && hud.status === 'PLAYING';
  const pct = Math.max(0, Math.min(100, Math.round(hud.progress * 100)));
  const manaPct = Math.max(0, Math.min(100, Math.round((hud.mana / hud.maxMana) * 100)));

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 px-3 pt-2.5 sm:px-5 sm:pt-3.5">
        <div className="epic-hud mx-auto flex max-w-5xl items-center justify-between gap-3 rounded-xl px-3.5 py-2 sm:px-4.5 sm:py-2.5">
          {/* Left: Hearts + Mana Gauge */}
          <div className="flex flex-col gap-1.5 shrink-0">
            <div
              className="flex items-center gap-1.5"
              role="img"
              aria-label={`พลังชีวิต ${hud.hp} จาก ${hud.maxHp}`}
            >
              {Array.from({ length: hud.maxHp }).map((_, i) => {
                const filled = i < hud.hp;
                return (
                  <Heart
                    key={i}
                    className={`h-4.5 w-4.5 sm:h-5.5 sm:w-5.5 transition-all duration-200 ${
                      filled
                        ? `fill-[#DC2626] text-[#FDE68A] drop-shadow-[0_0_8px_rgba(234,88,12,0.75)] ${
                            lowHp ? 'animate-danger-pulse' : ''
                          }`
                        : 'fill-white/6 text-slate-600 scale-90'
                    }`}
                    strokeWidth={1.8}
                  />
                );
              })}
              {hud.checkpointLit && (
                <span
                  className="ml-1 inline-flex items-center text-[#F5D06B]"
                  title="กองไฟคืนชีพทำงานอยู่"
                >
                  <Flame className="h-3.5 w-3.5 fill-current drop-shadow-[0_0_6px_rgba(249,115,22,0.9)]" />
                </span>
              )}
            </div>

            {/* Slim Mana / Spell Energy bar */}
            <div
              className="h-1.5 w-24 sm:w-28 overflow-hidden rounded-full bg-slate-900/90 ring-1 ring-sky-300/25"
              aria-label={`พลังเวท ${manaPct}%`}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#BAE6FD] to-[#FEF08A] transition-all duration-75"
                style={{ width: `${manaPct}%` }}
              />
            </div>
          </div>

          {/* Center: Relic Counter + Citadel Journey Track */}
          <div className="flex min-w-0 flex-1 items-center justify-center gap-3 sm:gap-5 max-w-sm">
            <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0 text-sm sm:text-base font-semibold tabular-nums text-[#FDE68A]">
              <Gem
                className="h-4 w-4 sm:h-5 sm:w-5 text-[#F5D06B] drop-shadow-[0_0_6px_rgba(212,175,55,0.65)] shrink-0"
                strokeWidth={2}
              />
              <span>
                {hud.crystalsCollected}
                <span className="text-slate-400 font-normal">/{hud.totalCrystals}</span>
              </span>
            </div>

            <div className="hidden sm:flex flex-1 max-w-[186px] items-center gap-2">
              <div
                className="relative flex h-2 flex-1 items-center rounded-full bg-slate-900/90 ring-1 ring-[#D4AF37]/35"
                aria-label={`ความคืบหน้า ${pct}%`}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#64748B] via-[#D4AF37] to-[#FEF08A] shadow-[0_0_10px_rgba(212,175,55,0.55)] transition-all duration-150"
                  style={{ width: `${Math.max(4, pct)}%` }}
                />
                {/* Mid-level beacon diamond mark */}
                <span
                  className={`absolute left-1/2 -translate-x-1/2 h-2.5 w-2.5 rotate-45 ring-1 transition-colors ${
                    hud.checkpointLit
                      ? 'bg-[#F97316] ring-[#FEF08A] shadow-[0_0_8px_rgba(249,115,22,0.9)]'
                      : 'bg-slate-700 ring-slate-400/50'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className="absolute -translate-x-1/2 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#F5D06B] text-[#170D02] shadow-[0_0_10px_rgba(249,115,22,0.85)] ring-1 ring-[#FFFBEB] transition-all duration-150"
                  style={{ left: `${Math.max(4, Math.min(96, pct))}%` }}
                  aria-hidden="true"
                >
                  <Flame className="h-2.5 w-2.5 fill-current" />
                </span>
              </div>
              <Crown
                className="h-4 w-4 shrink-0 text-[#F5D06B]"
                strokeWidth={2}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Right: Chiseled Gold Score + Combo + Utility Controls */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
            <div className="flex items-baseline gap-1.5 whitespace-nowrap tabular-nums">
              {hud.combo >= 2 && hud.status === 'PLAYING' && (
                <span className="font-display text-xs sm:text-sm font-bold text-[#FB923C] drop-shadow-[0_0_6px_rgba(249,115,22,0.85)] animate-pop-star">
                  x{hud.combo}
                </span>
              )}
              <span className="hidden sm:inline text-xs text-slate-400">คะแนน</span>
              <span className="font-display title-ring-gold text-xl sm:text-2xl font-bold leading-none">
                {hud.score}
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-1 border-l border-[#D4AF37]/25 pl-2">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={hud.muted ? 'เปิดเสียง' : 'ปิดเสียง'}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-[#F5D06B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D06B] transition-colors"
              >
                {hud.muted ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5" />}
              </button>

              {isPlaying && (
                <button
                  type="button"
                  onClick={onTogglePause}
                  aria-label={hud.status === 'PAUSED' ? 'เล่นต่อ' : 'พักเกม'}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-[#F5D06B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D06B] transition-colors"
                >
                  {hud.status === 'PAUSED' ? (
                    <Play className="h-4.5 w-4.5 fill-current" />
                  ) : (
                    <Pause className="h-4.5 w-4.5 fill-current" />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Subtle cinematic Act Zone announcement banner */}
      {hud.status === 'PLAYING' && hud.zoneBannerVisible && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-[76px] sm:top-[84px] z-10 flex justify-center px-4"
        >
          <div className="animate-shimmer-in text-center drop-shadow-[0_4px_18px_rgba(0,0,0,0.9)]">
            <div className="mx-auto mb-1 h-px w-28 bg-gradient-to-r from-transparent via-[#D4AF37]/80 to-transparent" />
            <div className="font-display title-ring-gold text-xl sm:text-2xl font-bold tracking-[0.12em]">
              {hud.zoneBannerTitle}
            </div>
            <div className="text-xs sm:text-sm text-slate-200 tracking-wide">
              {hud.zoneBannerSub}
            </div>
            <div className="mx-auto mt-1 h-px w-28 bg-gradient-to-r from-transparent via-[#D4AF37]/80 to-transparent" />
          </div>
        </div>
      )}
    </>
  );
}
