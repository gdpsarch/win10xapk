import React, { useEffect, useState } from 'react';
import { Calendar, FileText, Plus } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';

export const DesktopWidgets: React.FC = () => {
  const {
    settings,
    isPhoneMode,
    notes,
    calendarEvents,
    openSystemApp,
    createQuickNote,
    setIsCalendarOpen,
  } = useLauncher();

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000 * 15);
    return () => window.clearInterval(timer);
  }, []);

  if (!settings.showWidgets || isPhoneMode) return null;
  if (!settings.showClockWidget && !settings.showNotesWidget) return null;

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

  const latestNote = notes[0];
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const todayEvents = calendarEvents.filter((e) => e.dateKey === todayKey);

  const cardSurfaceClass = `win10x-acrylic ${
    settings.showSurfaceBorders ? 'border border-white/75 dark:border-slate-700/80' : ''
  } ${settings.showSurfaceShadows ? 'shadow-[0_12px_32px_rgba(15,23,42,0.16)]' : ''}`;

  return (
    <aside
      aria-label="Віджети робочого столу"
      onPointerDown={(e) => e.stopPropagation()}
      style={{ right: 'max(1.25rem, env(safe-area-inset-right, 0px))' }}
      className="hidden md:flex flex-col gap-3 fixed safe-top-offset z-20 w-64 pointer-events-none"
    >
      {/* Віджет годинника та подій */}
      {settings.showClockWidget && (
        <button
          type="button"
          onClick={() => setIsCalendarOpen(true)}
          className={`pointer-events-auto text-left p-4 rounded-2xl ${cardSurfaceClass} text-slate-900 dark:text-slate-100 hover:brightness-105 transition-all active:scale-[0.98]`}
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <Calendar size={13} className="win10x-accent-text" />
              Сьогодні
            </span>
            <span className="font-mono-tabular">{todayEvents.length} подій</span>
          </div>
          <div className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums">
            {timeStr}
          </div>
          <div className="text-xs capitalize text-slate-600 dark:text-slate-300 mt-0.5">
            {dateStr}
          </div>
          {todayEvents[0] && (
            <div className="mt-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-700 dark:text-slate-300 truncate">
              {todayEvents[0].time ? `${todayEvents[0].time} · ` : ''}
              {todayEvents[0].title}
            </div>
          )}
        </button>
      )}

      {/* Віджет швидких нотаток */}
      {settings.showNotesWidget && (
        <div
          className={`pointer-events-auto p-4 rounded-2xl ${cardSurfaceClass} text-slate-900 dark:text-slate-100 space-y-2`}
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => openSystemApp('notes')}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-400 transition-all active:scale-95"
            >
              <FileText size={14} className="text-amber-500" />
              <span>Швидкі нотатки</span>
            </button>
            <button
              type="button"
              title="Нова нотатка"
              aria-label="Нова нотатка"
              onClick={createQuickNote}
              className="w-7 h-7 rounded-lg bg-amber-500 hover:bg-amber-600 text-white flex items-center justify-center transition-all active:scale-95"
            >
              <Plus size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => openSystemApp('notes')}
            className="w-full text-left block rounded-xl p-2.5 bg-amber-50/70 dark:bg-slate-800/80 hover:bg-amber-100/70 dark:hover:bg-slate-800 transition-all active:scale-[0.98]"
          >
            <div className="text-xs font-semibold truncate">
              {latestNote?.title || 'Нотатка'}
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5">
              {latestNote?.content || 'Натисніть, щоб додати запис...'}
            </div>
          </button>
        </div>
      )}
    </aside>
  );
};
