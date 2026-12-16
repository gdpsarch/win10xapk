import React, { useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const CalendarFlyout: React.FC = () => {
  const {
    isCalendarOpen,
    setIsCalendarOpen,
    calendarEvents,
    addCalendarEvent,
    deleteCalendarEvent,
    isPhoneMode,
    settings,
  } = useLauncher();

  const animMs =
    settings.windowAnimationSpeed === 'none'
      ? 0
      : settings.windowAnimationSpeed === 'fast'
      ? 110
      : 190;
  const { shouldRender, isVisible } = useAnimatedPresence(isCalendarOpen, animMs);

  const [now, setNow] = useState(() => new Date());
  const todayKey = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());

  const [viewYear, setViewYear] = useState<number>(() => now.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => todayKey);
  const [eventTitle, setEventTitle] = useState('');
  const [eventTime, setEventTime] = useState('');

  useEffect(() => {
    if (!isCalendarOpen) return;
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [isCalendarOpen]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells: {
      dateKey: string;
      dayNum: number;
      inCurrentMonth: boolean;
    }[] = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const prevDate = new Date(viewYear, viewMonth - 1, d);
      cells.push({
        dateKey: formatDateKey(prevDate.getFullYear(), prevDate.getMonth(), prevDate.getDate()),
        dayNum: d,
        inCurrentMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        dateKey: formatDateKey(viewYear, viewMonth, d),
        dayNum: d,
        inCurrentMonth: true,
      });
    }

    const trailingCount = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= trailingCount; d++) {
      const nextDate = new Date(viewYear, viewMonth + 1, d);
      cells.push({
        dateKey: formatDateKey(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate()),
        dayNum: d,
        inCurrentMonth: false,
      });
    }

    return cells;
  }, [viewMonth, viewYear]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, typeof calendarEvents>();
    for (const evt of calendarEvents) {
      const arr = map.get(evt.dateKey) ?? [];
      arr.push(evt);
      map.set(evt.dateKey, arr);
    }
    return map;
  }, [calendarEvents]);

  if (!shouldRender) return null;

  const selectedEvents = eventsByDate.get(selectedDateKey) ?? [];

  const timeWithSeconds = now.toLocaleTimeString('uk-UA', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: settings.lockClockFormat === '12h',
  });

  const fullDateStr = now.toLocaleDateString('uk-UA', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString('uk-UA', {
    month: 'long',
    year: 'numeric',
  });

  const selectedDateHuman = (() => {
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('uk-UA', {
      day: 'numeric',
      month: 'long',
    });
  })();

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const jumpToToday = () => {
    const current = new Date();
    setViewYear(current.getFullYear());
    setViewMonth(current.getMonth());
    setSelectedDateKey(
      formatDateKey(current.getFullYear(), current.getMonth(), current.getDate())
    );
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) return;
    addCalendarEvent(selectedDateKey, eventTitle, eventTime);
    setEventTitle('');
    setEventTime('');
  };

  const durationClass =
    settings.windowAnimationSpeed === 'none'
      ? 'duration-0'
      : settings.windowAnimationSpeed === 'fast'
      ? 'duration-100'
      : 'duration-200';

  return (
    <div
      className={`fixed inset-0 z-[660] flex items-end justify-end pt-3 pb-[74px] px-2.5 sm:px-4 ${
        isCalendarOpen ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          setIsCalendarOpen(false);
        }
      }}
    >
      <section
        aria-label="Календар і час"
        className={`w-full max-w-[360px] max-h-[calc(100vh-88px)] flex flex-col rounded-2xl win10x-acrylic ${
          settings.showSurfaceBorders ? 'border border-white/80 dark:border-slate-700/80' : ''
        } ${
          settings.showSurfaceShadows ? 'shadow-[0_24px_64px_rgba(15,23,42,0.3)]' : ''
        } text-slate-900 dark:text-slate-100 overflow-y-auto overscroll-contain transition-all ${durationClass} ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isVisible
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 translate-y-4 scale-[0.97] pointer-events-none'
        } ${isPhoneMode ? 'max-w-full' : ''}`}
      >
        {/* Великий годинник із секундами */}
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 shrink-0">
          <div className="text-3xl font-semibold tracking-tight font-mono-tabular text-slate-900 dark:text-white">
            {timeWithSeconds}
          </div>
          <button
            type="button"
            onClick={jumpToToday}
            className="mt-0.5 text-xs font-medium capitalize win10x-accent-text hover:underline text-left active:scale-95 transition-transform"
          >
            {fullDateStr}
          </button>
        </div>

        {/* Календар місяця */}
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold capitalize">{monthTitle}</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={jumpToToday}
                className="px-2 py-1 text-[11px] font-medium rounded-md hover:bg-slate-200/70 dark:hover:bg-slate-800 active:scale-95 text-slate-600 dark:text-slate-300 transition-all"
              >
                Сьогодні
              </button>
              <button
                type="button"
                aria-label="Попередній місяць"
                onClick={() => shiftMonth(-1)}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-slate-200/70 dark:hover:bg-slate-800 active:scale-95 transition-all"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                aria-label="Наступний місяць"
                onClick={() => shiftMonth(1)}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-slate-200/70 dark:hover:bg-slate-800 active:scale-95 transition-all"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 py-1"
              >
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell) => {
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === selectedDateKey;
              const hasEvents = (eventsByDate.get(cell.dateKey)?.length ?? 0) > 0;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  style={isSelected ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                  className={`relative h-9 rounded-lg flex flex-col items-center justify-center text-xs tabular-nums active:scale-95 transition-all ${
                    isSelected
                      ? 'text-white font-semibold shadow-xs'
                      : isToday
                      ? 'win10x-accent-soft win10x-accent-text font-semibold border win10x-accent-border'
                      : cell.inCurrentMonth
                      ? 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                      : 'text-slate-400 dark:text-slate-600 hover:bg-slate-100/60 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span>{cell.dayNum}</span>
                  {hasEvents && (
                    <span
                      style={!isSelected ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                      className={`w-1 h-1 rounded-full mt-0.5 ${isSelected ? 'bg-white' : ''}`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Події та нагадування */}
        <div className="p-4 space-y-3 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <CalendarIcon size={14} className="win10x-accent-text" />
              <span>Події · {selectedDateHuman}</span>
            </div>
            <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
              {selectedEvents.length}
            </span>
          </div>

          {selectedEvents.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
              Немає запланованих подій на цей день.
            </p>
          ) : (
            <div className="space-y-1.5">
              {selectedEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-medium truncate">{evt.title}</div>
                    {evt.time && (
                      <div className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                        {evt.time}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Видалити подію"
                    onClick={() => deleteCalendarEvent(evt.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 active:scale-95 transition-all shrink-0"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleAddEvent} className="flex items-center gap-1.5 pt-1">
            <input
              type="text"
              inputMode="none"
              value={eventTime}
              onChange={(e) => setEventTime(e.target.value)}
              placeholder="Час"
              className="w-16 h-9 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              inputMode="none"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder="Нове нагадування..."
              className="flex-1 min-w-0 h-9 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              aria-label="Додати подію"
              style={{ backgroundColor: 'var(--accent-primary)' }}
              className="w-9 h-9 rounded-lg hover:brightness-110 active:scale-95 text-white flex items-center justify-center shrink-0 transition-all"
            >
              <Plus size={15} />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
