import React from 'react';
import { Layers, X } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { AppIcon } from './AppIcon';

export const TaskViewOverlay: React.FC = () => {
  const {
    isTaskViewOpen,
    setIsTaskViewOpen,
    windows,
    activeWindowId,
    focusWindow,
    closeWindow,
    closeAllWindows,
    settings,
  } = useLauncher();

  const animMs =
    settings.windowAnimationSpeed === 'none'
      ? 0
      : settings.windowAnimationSpeed === 'fast'
      ? 110
      : 190;
  const { shouldRender, isVisible } = useAnimatedPresence(isTaskViewOpen, animMs);

  if (!shouldRender) return null;

  const ordered = [...windows].sort((a, b) => b.zIndex - a.zIndex);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Огляд відкритих вікон"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          setIsTaskViewOpen(false);
        }
      }}
      style={{ transitionDuration: `${animMs}ms` }}
      className={`fixed inset-0 z-[680] flex flex-col items-center justify-center bg-slate-950/45 backdrop-blur-md p-4 pb-[88px] transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        style={{ transitionDuration: `${animMs}ms` }}
        className={`w-full max-w-3xl max-h-[calc(100vh-104px)] flex flex-col rounded-2xl win10x-acrylic ${
          settings.showSurfaceBorders ? 'border border-white/80 dark:border-slate-700/80' : ''
        } ${
          settings.showSurfaceShadows ? 'shadow-[0_24px_64px_rgba(15,23,42,0.35)]' : ''
        } text-slate-900 dark:text-slate-100 overflow-hidden transition-[transform,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-[0.95] translate-y-3'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Layers size={16} className="text-blue-600 dark:text-blue-400" />
            <span>Відкриті вікна ({ordered.length})</span>
          </div>
          <div className="flex items-center gap-2">
            {ordered.length > 0 && (
              <button
                type="button"
                onClick={closeAllWindows}
                className="px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-medium transition-all active:scale-95"
              >
                Закрити всі
              </button>
            )}
            <button
              type="button"
              aria-label="Закрити огляд вікон"
              onClick={() => setIsTaskViewOpen(false)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-all active:scale-95"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {ordered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Наразі немає відкритих вікон. Оберіть програму на робочому столі або в меню «Пуск».
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {ordered.map((win) => {
                const isActive = win.id === activeWindowId && !win.isMinimized;
                return (
                  <div
                    key={win.id}
                    onClick={() => focusWindow(win.id)}
                    className={`group relative flex flex-col justify-between p-3.5 rounded-xl border cursor-pointer transition-all duration-150 active:scale-[0.98] min-h-[112px] ${
                      isActive
                        ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-500 shadow-sm'
                        : 'bg-slate-50/90 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AppIcon iconKey={win.iconKey} iconBase64={win.iconBase64} size="sm" />
                        <span className="text-xs font-semibold truncate">{win.title}</span>
                      </div>
                      <button
                        type="button"
                        aria-label={`Закрити ${win.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          closeWindow(win.id);
                        }}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-rose-600 transition-all active:scale-95 shrink-0"
                      >
                        <X size={14} />
                      </button>
                    </div>

                    <div className="mt-4 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                      <span>
                        {win.isMinimized
                          ? 'Згорнуте'
                          : win.isMaximized
                          ? 'На весь екран'
                          : `${Math.round(win.width)}×${Math.round(win.height)}`}
                      </span>
                      {isActive && (
                        <span className="text-blue-600 dark:text-blue-400 font-sans font-semibold">
                          Активне
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
