import React, { useEffect, useRef, useState } from 'react';
import { Keyboard } from 'lucide-react';
import { SYSTEM_APPS, WALLPAPER_PRESETS } from '../../data/presets';
import { AndroidBridge } from '../../services/AndroidBridge';
import { useLauncher } from '../../context/LauncherContext';

interface TerminalLine {
  id: string;
  type: 'cmd' | 'out' | 'err';
  text: string;
}

export const TerminalApp: React.FC = () => {
  const {
    windows,
    androidApps,
    appsSource,
    closeAllWindows,
    lockScreen,
    settings,
    updateSettings,
    openSystemApp,
    openAndroidSettings,
    requestDefaultLauncher,
    setIsKeyboardOpen,
    isKeyboardOpen,
  } = useLauncher();

  const [lines, setLines] = useState<TerminalLine[]>([
    {
      id: 'init-1',
      type: 'out',
      text: 'Win10X Launcher Console · Введіть "help" для списку команд.',
    },
  ]);
  const [command, setCommand] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyPos, setHistoryPos] = useState<number>(-1);

  const outputRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    outputRef.current?.scrollTo({
      top: outputRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [lines]);

  const appendLines = (entries: Omit<TerminalLine, 'id'>[]) => {
    setLines((prev) => [
      ...prev,
      ...entries.map((e, i) => ({
        ...e,
        id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      })),
    ]);
  };

  const executeCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    setCmdHistory((prev) => [trimmed, ...prev]);
    setHistoryPos(-1);
    appendLines([{ type: 'cmd', text: `$ ${trimmed}` }]);

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ').trim();

    switch (cmd) {
      case 'help':
        appendLines([
          {
            type: 'out',
            text: [
              'Доступні команди:',
              '  apps            — список системних і Android-додатків',
              '  windows         — активні вікна, розміри та z-index',
              '  closeall        — закрити всі відкриті вікна',
              '  open <назва>    — відкрити browser | notes | settings',
              '  android [розділ] — налаштування Android (main|home|apps|wifi|display)',
              '  home            — системний вибір лаунчера (перемкнути оболонку)',
              '  theme [light|dark|<id_шпалер>] — перемкнути тему або шпалери',
              '  lock            — активувати екран блокування',
              '  bridge          — статус window.Capacitor.Plugins.LauncherNative',
              '  clear           — очистити консоль',
            ].join('\n'),
          },
        ]);
        break;

      case 'apps': {
        const sysList = SYSTEM_APPS.map((s) => `  [SYS] ${s.title} (${s.appType})`);
        const droidList = androidApps.map(
          (a) => `  [${appsSource === 'native' ? 'APK' : 'APP'}] ${a.name} — ${a.packageName}`
        );
        appendLines([
          {
            type: 'out',
            text: [...sysList, ...droidList].join('\n'),
          },
        ]);
        break;
      }

      case 'windows':
        if (windows.length === 0) {
          appendLines([{ type: 'out', text: 'Немає відкритих вікон.' }]);
        } else {
          appendLines([
            {
              type: 'out',
              text: windows
                .map(
                  (w) =>
                    `  ${w.id} | "${w.title}" | ${Math.round(w.width)}x${Math.round(w.height)} @ (${Math.round(w.x)},${Math.round(w.y)}) | z=${w.zIndex}${w.isMinimized ? ' [згорнуте]' : ''}${w.isMaximized ? ' [на весь екран]' : ''}`
                )
                .join('\n'),
            },
          ]);
        }
        break;

      case 'closeall':
        closeAllWindows();
        break;

      case 'lock':
        lockScreen();
        appendLines([{ type: 'out', text: 'Екран блокування активовано.' }]);
        break;

      case 'theme': {
        if (!arg) {
          const next = settings.uiTheme === 'dark' ? 'light' : 'dark';
          updateSettings({ uiTheme: next });
          appendLines([
            {
              type: 'out',
              text: `Тему інтерфейсу перемкнуто на: ${next === 'dark' ? 'темну' : 'світлу'}.`,
            },
          ]);
          break;
        }
        if (arg === 'dark' || arg === 'light') {
          updateSettings({ uiTheme: arg });
          appendLines([
            {
              type: 'out',
              text: `Встановлено ${arg === 'dark' ? 'темну' : 'світлу'} тему інтерфейсу.`,
            },
          ]);
          break;
        }
        const preset = WALLPAPER_PRESETS.find((p) => p.id === arg);
        if (preset) {
          updateSettings({ wallpaperId: preset.id });
          appendLines([{ type: 'out', text: `Встановлено шпалери: ${preset.name}` }]);
        } else {
          appendLines([
            {
              type: 'err',
              text: `Невідомий параметр "${arg}". Варіанти: light, dark або ${WALLPAPER_PRESETS.map((p) => p.id).join(', ')}`,
            },
          ]);
        }
        break;
      }

      case 'open':
        if (arg === 'browser' || arg === 'notes' || arg === 'settings' || arg === 'terminal') {
          openSystemApp(arg);
          appendLines([{ type: 'out', text: `Відкрито: ${arg}` }]);
        } else {
          appendLines([
            { type: 'err', text: 'Вкажіть коректний додаток: browser, notes, settings' },
          ]);
        }
        break;

      case 'bridge': {
        const status = AndroidBridge.getEnvironmentStatus();
        appendLines([
          {
            type: 'out',
            text: `${status.label}\n${status.detail}`,
          },
        ]);
        break;
      }

      case 'android': {
        const validSections = new Set([
          'main',
          'home',
          'apps',
          'wifi',
          'bluetooth',
          'display',
          'sound',
          'battery',
        ]);
        const target = validSections.has(arg)
          ? (arg as 'main' | 'home' | 'apps' | 'wifi' | 'bluetooth' | 'display' | 'sound' | 'battery')
          : 'main';
        openAndroidSettings(target);
        appendLines([{ type: 'out', text: `Запит відкриття налаштувань Android (${target})...` }]);
        break;
      }

      case 'home':
        requestDefaultLauncher(true);
        appendLines([{ type: 'out', text: 'Запит системного вибору лаунчера (Home)...' }]);
        break;

      case 'clear':
        setLines([]);
        break;

      default:
        appendLines([
          {
            type: 'err',
            text: `Команду "${cmd}" не знайдено. Введіть "help".`,
          },
        ]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const nextPos = Math.min(cmdHistory.length - 1, historyPos + 1);
      setHistoryPos(nextPos);
      setCommand(cmdHistory[nextPos]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyPos <= 0) {
        setHistoryPos(-1);
        setCommand('');
      } else {
        const nextPos = historyPos - 1;
        setHistoryPos(nextPos);
        setCommand(cmdHistory[nextPos]);
      }
    }
  };

  return (
    <div
      className="flex flex-col h-full bg-slate-950 text-slate-100 font-mono-tabular text-xs sm:text-[13px]"
      onClick={() => inputRef.current?.focus({ preventScroll: true })}
    >
      <div className="flex items-center justify-between px-3.5 py-2 bg-slate-900 border-b border-slate-800 shrink-0">
        <span className="text-[11px] text-slate-400">
          launcher@win10x · тема: {settings.uiTheme}
        </span>
        <button
          type="button"
          onPointerDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation();
            setIsKeyboardOpen((prev) => !prev);
          }}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-sans font-medium transition-colors ${
            isKeyboardOpen
              ? 'bg-blue-600 text-white'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
          }`}
        >
          <Keyboard size={13} />
          <span>Клавіатура</span>
        </button>
      </div>

      <div ref={outputRef} className="flex-1 overflow-y-auto p-3.5 space-y-2 leading-relaxed">
        {lines.map((line) => (
          <pre
            key={line.id}
            className={`whitespace-pre-wrap break-words font-mono-tabular ${
              line.type === 'cmd'
                ? 'text-emerald-400 font-semibold'
                : line.type === 'err'
                ? 'text-rose-400'
                : 'text-slate-200'
            }`}
          >
            {line.text}
          </pre>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const val = command;
          setCommand('');
          executeCommand(val);
        }}
        className="flex items-center gap-2 px-3.5 py-2.5 bg-slate-900 border-t border-slate-800 shrink-0"
      >
        <span className="text-emerald-400 font-semibold shrink-0">$</span>
        <input
          ref={inputRef}
          type="text"
          inputMode="none"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Введіть команду (help, apps, windows, closeall, lock, theme, clear)..."
          className="flex-1 bg-transparent text-slate-100 placeholder:text-slate-500 focus:outline-none"
        />
      </form>
    </div>
  );
};
