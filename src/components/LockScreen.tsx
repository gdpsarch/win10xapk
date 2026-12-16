import React, { useEffect, useRef, useState } from 'react';
import {
  Battery,
  BatteryCharging,
  Calendar,
  ChevronUp,
  Delete,
  Lock,
  MousePointerClick,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';

export const LockScreen: React.FC = () => {
  const {
    isLocked,
    unlockScreen,
    activeWallpaper,
    batteryStatus,
    isOnline,
    settings,
    calendarEvents,
  } = useLauncher();

  const [now, setNow] = useState(() => new Date());
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [pinEntry, setPinEntry] = useState('');
  const [pinError, setPinError] = useState(false);

  const swipeStartYRef = useRef<number | null>(null);
  const pointerIdRef = useRef<number | null>(null);

  const expectedPin = settings.lockPin || '1234';

  useEffect(() => {
    if (!isLocked) return;
    setNow(new Date());
    setDragOffsetY(0);
    setPinEntry('');
    setPinError(false);
    const timer = window.setInterval(() => setNow(new Date()), 1000 * 10);
    return () => window.clearInterval(timer);
  }, [isLocked]);

  const handlePinDigit = (digit: string) => {
    if (pinEntry.length >= 6) return;
    const next = pinEntry + digit;
    setPinError(false);
    setPinEntry(next);

    if (next === expectedPin) {
      window.setTimeout(() => {
        setPinEntry('');
        unlockScreen();
      }, 120);
    } else if (next.length >= expectedPin.length) {
      setPinError(true);
      window.setTimeout(() => {
        setPinEntry('');
        setPinError(false);
      }, 420);
    }
  };

  useEffect(() => {
    if (!isLocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (settings.unlockMethod === 'pin') {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          handlePinDigit(e.key);
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          setPinEntry((p) => p.slice(0, -1));
          setPinError(false);
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowUp') {
        e.preventDefault();
        unlockScreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isLocked) return null;

  const timeStr = now.toLocaleTimeString('uk-UA', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: settings.lockClockFormat === '12h',
  });

  const dateStr = now.toLocaleDateString('uk-UA', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const todayEvents = calendarEvents.filter((e) => e.dateKey === todayKey);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (settings.unlockMethod === 'pin') return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    swipeStartYRef.current = e.clientY;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (settings.unlockMethod !== 'swipe') return;
    if (swipeStartYRef.current === null || pointerIdRef.current !== e.pointerId) return;
    const delta = e.clientY - swipeStartYRef.current;
    setDragOffsetY(Math.min(0, delta));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeStartYRef.current === null || pointerIdRef.current !== e.pointerId) return;
    const delta = e.clientY - swipeStartYRef.current;
    swipeStartYRef.current = null;
    pointerIdRef.current = null;
    setIsDragging(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (settings.unlockMethod === 'click') {
      if (Math.abs(delta) < 16) unlockScreen();
      return;
    }

    if (delta < -75 || Math.abs(delta) < 8) {
      unlockScreen();
    } else {
      setDragOffsetY(0);
    }
  };

  const opacity = Math.max(0.25, 1 + dragOffsetY / 380);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Екран блокування"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{
        transform: `translateY(${dragOffsetY}px)`,
        opacity,
      }}
      className={`fixed inset-0 z-[9999] flex flex-col justify-between text-white select-none touch-none ${
        settings.unlockMethod === 'pin' ? '' : 'cursor-pointer'
      } ${isDragging ? '' : 'transition-all duration-200 ease-out'}`}
    >
      <div className="absolute inset-0 -z-10 overflow-hidden bg-slate-950">
        {activeWallpaper.type === 'image' && activeWallpaper.imageUrl ? (
          <img
            src={activeWallpaper.imageUrl}
            alt="Фон екрана блокування"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-105 blur-[3px]"
          />
        ) : (
          <div className="w-full h-full" style={{ background: activeWallpaper.gradientCss }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/45 via-slate-950/35 to-slate-950/80" />
      </div>

      {/* Верхній статус-бар */}
      <div className="flex items-center justify-between px-6 pt-5 text-xs font-medium text-white/90">
        <div className="flex items-center gap-2">
          <Lock size={14} />
          <span>Windows 10X · Android</span>
        </div>
        <div className="flex items-center gap-3">
          {isOnline ? <Wifi size={15} /> : <WifiOff size={15} className="text-rose-400" />}
          {settings.showLockBattery && batteryStatus.supported && (
            <div className="flex items-center gap-1 tabular-nums">
              {batteryStatus.charging ? (
                <BatteryCharging size={15} className="text-emerald-400" />
              ) : (
                <Battery size={15} />
              )}
              <span>{batteryStatus.level}%</span>
            </div>
          )}
        </div>
      </div>

      {/* Годинник та віджет подій */}
      <div className="flex flex-col items-center text-center px-6 -mt-4">
        <div className="text-6xl sm:text-8xl font-semibold tracking-tight tabular-nums drop-shadow-md">
          {timeStr}
        </div>
        <div className="mt-2 text-base sm:text-xl font-medium capitalize text-white/90 drop-shadow">
          {dateStr}
        </div>

        {settings.showLockWidgets && (
          <div className="mt-5 inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-white/14 backdrop-blur-md border border-white/20 text-xs text-white/95 max-w-sm">
            <Calendar size={15} className="shrink-0 text-sky-300" />
            <span className="truncate">
              {todayEvents.length > 0
                ? `${todayEvents[0].time ? `${todayEvents[0].time} · ` : ''}${todayEvents[0].title}`
                : 'На сьогодні запланованих подій немає'}
            </span>
          </div>
        )}
      </div>

      {/* Розблокування: свайп, клік або PIN */}
      <div className="flex flex-col items-center pb-8 px-6 gap-3">
        {settings.unlockMethod === 'pin' ? (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="w-full max-w-[270px] rounded-2xl bg-slate-900/75 backdrop-blur-xl border border-white/20 p-4 space-y-3"
          >
            <div className="text-center space-y-1.5">
              <div className="text-xs font-medium text-white/85">
                {pinError ? 'Невірний PIN-код' : 'Введіть PIN-код'}
              </div>
              <div className="flex items-center justify-center gap-2.5 h-5">
                {Array.from({ length: expectedPin.length }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 rounded-full transition-all ${
                      pinError
                        ? 'bg-rose-400 scale-110'
                        : idx < pinEntry.length
                        ? 'bg-white scale-110'
                        : 'bg-white/30'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handlePinDigit(digit)}
                  className="h-11 rounded-xl bg-white/15 hover:bg-white/25 active:bg-white/35 text-base font-semibold font-mono-tabular transition-colors"
                >
                  {digit}
                </button>
              ))}
              <div />
              <button
                type="button"
                onClick={() => handlePinDigit('0')}
                className="h-11 rounded-xl bg-white/15 hover:bg-white/25 active:bg-white/35 text-base font-semibold font-mono-tabular transition-colors"
              >
                0
              </button>
              <button
                type="button"
                aria-label="Стерти цифру"
                onClick={() => {
                  setPinEntry((p) => p.slice(0, -1));
                  setPinError(false);
                }}
                className="h-11 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <Delete size={17} />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={unlockScreen}
            className="flex flex-col items-center gap-1.5 px-6 py-3 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 transition-colors"
          >
            {settings.unlockMethod === 'click' ? (
              <MousePointerClick size={20} />
            ) : (
              <ChevronUp size={20} className="animate-bounce" />
            )}
            <span className="text-xs sm:text-sm font-medium">
              {settings.unlockMethod === 'click'
                ? 'Натисніть у будь-якому місці для розблокування'
                : 'Свайпніть вгору або натисніть для розблокування'}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};
