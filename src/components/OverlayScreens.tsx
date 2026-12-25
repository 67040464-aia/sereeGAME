import { Flame, Play, RotateCcw, Star } from 'lucide-react';
import { useState } from 'react';
import { Difficulty, HudSnapshot } from '../game/types';

const WIZARD_PORTRAIT_URL = '/src/assets/images/lotr_wizard_portrait_1798194553608.jpg';

interface OverlayScreensProps {
  hud: HudSnapshot;
  difficulty: Difficulty;
  onDifficultyChange: (d: Difficulty) => void;
  onStart: () => void;
  onResume: () => void;
  onRestart: () => void;
}

function CornerFiligree() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
      <svg className="absolute top-2.5 left-2.5 h-7 w-7 text-[#D4AF37]/65" viewBox="0 0 28 28" fill="none">
        <path d="M2 16V4C2 2.9 2.9 2 4 2H16" stroke="currentColor" strokeWidth="1.5" />
        <path d="M6 11V6H11" stroke="currentColor" strokeWidth="1" opacity="0.65" />
        <circle cx="4.5" cy="4.5" r="1.4" fill="currentColor" />
      </svg>
      <svg className="absolute top-2.5 right-2.5 h-7 w-7 text-[#D4AF37]/65 -scale-x-100" viewBox="0 0 28 28" fill="none">
        <path d="M2 16V4C2 2.9 2.9 2 4 2H16" stroke="currentColor" strokeWidth="1.5" />
        <path d="M6 11V6H11" stroke="currentColor" strokeWidth="1" opacity="0.65" />
        <circle cx="4.5" cy="4.5" r="1.4" fill="currentColor" />
      </svg>
      <svg className="absolute bottom-2.5 left-2.5 h-7 w-7 text-[#D4AF37]/65 -scale-y-100" viewBox="0 0 28 28" fill="none">
        <path d="M2 16V4C2 2.9 2.9 2 4 2H16" stroke="currentColor" strokeWidth="1.5" />
        <path d="M6 11V6H11" stroke="currentColor" strokeWidth="1" opacity="0.65" />
        <circle cx="4.5" cy="4.5" r="1.4" fill="currentColor" />
      </svg>
      <svg className="absolute bottom-2.5 right-2.5 h-7 w-7 text-[#D4AF37]/65 -scale-x-100 -scale-y-100" viewBox="0 0 28 28" fill="none">
        <path d="M2 16V4C2 2.9 2.9 2 4 2H16" stroke="currentColor" strokeWidth="1.5" />
        <path d="M6 11V6H11" stroke="currentColor" strokeWidth="1" opacity="0.65" />
        <circle cx="4.5" cy="4.5" r="1.4" fill="currentColor" />
      </svg>
    </div>
  );
}

function RelicDivider() {
  return (
    <div aria-hidden="true" className="mx-auto my-3 flex w-48 items-center gap-2.5">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#D4AF37]/75" />
      <svg className="h-3.5 w-3.5 text-[#F5D06B]" viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8" r="5" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="8" cy="8" r="1.8" fill="currentColor" />
      </svg>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#D4AF37]/75" />
    </div>
  );
}

export function OverlayScreens({
  hud,
  difficulty,
  onDifficultyChange,
  onStart,
  onResume,
  onRestart,
}: OverlayScreensProps) {
  const [portraitFailed, setPortraitFailed] = useState(false);

  if (hud.status === 'PLAYING') return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#04070E]/62 px-4 py-6 backdrop-blur-[4px]">
      <div className="epic-panel animate-shimmer-in relative w-full max-w-sm rounded-2xl px-6 py-6 text-center sm:max-w-md sm:px-9 sm:py-8">
        <CornerFiligree />

        {hud.status === 'TITLE_MENU' && (
          <>
            <div className="animate-float-slow relative mx-auto mb-4 flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
              <div
                aria-hidden="true"
                className="animate-spin-slow absolute inset-0 rounded-full border border-dashed border-[#D4AF37]/75"
              />
              <div
                aria-hidden="true"
                className="absolute inset-1.5 rounded-full bg-gradient-to-br from-[#F5D06B]/30 via-[#F97316]/20 to-transparent blur-md"
              />
              <div className="relative h-20 w-20 overflow-hidden rounded-full bg-[#0F172A] ring-2 ring-[#D4AF37] shadow-2xl shadow-black/60 sm:h-24 sm:w-24">
                {!portraitFailed ? (
                  <img
                    src={WIZARD_PORTRAIT_URL}
                    alt="จอมเวทพเนจร"
                    referrerPolicy="no-referrer"
                    onError={() => setPortraitFailed(true)}
                    className="h-full w-full object-cover object-top scale-[1.08]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#F5D06B]">
                    <Flame className="h-9 w-9" />
                  </div>
                )}
              </div>
            </div>

            <h1 className="font-display title-ring-gold text-3xl font-bold tracking-[0.06em] sm:text-4xl leading-tight [text-wrap:balance]">
              MAGIC ADVENTURE
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-300 sm:text-base tracking-wide">
              ผจญภัยแห่งดินแดนเงาและแสงดาว
            </p>

            <RelicDivider />

            <p className="mx-auto max-w-xs text-sm leading-relaxed text-slate-300">
              ยิงเวทแสง ฝ่าภูตเงา จุดกองไฟคืนชีพ และมุ่งสู่ประตูปราสาทศิลาขาว
            </p>

            {/* Clean interactive difficulty selector */}
            <div
              role="group"
              aria-label="เลือกระดับความท้าทาย"
              className="mx-auto mt-4 grid max-w-[260px] grid-cols-2 gap-1 rounded-xl bg-black/35 p-1 ring-1 ring-[#D4AF37]/25"
            >
              <button
                type="button"
                onClick={() => onDifficultyChange('normal')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  difficulty === 'normal'
                    ? 'bg-[#D4AF37] text-[#140C02]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                นักผจญภัย
              </button>
              <button
                type="button"
                onClick={() => onDifficultyChange('legend')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  difficulty === 'legend'
                    ? 'bg-[#EA580C] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                ตำนาน ×1.5
              </button>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs text-slate-400">
              <span>← → เดิน</span>
              <span aria-hidden="true">·</span>
              <span>Space กระโดด</span>
              <span aria-hidden="true">·</span>
              <span>J ยิงเวท</span>
              <span aria-hidden="true">·</span>
              <span>Shift พุ่งหลบ</span>
            </div>

            {hud.bestScore > 0 && (
              <p className="mt-2 text-xs tabular-nums text-[#F5D06B]">
                สถิติสูงสุด {hud.bestScore}
              </p>
            )}

            <button
              type="button"
              onClick={onStart}
              className="gold-cta mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-lg font-bold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Play className="h-5 w-5 fill-current" />
              เริ่มการผจญภัย
            </button>
          </>
        )}

        {hud.status === 'PAUSED' && (
          <>
            <h2 className="font-display title-ring-gold text-3xl font-bold tracking-[0.05em]">
              พักการเดินทาง
            </h2>
            <RelicDivider />
            <p className="text-sm text-slate-300">
              รวบรวมพลัง แล้วออกเดินทางต่อได้ทุกเมื่อ
            </p>
            <div className="mt-6 flex flex-col gap-3.5">
              <button
                type="button"
                onClick={onResume}
                className="gold-cta inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-base font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Play className="h-5 w-5 fill-current" />
                เล่นต่อ
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800/80 px-6 py-3 text-base font-semibold text-slate-100 ring-1 ring-[#D4AF37]/30 transition-colors hover:bg-slate-700/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5D06B]"
              >
                <RotateCcw className="h-4.5 w-4.5" />
                เริ่มใหม่
              </button>
            </div>
          </>
        )}

        {hud.status === 'VICTORY' && (
          <>
            <div className="mx-auto mb-3 flex items-end justify-center gap-2.5">
              {[1, 2, 3].map((idx) => {
                const earned = idx <= hud.starsEarned;
                const isCenter = idx === 2;
                return (
                  <Star
                    key={idx}
                    style={{ animationDelay: `${(idx - 1) * 110}ms` }}
                    className={`animate-pop-star ${
                      isCenter ? 'h-12 w-12 -translate-y-1.5' : 'h-9 w-9'
                    } ${
                      earned
                        ? 'fill-[#F5D06B] text-[#FFFBEB] drop-shadow-[0_0_12px_rgba(212,175,55,0.85)]'
                        : 'fill-slate-800 text-slate-600'
                    }`}
                    strokeWidth={1.6}
                  />
                );
              })}
            </div>

            <h2 className="font-display title-ring-gold text-4xl font-bold tracking-[0.06em] leading-tight">
              VICTORY
            </h2>
            <p className="mt-1 text-base font-medium text-[#F5D06B]">
              {hud.winReason === 'all_crystals'
                ? 'รวบรวมเรลิกและแหวนทองคำครบสมบูรณ์!'
                : 'พิชิตเส้นทางสู่ประตูปราสาทศิลาขาวสำเร็จ!'}
            </p>

            <RelicDivider />

            <div className="grid grid-cols-3 divide-x divide-[#D4AF37]/20 rounded-xl bg-black/35 py-3.5 ring-1 ring-[#D4AF37]/25">
              <div>
                <div className="text-xs text-slate-400">คะแนน</div>
                <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-white">
                  {hud.score}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">เรลิก</div>
                <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-[#F5D06B]">
                  {hud.crystalsCollected}/{hud.totalCrystals}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">ปราบศัตรู</div>
                <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-[#FB923C]">
                  {hud.monstersDefeated}
                </div>
              </div>
            </div>

            {hud.isNewBest && (
              <p className="mt-3 text-xs font-medium text-[#F5D06B]">
                จารึกสถิติคะแนนสูงสุดครั้งใหม่สำเร็จ! ({hud.bestScore})
              </p>
            )}

            <button
              type="button"
              onClick={onRestart}
              className="gold-cta mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-base font-bold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <RotateCcw className="h-5 w-5" />
              เล่นอีกครั้ง
            </button>
          </>
        )}

        {hud.status === 'GAME_OVER' && (
          <>
            <h2 className="font-display title-ember text-4xl font-bold tracking-[0.06em]">
              GAME OVER
            </h2>
            <RelicDivider />
            <p className="text-sm text-slate-300">
              เปลวแสงแห่งการเดินทางดับลง ลุกขึ้นแล้วลองใหม่อีกครั้ง
            </p>

            <div className="mt-5 grid grid-cols-3 divide-x divide-[#D4AF37]/20 rounded-xl bg-black/35 py-3.5 ring-1 ring-[#D4AF37]/25">
              <div>
                <div className="text-xs text-slate-400">คะแนน</div>
                <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-white">
                  {hud.score}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">เรลิก</div>
                <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-[#F5D06B]">
                  {hud.crystalsCollected}/{hud.totalCrystals}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">ปราบศัตรู</div>
                <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-[#FB923C]">
                  {hud.monstersDefeated}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onRestart}
              className="ember-cta mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-base font-bold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <RotateCcw className="h-5 w-5" />
              เล่นอีกครั้ง
            </button>
          </>
        )}
      </div>
    </div>
  );
}
