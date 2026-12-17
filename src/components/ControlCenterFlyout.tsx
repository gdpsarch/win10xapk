import React from 'react';
import {
  Battery,
  BatteryCharging,
  BellOff,
  Bluetooth,
  Layers,
  Moon,
  RefreshCw,
  Settings,
  ShieldAlert,
  Smartphone,
  Sun,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';

export const ControlCenterFlyout: React.FC = () => {
  const {
    isControlCenterOpen,
    setIsControlCenterOpen,
    controlCenter,
    updateControlCenter,
    writeSettingsStatus,
    requestWriteSettingsPermission,
    defaultLauncherStatus,
    requestDefaultLauncher,
    openAndroidSettings,
    settings,
    updateSettings,
    batteryStatus,
    isOnline,
    windows,
    setIsTaskViewOpen,
    refreshAndroidApps,
    showToast,
    isPhoneMode,
  } = useLauncher();

  const animMs =
    settings.windowAnimationSpeed === 'none'
      ? 0
      : settings.windowAnimationSpeed === 'fast'
      ? 110
      : 190;
  const { shouldRender, isVisible } = useAnimatedPresence(isControlCenterOpen, animMs);

  if (!shouldRender) return null;

  const quickTiles = [
    {
      id: 'wifi',
      label: 'Wi-Fi',
      sublabel: controlCenter.wifiEnabled ? (isOnline ? 'Підключено' : 'Пошук') : 'Вимкнено',
      active: controlCenter.wifiEnabled,
      icon: controlCenter.wifiEnabled ? <Wifi size={17} /> : <WifiOff size={17} />,
      onClick: () => updateControlCenter({ wifiEnabled: !controlCenter.wifiEnabled }),
    },
    {
      id: 'bluetooth',
      label: 'Bluetooth',
      sublabel: controlCenter.bluetoothEnabled ? 'Увімкнено' : 'Вимкнено',
      active: controlCenter.bluetoothEnabled,
      icon: <Bluetooth size={17} />,
      onClick: () => updateControlCenter({ bluetoothEnabled: !controlCenter.bluetoothEnabled }),
    },
    {
      id: 'dnd',
      label: 'Не турбувати',
      sublabel: controlCenter.doNotDisturb ? 'Сповіщення тихо' : 'Звичайний',
      active: controlCenter.doNotDisturb,
      icon: <BellOff size={17} />,
      onClick: () => {
        const next = !controlCenter.doNotDisturb;
        updateControlCenter({ doNotDisturb: next });
        showToast(
          'Панель керування',
          next ? 'Увімкнено «Не турбувати»' : 'Сповіщення відновлено',
          true
        );
      },
    },
    {
      id: 'nightlight',
      label: 'Нічне світло',
      sublabel: controlCenter.nightLight ? 'Теплий фільтр' : 'Вимкнено',
      active: controlCenter.nightLight,
      icon: <Sun size={17} />,
      onClick: () => updateControlCenter({ nightLight: !controlCenter.nightLight }),
    },
    {
      id: 'theme',
      label: settings.uiTheme === 'dark' ? 'Темна тема' : 'Світла тема',
      sublabel: 'Оформлення вікон',
      active: settings.uiTheme === 'dark',
      icon: settings.uiTheme === 'dark' ? <Moon size={17} /> : <Sun size={17} />,
      onClick: () =>
        updateSettings({ uiTheme: settings.uiTheme === 'dark' ? 'light' : 'dark' }),
    },
    {
      id: 'autosync',
      label: 'Автооновлення',
      sublabel: controlCenter.autoSyncPackages ? 'Пакети активні' : 'Пауза',
      active: controlCenter.autoSyncPackages,
      icon: <RefreshCw size={17} />,
      onClick: () => {
        const next = !controlCenter.autoSyncPackages;
        updateControlCenter({ autoSyncPackages: next });
        if (next) refreshAndroidApps();
      },
    },
  ];

  const surfaceEffectsClass = `${
    settings.showSurfaceBorders ? 'border border-white/80 dark:border-slate-700/80' : ''
  } ${settings.showSurfaceShadows ? 'shadow-[0_24px_64px_rgba(15,23,42,0.3)]' : ''}`;

  const durationClass =
    settings.windowAnimationSpeed === 'none'
      ? 'duration-0'
      : settings.windowAnimationSpeed === 'fast'
      ? 'duration-100'
      : 'duration-200';

  return (
    <div
      className={`fixed inset-0 z-[660] flex items-end justify-end pt-3 pb-[74px] px-2.5 sm:px-4 ${
        isControlCenterOpen ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          setIsControlCenterOpen(false);
        }
      }}
    >
      <section
        aria-label="Панель керування"
        className={`w-full max-w-[360px] max-h-[calc(100vh-88px)] flex flex-col rounded-2xl win10x-acrylic ${surfaceEffectsClass} text-slate-900 dark:text-slate-100 overflow-y-auto overscroll-contain p-4 space-y-4 transition-all ${durationClass} ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isVisible
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 translate-y-4 scale-[0.97] pointer-events-none'
        } ${isPhoneMode ? 'max-w-full' : ''}`}
      >
        <div className="flex items-center justify-between gap-2 shrink-0">
          <h2 className="text-sm font-semibold">Панель керування</h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openAndroidSettings('main')}
              title="Системні налаштування Android"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 active:scale-95 transition-all"
            >
              <Settings size={12} />
              <span>Android</span>
            </button>
            <button
              type="button"
              onClick={() => requestDefaultLauncher(true)}
              title="Змінити системний лаунчер Android"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 active:scale-95 transition-all"
            >
              <Smartphone size={12} />
              <span>Лаунчер</span>
            </button>
          </div>
        </div>

        {/* Пропозиція встановити як системний лаунчер Android */}
        {defaultLauncherStatus.supported && !defaultLauncherStatus.isDefault && (
          <button
            type="button"
            onClick={() => requestDefaultLauncher(false)}
            className="w-full flex items-center gap-2.5 p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-300/80 dark:border-blue-700/70 text-left text-xs text-blue-900 dark:text-blue-200 hover:bg-blue-100/80 dark:hover:bg-blue-900/60 active:scale-95 transition-all shrink-0"
          >
            <Smartphone size={16} className="text-blue-600 dark:text-blue-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="font-semibold">Зробити системним лаунчером</div>
              <div className="text-[10px] opacity-85">
                Встановити Win10X головним екраном Android за замовчуванням
              </div>
            </div>
          </button>
        )}

        {/* Попередження про дозвіл WRITE_SETTINGS у нативному APK */}
        {writeSettingsStatus.supported && !writeSettingsStatus.granted && (
          <button
            type="button"
            onClick={requestWriteSettingsPermission}
            className="w-full flex items-center gap-2.5 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300/80 dark:border-amber-700/70 text-left text-xs text-amber-900 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-900/60 active:scale-95 transition-all shrink-0"
          >
            <ShieldAlert size={16} className="text-amber-600 dark:text-amber-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="font-semibold">Надайте дозвіл WRITE_SETTINGS</div>
              <div className="text-[10px] opacity-85">
                Натисніть, щоб дозволити системне керування яскравістю Android
              </div>
            </div>
          </button>
        )}

        {/* Швидкі перемикачі */}
        <div className="grid grid-cols-2 gap-2 shrink-0">
          {quickTiles.map((tile) => (
            <button
              key={tile.id}
              type="button"
              onClick={tile.onClick}
              style={
                tile.active
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      borderColor: 'var(--accent-primary)',
                    }
                  : undefined
              }
              className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left active:scale-95 transition-all ${
                tile.active
                  ? 'text-white shadow-xs'
                  : 'bg-slate-100/90 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-200/80 dark:hover:bg-slate-700/80'
              }`}
            >
              <div className="shrink-0">{tile.icon}</div>
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate">{tile.label}</div>
                <div
                  className={`text-[10px] truncate ${
                    tile.active ? 'text-white/85' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {tile.sublabel}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Повзунки яскравості та гучності */}
        <div className="space-y-3 pt-2 border-t border-slate-200/80 dark:border-slate-800 shrink-0">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-medium">
                <Sun size={15} className="text-amber-500" />
                Яскравість
              </span>
              <span className="font-mono-tabular font-semibold">{controlCenter.brightness}%</span>
            </div>
            <input
              type="range"
              min={30}
              max={100}
              step={1}
              value={controlCenter.brightness}
              onChange={(e) =>
                updateControlCenter({ brightness: Number(e.target.value) })
              }
              style={{ accentColor: 'var(--accent-primary)' }}
              className="w-full"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() =>
                  updateControlCenter({ volume: controlCenter.volume === 0 ? 75 : 0 })
                }
                className="flex items-center gap-2 font-medium win10x-accent-text hover:opacity-85 active:scale-95 transition-transform"
              >
                {controlCenter.volume === 0 ? (
                  <VolumeX size={15} className="text-rose-500" />
                ) : (
                  <Volume2 size={15} />
                )}
                <span className="text-slate-900 dark:text-slate-100">Гучність</span>
              </button>
              <span className="font-mono-tabular font-semibold">{controlCenter.volume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={controlCenter.volume}
              onChange={(e) => updateControlCenter({ volume: Number(e.target.value) })}
              style={{ accentColor: 'var(--accent-primary)' }}
              className="w-full"
            />
          </div>
        </div>

        {/* Стан батареї та активних вікон */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800 shrink-0">
          <div className="p-3 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80">
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              {batteryStatus.charging ? (
                <BatteryCharging size={15} className="text-emerald-500" />
              ) : (
                <Battery size={15} className="text-slate-600 dark:text-slate-300" />
              )}
              <span>Живлення</span>
            </div>
            <div className="mt-1 text-sm font-mono-tabular font-bold">
              {batteryStatus.supported ? `${batteryStatus.level}%` : 'Мережа'}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">
              {batteryStatus.supported
                ? batteryStatus.charging
                  ? 'Заряджається'
                  : 'Від батареї'
                : 'Стабільне живлення'}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsControlCenterOpen(false);
              setIsTaskViewOpen(true);
            }}
            className="p-3 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-left hover:bg-slate-200/70 dark:hover:bg-slate-700/80 active:scale-95 transition-all"
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <Layers size={15} className="win10x-accent-text" />
              <span>Вікна</span>
            </div>
            <div className="mt-1 text-sm font-mono-tabular font-bold">{windows.length} активн.</div>
            <div className="text-[10px] win10x-accent-text font-medium">
              Відкрити огляд
            </div>
          </button>
        </div>
      </section>
    </div>
  );
};
