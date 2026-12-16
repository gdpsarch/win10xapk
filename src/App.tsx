import React from 'react';
import { X } from 'lucide-react';
import { LauncherProvider, useLauncher } from './context/LauncherContext';
import { Desktop } from './components/Desktop';
import { DesktopWidgets } from './components/DesktopWidgets';
import { Taskbar } from './components/Taskbar';
import { StartMenu } from './components/StartMenu';
import { CalendarFlyout } from './components/CalendarFlyout';
import { ControlCenterFlyout } from './components/ControlCenterFlyout';
import { TaskViewOverlay } from './components/TaskViewOverlay';
import { WindowFrame } from './components/WindowFrame';
import { VirtualKeyboard } from './components/VirtualKeyboard';
import { LockScreen } from './components/LockScreen';
import { AppIcon } from './components/AppIcon';
import { BrowserApp } from './components/apps/BrowserApp';
import { SettingsApp } from './components/apps/SettingsApp';
import { NotesApp } from './components/apps/NotesApp';
import { TerminalApp } from './components/apps/TerminalApp';
import { AndroidAppWindow } from './components/apps/AndroidAppWindow';

const LauncherWorkspace: React.FC = () => {
  const {
    windows,
    snapPreview,
    altTabOpen,
    altTabIndex,
    focusWindow,
    toast,
    dismissToast,
    controlCenter,
  } = useLauncher();

  const renderWindowContent = (win: (typeof windows)[number]) => {
    switch (win.appType) {
      case 'browser':
        return <BrowserApp />;
      case 'settings':
        return <SettingsApp />;
      case 'notes':
        return <NotesApp />;
      case 'terminal':
        return <TerminalApp />;
      case 'android-app':
        return win.androidApp ? <AndroidAppWindow app={win.androidApp} /> : null;
      default:
        return null;
    }
  };

  const orderedWindows = [...windows].sort((a, b) => b.zIndex - a.zIndex);
  const dimOpacity = Math.max(0, (100 - controlCenter.brightness) / 140);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-slate-950">
      <Desktop />
      <DesktopWidgets />

      {/* Індикатор прилипання вікна (Window Snap Preview) */}
      {snapPreview !== 'none' && (
        <div
          aria-hidden="true"
          className={`fixed z-[550] pointer-events-none p-2 transition-all duration-150 ${
            snapPreview === 'full'
              ? 'inset-0 bottom-[72px]'
              : snapPreview === 'left'
              ? 'top-0 left-0 w-1/2 bottom-[72px]'
              : 'top-0 right-0 w-1/2 bottom-[72px]'
          }`}
        >
          <div className="w-full h-full rounded-2xl bg-blue-500/20 border-2 border-blue-400/80 backdrop-blur-md shadow-inner" />
        </div>
      )}

      {/* Відкриті вікна */}
      {windows.map((win) => (
        <WindowFrame key={win.id} win={win}>
          {renderWindowContent(win)}
        </WindowFrame>
      ))}

      {/* Alt + Tab перемикач вікон */}
      {altTabOpen && orderedWindows.length > 0 && (
        <div className="fixed inset-0 z-[880] flex items-center justify-center bg-slate-950/35 backdrop-blur-xs pointer-events-none px-4">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 p-4 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-white/80 dark:border-slate-700 shadow-2xl max-w-2xl animate-win10x-menu">
            {orderedWindows.map((win, idx) => {
              const selected = idx === altTabIndex;
              return (
                <button
                  key={win.id}
                  type="button"
                  onClick={() => focusWindow(win.id)}
                  className={`flex flex-col items-center gap-2 w-28 p-3 rounded-xl transition-all ${
                    selected
                      ? 'bg-blue-600 text-white shadow-md scale-105'
                      : 'bg-slate-100/90 dark:bg-slate-800/90 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  <AppIcon iconKey={win.iconKey} iconBase64={win.iconBase64} size="md" />
                  <span className="text-xs font-medium truncate w-full text-center">
                    {win.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <StartMenu />
      <CalendarFlyout />
      <ControlCenterFlyout />
      <TaskViewOverlay />
      <Taskbar />
      <VirtualKeyboard />
      <LockScreen />

      {/* Сповіщення */}
      {toast && (
        <div
          role="status"
          className="fixed top-4 right-4 z-[850] max-w-xs rounded-xl bg-white/96 dark:bg-slate-900/96 backdrop-blur-xl border border-white/80 dark:border-slate-700 shadow-[0_16px_40px_rgba(15,23,42,0.24)] px-4 py-3 text-slate-900 dark:text-slate-100 flex items-start gap-3 animate-win10x-menu"
        >
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold truncate">{toast.title}</div>
            {toast.description && (
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 break-words">
                {toast.description}
              </div>
            )}
          </div>
          <button
            type="button"
            aria-label="Закрити сповіщення"
            onClick={dismissToast}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 shrink-0"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Апаратний фільтр яскравості та Нічного світла */}
      {dimOpacity > 0 && (
        <div
          aria-hidden="true"
          style={{ opacity: dimOpacity }}
          className="fixed inset-0 z-[9990] bg-black pointer-events-none transition-opacity duration-150"
        />
      )}
      {controlCenter.nightLight && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[9991] bg-amber-500/18 mix-blend-multiply pointer-events-none transition-opacity duration-300"
        />
      )}
    </main>
  );
};

export default function App() {
  return (
    <LauncherProvider>
      <LauncherWorkspace />
    </LauncherProvider>
  );
}
