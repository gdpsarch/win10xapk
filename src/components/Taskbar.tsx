import React, { useEffect, useState } from 'react';
import {
  Battery,
  BatteryCharging,
  Keyboard,
  Layers,
  SlidersHorizontal,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { SYSTEM_APPS } from '../data/presets';
import { useLauncher } from '../context/LauncherContext';
import { AppIcon, Win10XStartGlyph } from './AppIcon';

export const Taskbar: React.FC = () => {
  const {
    windows,
    activeWindowId,
    openSystemApp,
    focusWindow,
    minimizeWindow,
    isStartOpen,
    setIsStartOpen,
    isCalendarOpen,
    setIsCalendarOpen,
    isControlCenterOpen,
    setIsControlCenterOpen,
    isTaskViewOpen,
    setIsTaskViewOpen,
    closeAllFlyouts,
    isKeyboardOpen,
    setIsKeyboardOpen,
    isPhoneMode,
    batteryStatus,
    isOnline,
    controlCenter,
    settings,
  } = useLauncher();

  const [now, setNow] = useState<Date>(() => new Date());
  const [hoverRevealed, setHoverRevealed] = useState(false);

  useEffect(() => {
    setNow(new Date());
    const intervalMs = settings.showTaskbarSeconds ? 1000 : 15000;
    const timer = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(timer);
  }, [settings.showTaskbarSeconds]);

  const timeString = now.toLocaleTimeString('uk-UA', {
    hour: '2-digit',
    minute: '2-digit',
    second: settings.showTaskbarSeconds ? '2-digit' : undefined,
    hour12: settings.lockClockFormat === '12h',
  });
  const dateString = now.toLocaleDateString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
  });

  const openAndroidWindows = windows.filter((w) => w.appType === 'android-app');
  const effectiveWifi = controlCenter.wifiEnabled && isOnline;

  const anyFlyoutOpen = isStartOpen || isCalendarOpen || isControlCenterOpen || isTaskViewOpen;
  const isHiddenByAutoHide = settings.autoHideTaskbar && !hoverRevealed && !anyFlyoutOpen;

  const heightClass =
    settings.taskbarHeight === 'compact'
      ? 'h-12'
      : settings.taskbarHeight === 'tall'
      ? 'h-16'
      : 'h-14';

  const isFullWidth = isPhoneMode || settings.taskbarPosition === 'full';

  return (
    <>
      {settings.autoHideTaskbar && (
        <div
          aria-hidden="true"
          onMouseEnter={() => setHoverRevealed(true)}
          onPointerEnter={() => setHoverRevealed(true)}
          onTouchStart={() => setHoverRevealed(true)}
          className="fixed bottom-0 left-0 right-0 h-3.5 z-[695]"
        />
      )}

      <div
        onMouseLeave={() => setHoverRevealed(false)}
        className={`fixed left-0 right-0 z-[700] flex justify-center pointer-events-none transition-transform duration-200 ease-out ${
          isFullWidth ? 'bottom-0 px-0' : 'safe-bottom-offset px-2'
        } ${isHiddenByAutoHide ? 'translate-y-[calc(100%+16px)]' : 'translate-y-0'}`}
      >
        <nav
          aria-label="Панель задач"
          className={`pointer-events-auto flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 ${heightClass} win10x-acrylic ${
            settings.showSurfaceBorders ? 'border border-white/75 dark:border-slate-700/80' : ''
          } ${
            settings.showSurfaceShadows ? 'shadow-[0_14px_40px_rgba(15,23,42,0.22)]' : ''
          } text-slate-800 dark:text-slate-100 max-w-full overflow-x-auto ${
            isFullWidth ? 'w-full justify-between rounded-none border-x-0 border-b-0' : 'rounded-2xl'
          }`}
        >
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              aria-label="Меню Пуск"
              aria-expanded={isStartOpen}
              onClick={() => {
                const next = !isStartOpen;
                closeAllFlyouts();
                setIsStartOpen(next);
              }}
              className={`relative min-w-[44px] min-h-[40px] flex items-center justify-center rounded-xl transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 ${
                isStartOpen
                  ? 'bg-slate-900/10 dark:bg-white/15'
                  : 'hover:bg-slate-900/5 dark:hover:bg-white/10'
              }`}
            >
              <Win10XStartGlyph size={22} />
              {isStartOpen && (
                <span
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                  className="absolute bottom-1 w-4 h-[3px] rounded-full"
                />
              )}
            </button>

            <button
              type="button"
              title="Огляд вікон"
              aria-label="Огляд відкритих вікон"
              aria-expanded={isTaskViewOpen}
              onClick={() => {
                const next = !isTaskViewOpen;
                closeAllFlyouts();
                setIsTaskViewOpen(next);
              }}
              className={`relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl transition-all duration-150 active:scale-95 ${
                isTaskViewOpen
                  ? 'bg-slate-900/10 dark:bg-white/15 win10x-accent-text'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/10'
              }`}
            >
              <Layers size={18} />
            </button>

            <div className="w-px h-6 bg-slate-300/70 dark:bg-slate-700 mx-0.5 shrink-0" />

            {SYSTEM_APPS.map((sys) => {
              const win = windows.find((w) => w.appType === sys.appType);
              const isActive = Boolean(win && activeWindowId === win.id && !win.isMinimized);
              const isOpen = Boolean(win);

              return (
                <button
                  key={sys.appType}
                  type="button"
                  title={sys.title}
                  aria-label={sys.title}
                  onClick={() => {
                    closeAllFlyouts();
                    if (!win) {
                      openSystemApp(sys.appType);
                    } else if (isActive) {
                      minimizeWindow(win.id);
                    } else {
                      focusWindow(win.id);
                    }
                  }}
                  className={`relative min-w-[44px] min-h-[40px] flex items-center justify-center rounded-xl transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 ${
                    isActive
                      ? 'bg-slate-900/10 dark:bg-white/15'
                      : 'hover:bg-slate-900/5 dark:hover:bg-white/10'
                  }`}
                >
                  <AppIcon iconKey={sys.iconKey} size="sm" />
                  {isOpen && (
                    <span
                      style={isActive ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                      className={`absolute bottom-1 rounded-full transition-all duration-150 ${
                        isActive ? 'w-4 h-[3px]' : 'w-1.5 h-[3px] bg-slate-500 dark:bg-slate-400'
                      }`}
                    />
                  )}
                </button>
              );
            })}

            {openAndroidWindows.map((win) => {
              const isActive = activeWindowId === win.id && !win.isMinimized;
              return (
                <button
                  key={win.id}
                  type="button"
                  title={win.title}
                  aria-label={win.title}
                  onClick={() => {
                    closeAllFlyouts();
                    if (isActive) {
                      minimizeWindow(win.id);
                    } else {
                      focusWindow(win.id);
                    }
                  }}
                  className={`relative min-w-[44px] min-h-[40px] flex items-center justify-center rounded-xl transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 ${
                    isActive
                      ? 'bg-slate-900/10 dark:bg-white/15'
                      : 'hover:bg-slate-900/5 dark:hover:bg-white/10'
                  }`}
                >
                  <AppIcon iconKey={win.iconKey} iconBase64={win.iconBase64} size="sm" />
                  <span
                    style={isActive ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                    className={`absolute bottom-1 rounded-full transition-all duration-150 ${
                      isActive ? 'w-4 h-[3px]' : 'w-1.5 h-[3px] bg-slate-500 dark:bg-slate-400'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Системний трей */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 pl-1 sm:pl-2 border-l border-slate-300/70 dark:border-slate-700">
            {settings.showTaskbarKeyboardBtn && (
              <button
                type="button"
                title="Екранна клавіатура"
                aria-label="Екранна клавіатура"
                aria-pressed={isKeyboardOpen}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => {
                  closeAllFlyouts();
                  setIsKeyboardOpen((prev) => !prev);
                }}
                style={isKeyboardOpen ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                className={`min-w-[40px] min-h-[38px] flex items-center justify-center rounded-xl transition-all duration-150 active:scale-95 ${
                  isKeyboardOpen
                    ? 'text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10'
                }`}
              >
                <Keyboard size={18} />
              </button>
            )}

            <button
              type="button"
              title="Панель керування"
              aria-label="Панель керування"
              aria-expanded={isControlCenterOpen}
              onClick={() => {
                const next = !isControlCenterOpen;
                closeAllFlyouts();
                setIsControlCenterOpen(next);
              }}
              className={`min-h-[38px] px-2 flex items-center gap-1.5 rounded-xl transition-all duration-150 active:scale-95 ${
                isControlCenterOpen
                  ? 'bg-slate-900/10 dark:bg-white/15 win10x-accent-text'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10'
              }`}
            >
              {effectiveWifi ? <Wifi size={15} /> : <WifiOff size={15} className="text-rose-500" />}
              {settings.showTaskbarBattery && batteryStatus.supported ? (
                <div className="hidden sm:flex items-center gap-1 text-xs tabular-nums font-medium">
                  {batteryStatus.charging ? (
                    <BatteryCharging size={15} className="text-emerald-500" />
                  ) : (
                    <Battery size={15} />
                  )}
                  <span>{batteryStatus.level}%</span>
                </div>
              ) : (
                <SlidersHorizontal size={14} className="hidden sm:block" />
              )}
            </button>

            <button
              type="button"
              title="Календар і час"
              aria-label="Відкрити календар і час"
              aria-expanded={isCalendarOpen}
              onClick={() => {
                const next = !isCalendarOpen;
                closeAllFlyouts();
                setIsCalendarOpen(next);
              }}
              className={`min-h-[38px] flex flex-col items-end justify-center px-2 rounded-xl leading-tight transition-all duration-150 active:scale-95 ${
                isCalendarOpen
                  ? 'bg-slate-900/10 dark:bg-white/15 win10x-accent-text'
                  : 'text-slate-800 dark:text-slate-100 hover:bg-slate-900/5 dark:hover:bg-white/10'
              }`}
            >
              <span className="text-xs font-semibold tabular-nums">{timeString}</span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                {dateString}
              </span>
            </button>
          </div>
        </nav>
      </div>
    </>
  );
};
