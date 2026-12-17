import React, { useRef, useState } from 'react';
import {
  Check,
  Cpu,
  Download,
  ImagePlus,
  Keyboard,
  LayoutGrid,
  Lock,
  Monitor,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sun,
  Tablet,
  Trash2,
  Upload,
} from 'lucide-react';
import { ACCENT_PRESETS, WALLPAPER_PRESETS } from '../../data/presets';
import { AndroidBridge } from '../../services/AndroidBridge';
import { useLauncher } from '../../context/LauncherContext';
import {
  DefaultWindowScale,
  DeviceMode,
  GridSpacing,
  IconLabelSize,
  IconSize,
  KeyboardKeyHeight,
  KeyboardLayoutLang,
  TaskbarHeight,
  TaskbarPosition,
  UnlockMethod,
  WindowAnimationSpeed,
  WindowCornerRadius,
} from '../../types/launcher';
import { AppIcon } from '../AppIcon';

type SettingsSection =
  | 'personalization'
  | 'desktop'
  | 'windows'
  | 'keyboard'
  | 'lockscreen'
  | 'system';

const KEYBOARD_LANG_OPTIONS: { id: KeyboardLayoutLang; label: string }[] = [
  { id: 'uk', label: 'Українська' },
  { id: 'en', label: 'English' },
  { id: 'pl', label: 'Polski' },
  { id: 'de', label: 'Deutsch' },
];

interface ToggleSwitchProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  description?: string;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onChange, label, description }) => (
  <div className="flex items-center justify-between gap-4 py-3 border-t border-slate-200 dark:border-slate-800 first:border-t-0 first:pt-0">
    <div>
      <div className="text-sm font-medium">{label}</div>
      {description && (
        <div className="text-xs text-slate-500 dark:text-slate-400">{description}</div>
      )}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      style={checked ? { backgroundColor: 'var(--accent-primary)' } : undefined}
      className={`relative w-11 h-6 rounded-full transition-all active:scale-95 shrink-0 ${
        checked ? '' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5.5' : 'translate-x-0.5'
        }`}
      />
    </button>
  </div>
);

export const SettingsApp: React.FC = () => {
  const {
    settings,
    updateSettings,
    keyboardSettings,
    updateKeyboardSettings,
    isPhoneMode,
    viewportWidth,
    viewportHeight,
    androidApps,
    appsSource,
    refreshAndroidApps,
    setIsKeyboardOpen,
    showToast,
    writeSettingsStatus,
    requestWriteSettingsPermission,
    checkWriteSettingsPermission,
    defaultLauncherStatus,
    requestDefaultLauncher,
    openAndroidSettings,
    lockScreen,
    clearAppCache,
    exportConfigJson,
    importConfigJson,
    resetAllSettings,
  } = useLauncher();

  const [section, setSection] = useState<SettingsSection>('personalization');
  const [customUrlInput, setCustomUrlInput] = useState(settings.customWallpaperUrl ?? '');
  const [testInput, setTestInput] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const wallpaperFileRef = useRef<HTMLInputElement | null>(null);
  const importConfigRef = useRef<HTMLInputElement | null>(null);

  const bridgeStatus = AndroidBridge.getEnvironmentStatus();

  const tabs: { id: SettingsSection; label: string; icon: React.ReactNode }[] = [
    { id: 'personalization', label: 'Персоналізація', icon: <Palette size={16} /> },
    { id: 'desktop', label: 'Стіл і панель', icon: <LayoutGrid size={16} /> },
    { id: 'windows', label: 'Вікна і масштаб', icon: <Monitor size={16} /> },
    { id: 'keyboard', label: 'Клавіатура', icon: <Keyboard size={16} /> },
    { id: 'lockscreen', label: 'Локскрін', icon: <Lock size={16} /> },
    { id: 'system', label: 'Система та Bridge', icon: <Cpu size={16} /> },
  ];

  const handleWallpaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      updateSettings({
        wallpaperId: 'custom',
        customWallpaperUrl: reader.result,
      });
      setCustomUrlInput('');
      showToast('Персоналізація', `Застосовано власні шпалери «${file.name}»`);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleExportConfig = () => {
    const json = exportConfigJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `win10x-launcher-config-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Експорт конфігурації', 'Файл JSON збережено на пристрій.', true);
  };

  const handleImportConfig = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const ok = importConfigJson(reader.result);
      if (!ok) {
        showToast('Помилка імпорту', 'Некоректний формат файлу конфігурації JSON.', true);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const toggleKeyboardLanguage = (lang: KeyboardLayoutLang) => {
    const current = keyboardSettings.enabledLanguages;
    const exists = current.includes(lang);
    if (exists && current.length <= 1) {
      showToast('Клавіатура', 'Має залишатися активною щонайменше одна розкладка.');
      return;
    }
    const nextList = exists ? current.filter((l) => l !== lang) : [...current, lang];
    const nextDefault = nextList.includes(keyboardSettings.language)
      ? keyboardSettings.language
      : nextList[0];
    updateKeyboardSettings({ enabledLanguages: nextList, language: nextDefault });
  };

  const deviceModes: { id: DeviceMode; label: string; desc: string; icon: React.ReactNode }[] = [
    {
      id: 'auto',
      label: 'Автоматично',
      desc: `За шириною (${viewportWidth}px)`,
      icon: <Monitor size={16} />,
    },
    {
      id: 'tablet',
      label: 'Планшет / ПК',
      desc: 'Віконний режим + Snap',
      icon: <Tablet size={16} />,
    },
    {
      id: 'phone',
      label: 'Телефон',
      desc: 'Вікна на весь екран',
      icon: <Smartphone size={16} />,
    },
  ];

  const segmentedBtn = (active: boolean) =>
    active
      ? 'text-white shadow-2xs'
      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700';

  return (
    <div className="flex flex-col sm:flex-row h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <aside className="sm:w-52 bg-slate-100/80 dark:bg-slate-900 border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-800 p-2 sm:p-3 flex sm:flex-col gap-1 overflow-x-auto shrink-0">
        {tabs.map((tab) => {
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                active
                  ? 'bg-white dark:bg-slate-800 win10x-accent-text shadow-2xs border border-slate-200/80 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </aside>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-white dark:bg-slate-900">
        {/* 1. ПЕРСОНАЛІЗАЦІЯ */}
        {section === 'personalization' && (
          <div className="space-y-6">
            {/* Світла / Темна тема */}
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-base font-semibold">Тема інтерфейсу</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Світле або темне оформлення панелі задач, меню «Пуск» і вікон.
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => updateSettings({ uiTheme: 'light' })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    settings.uiTheme === 'light'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Sun size={13} />
                  <span>Світла</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ uiTheme: 'dark' })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    settings.uiTheme === 'dark'
                      ? 'bg-slate-700 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Moon size={13} />
                  <span>Темна</span>
                </button>
              </div>
            </div>

            {/* Акцентні кольори */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold">Акцентний колір системи</h3>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {ACCENT_PRESETS.map((accent) => {
                  const selected = settings.accentColor === accent.id;
                  return (
                    <button
                      key={accent.id}
                      type="button"
                      onClick={() => updateSettings({ accentColor: accent.id })}
                      className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all ${
                        selected
                          ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span
                        style={{ backgroundColor: accent.primary }}
                        className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-white"
                      >
                        {selected && <Check size={12} />}
                      </span>
                      <span className="text-[11px] font-medium truncate">{accent.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Шпалери + власна картинка */}
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">Шпалери робочого столу</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Оберіть пресет, завантажте фото з пристрою або вставте URL.
                  </p>
                </div>
                <div>
                  <input
                    ref={wallpaperFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleWallpaperUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => wallpaperFileRef.current?.click()}
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-xs font-medium hover:brightness-110 transition-all"
                  >
                    <ImagePlus size={14} />
                    <span>Завантажити фото</span>
                  </button>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const url = customUrlInput.trim();
                  if (!url) return;
                  updateSettings({ wallpaperId: 'custom', customWallpaperUrl: url });
                  showToast('Шпалери', 'Зображення за URL застосовано.');
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  inputMode="none"
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  placeholder="https://... (власний URL зображення)"
                  className="flex-1 min-w-0 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="px-3 h-9 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 text-white text-xs font-medium shrink-0"
                >
                  Застосувати URL
                </button>
              </form>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {WALLPAPER_PRESETS.map((preset) => {
                  const selected = settings.wallpaperId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => updateSettings({ wallpaperId: preset.id })}
                      style={selected ? { borderColor: 'var(--accent-primary)' } : undefined}
                      className={`group relative rounded-xl overflow-hidden border text-left transition-all ${
                        selected ? 'ring-2 ring-blue-500/25' : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="aspect-video w-full relative overflow-hidden bg-slate-200 dark:bg-slate-800">
                        {preset.type === 'image' && preset.imageUrl ? (
                          <img
                            src={preset.imageUrl}
                            alt={preset.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full" style={{ background: preset.gradientCss }} />
                        )}
                        {selected && (
                          <div
                            style={{ backgroundColor: 'var(--accent-primary)' }}
                            className="absolute top-2 right-2 w-6 h-6 rounded-full text-white flex items-center justify-center shadow"
                          >
                            <Check size={13} />
                          </div>
                        )}
                      </div>
                      <div className="p-2 bg-white dark:bg-slate-900">
                        <div className="text-xs font-semibold truncate">{preset.name}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {preset.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">Розмиття шпалер</span>
                    <span className="font-mono-tabular font-semibold">{settings.wallpaperBlur}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    step={1}
                    value={settings.wallpaperBlur}
                    onChange={(e) => updateSettings({ wallpaperBlur: Number(e.target.value) })}
                    style={{ accentColor: 'var(--accent-primary)' }}
                    className="w-full"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">Затемнення фону</span>
                    <span className="font-mono-tabular font-semibold">{settings.wallpaperDim}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={65}
                    step={1}
                    value={settings.wallpaperDim}
                    onChange={(e) => updateSettings({ wallpaperDim: Number(e.target.value) })}
                    style={{ accentColor: 'var(--accent-primary)' }}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            {/* Ефект гласморфізму (Acrylic) */}
            <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold">Ефект гласморфізму (Acrylic)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">Щільність панелей</span>
                    <span className="font-mono-tabular font-semibold">{settings.acrylicOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={65}
                    max={99}
                    step={1}
                    value={settings.acrylicOpacity}
                    onChange={(e) => updateSettings({ acrylicOpacity: Number(e.target.value) })}
                    style={{ accentColor: 'var(--accent-primary)' }}
                    className="w-full"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">Сила розмиття (Blur)</span>
                    <span className="font-mono-tabular font-semibold">{settings.acrylicBlur}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={36}
                    step={2}
                    value={settings.acrylicBlur}
                    onChange={(e) => updateSettings({ acrylicBlur: Number(e.target.value) })}
                    style={{ accentColor: 'var(--accent-primary)' }}
                    className="w-full"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <ToggleSwitch
                  checked={settings.showSurfaceBorders}
                  onChange={() => updateSettings({ showSurfaceBorders: !settings.showSurfaceBorders })}
                  label="Тонкі світлові рамки панелей"
                  description="Контур навколо вікон, меню «Пуск» і панелі задач"
                />
                <ToggleSwitch
                  checked={settings.showSurfaceShadows}
                  onChange={() => updateSettings({ showSurfaceShadows: !settings.showSurfaceShadows })}
                  label="Глибокі тіні інтерфейсу"
                  description="Об'ємні тіні під активними вікнами та спливаючими меню"
                />
              </div>
            </div>
          </div>
        )}

        {/* 2. РОБОЧИЙ СТІЛ І ПАНЕЛЬ ЗАДАЧ */}
        {section === 'desktop' && (
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-base font-semibold">Сітка та ярлики робочого столу</h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Розмір іконок
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      { id: 'sm', label: 'Малі' },
                      { id: 'md', label: 'Серед.' },
                      { id: 'lg', label: 'Великі' },
                    ] as { id: IconSize; label: string }[]).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSettings({ desktopIconSize: opt.id })}
                        style={
                          settings.desktopIconSize === opt.id
                            ? { backgroundColor: 'var(--accent-primary)' }
                            : undefined
                        }
                        className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${segmentedBtn(
                          settings.desktopIconSize === opt.id
                        )}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Розмір шрифту підписів
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      { id: 'sm', label: 'Дрібн.' },
                      { id: 'md', label: 'Станд.' },
                      { id: 'lg', label: 'Крупн.' },
                    ] as { id: IconLabelSize; label: string }[]).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSettings({ desktopLabelSize: opt.id })}
                        style={
                          settings.desktopLabelSize === opt.id
                            ? { backgroundColor: 'var(--accent-primary)' }
                            : undefined
                        }
                        className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${segmentedBtn(
                          settings.desktopLabelSize === opt.id
                        )}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Відступи сітки
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      { id: 'compact', label: 'Щільні' },
                      { id: 'normal', label: 'Норма' },
                      { id: 'spacious', label: 'Широкі' },
                    ] as { id: GridSpacing; label: string }[]).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSettings({ desktopGridSpacing: opt.id })}
                        style={
                          settings.desktopGridSpacing === opt.id
                            ? { backgroundColor: 'var(--accent-primary)' }
                            : undefined
                        }
                        className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${segmentedBtn(
                          settings.desktopGridSpacing === opt.id
                        )}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <ToggleSwitch
                checked={settings.showDesktopLabels}
                onChange={() => updateSettings({ showDesktopLabels: !settings.showDesktopLabels })}
                label="Показувати підписи під іконками"
                description="Назви програм під ярликами на робочому столі"
              />
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-semibold">Панель задач (Taskbar)</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Позиція панелі
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([
                      { id: 'center', label: 'Знизу по центру' },
                      { id: 'full', label: 'На всю ширину' },
                    ] as { id: TaskbarPosition; label: string }[]).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSettings({ taskbarPosition: opt.id })}
                        style={
                          settings.taskbarPosition === opt.id
                            ? { backgroundColor: 'var(--accent-primary)' }
                            : undefined
                        }
                        className={`py-2 px-2 rounded-lg text-xs font-medium transition-colors ${segmentedBtn(
                          settings.taskbarPosition === opt.id
                        )}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Висота панелі
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      { id: 'compact', label: 'Компакт' },
                      { id: 'normal', label: 'Звичайна' },
                      { id: 'tall', label: 'Висока' },
                    ] as { id: TaskbarHeight; label: string }[]).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSettings({ taskbarHeight: opt.id })}
                        style={
                          settings.taskbarHeight === opt.id
                            ? { backgroundColor: 'var(--accent-primary)' }
                            : undefined
                        }
                        className={`py-2 rounded-lg text-xs font-medium transition-colors ${segmentedBtn(
                          settings.taskbarHeight === opt.id
                        )}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <ToggleSwitch
                  checked={settings.autoHideTaskbar}
                  onChange={() => updateSettings({ autoHideTaskbar: !settings.autoHideTaskbar })}
                  label="Автоприховування панелі задач"
                  description="З'являється при наведенні або дотику до нижнього краю екрана"
                />
                <ToggleSwitch
                  checked={settings.showTaskbarSeconds}
                  onChange={() =>
                    updateSettings({ showTaskbarSeconds: !settings.showTaskbarSeconds })
                  }
                  label="Секунди у системному годиннику"
                />
                <ToggleSwitch
                  checked={settings.showTaskbarBattery}
                  onChange={() =>
                    updateSettings({ showTaskbarBattery: !settings.showTaskbarBattery })
                  }
                  label="Індикатор батареї в треї"
                />
                <ToggleSwitch
                  checked={settings.showTaskbarKeyboardBtn}
                  onChange={() =>
                    updateSettings({ showTaskbarKeyboardBtn: !settings.showTaskbarKeyboardBtn })
                  }
                  label="Кнопка віртуальної клавіатури в треї"
                />
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-semibold">Віджети робочого столу</h3>
              <ToggleSwitch
                checked={settings.showWidgets}
                onChange={() => updateSettings({ showWidgets: !settings.showWidgets })}
                label="Панель віджетів на робочому столі"
                description="Загальне відображення блоку віджетів праворуч"
              />
              <ToggleSwitch
                checked={settings.showClockWidget}
                onChange={() => updateSettings({ showClockWidget: !settings.showClockWidget })}
                label="Віджет годинника та подій календаря"
              />
              <ToggleSwitch
                checked={settings.showNotesWidget}
                onChange={() => updateSettings({ showNotesWidget: !settings.showNotesWidget })}
                label="Віджет швидких нотаток"
              />
            </div>
          </div>
        )}

        {/* 3. ВІКНА І МАСШТАБ */}
        {section === 'windows' && (
          <div className="space-y-6">
            <div className="space-y-3">
              <div>
                <h3 className="text-base font-semibold">Режим пристрою</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Поточний активний профіль:{' '}
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {isPhoneMode ? 'Телефон (повноекранні вікна)' : 'Планшет / ПК (віконний режим)'}
                  </span>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {deviceModes.map((mode) => {
                  const active = settings.deviceMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => updateSettings({ deviceMode: mode.id })}
                      style={
                        active
                          ? { borderColor: 'var(--accent-primary)', backgroundColor: 'var(--accent-soft)' }
                          : undefined
                      }
                      className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-colors ${
                        active
                          ? ''
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">{mode.icon}</div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold">{mode.label}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {mode.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Масштаб усього інтерфейсу</span>
                <span className="text-xs font-mono-tabular font-semibold win10x-accent-text">
                  {Math.round(settings.uiScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.8}
                max={1.25}
                step={0.05}
                value={settings.uiScale}
                onChange={(e) => updateSettings({ uiScale: parseFloat(e.target.value) })}
                style={{ accentColor: 'var(--accent-primary)' }}
                className="w-full"
              />
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <h3 className="text-base font-semibold">Поведінка вікон</h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Швидкість анімацій
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      { id: 'smooth', label: 'Плавна' },
                      { id: 'fast', label: 'Швидка' },
                      { id: 'none', label: 'Без' },
                    ] as { id: WindowAnimationSpeed; label: string }[]).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSettings({ windowAnimationSpeed: opt.id })}
                        style={
                          settings.windowAnimationSpeed === opt.id
                            ? { backgroundColor: 'var(--accent-primary)' }
                            : undefined
                        }
                        className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${segmentedBtn(
                          settings.windowAnimationSpeed === opt.id
                        )}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Радіус кутів вікон
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      { id: 'sharp', label: 'Чіткі' },
                      { id: 'medium', label: 'Середні' },
                      { id: 'rounded', label: 'Плавні' },
                    ] as { id: WindowCornerRadius; label: string }[]).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSettings({ windowCornerRadius: opt.id })}
                        style={
                          settings.windowCornerRadius === opt.id
                            ? { backgroundColor: 'var(--accent-primary)' }
                            : undefined
                        }
                        className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${segmentedBtn(
                          settings.windowCornerRadius === opt.id
                        )}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Стартовий розмір вікон
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      { id: 'compact', label: 'Малий' },
                      { id: 'standard', label: 'Станд.' },
                      { id: 'large', label: 'Великий' },
                    ] as { id: DefaultWindowScale; label: string }[]).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSettings({ defaultWindowSize: opt.id })}
                        style={
                          settings.defaultWindowSize === opt.id
                            ? { backgroundColor: 'var(--accent-primary)' }
                            : undefined
                        }
                        className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${segmentedBtn(
                          settings.defaultWindowSize === opt.id
                        )}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <ToggleSwitch
                checked={settings.enableSnapLayouts}
                onChange={() =>
                  updateSettings({ enableSnapLayouts: !settings.enableSnapLayouts })
                }
                label="Прилипання вікон до країв (Snap Layouts)"
                description="Розгортання на половину або весь екран при перетягуванні до краю"
              />
            </div>
          </div>
        )}

        {/* 4. КЛАВІАТУРА */}
        {section === 'keyboard' && (
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-semibold">Кастомна екранна клавіатура</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Автоматично відкривається на кожному текстовому полі та зберігається в localStorage.
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Активні мови перемикання
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {KEYBOARD_LANG_OPTIONS.map((lang) => {
                  const enabled = keyboardSettings.enabledLanguages.includes(lang.id);
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => toggleKeyboardLanguage(lang.id)}
                      style={
                        enabled
                          ? { borderColor: 'var(--accent-primary)', backgroundColor: 'var(--accent-soft)' }
                          : undefined
                      }
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                        enabled
                          ? ''
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span>{lang.label}</span>
                      {enabled && <Check size={14} className="win10x-accent-text" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-sm font-medium">Мова за замовчуванням</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Початкова розкладка при відкритті
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {keyboardSettings.enabledLanguages.map((langId) => (
                  <button
                    key={langId}
                    type="button"
                    onClick={() => updateKeyboardSettings({ language: langId })}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                      keyboardSettings.language === langId
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {langId.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => updateKeyboardSettings({ mode: 'floating' })}
                style={
                  keyboardSettings.mode === 'floating'
                    ? { borderColor: 'var(--accent-primary)', backgroundColor: 'var(--accent-soft)' }
                    : undefined
                }
                className={`p-3 rounded-xl border text-left transition-colors ${
                  keyboardSettings.mode === 'floating'
                    ? ''
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="text-xs font-semibold">Плаваюча мініклава</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Перетягується по екрану на планшеті
                </div>
              </button>
              <button
                type="button"
                onClick={() => updateKeyboardSettings({ mode: 'docked' })}
                style={
                  keyboardSettings.mode === 'docked'
                    ? { borderColor: 'var(--accent-primary)', backgroundColor: 'var(--accent-soft)' }
                    : undefined
                }
                className={`p-3 rounded-xl border text-left transition-colors ${
                  keyboardSettings.mode === 'docked'
                    ? ''
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="text-xs font-semibold">Закріплена знизу</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Повноширинна панель (завжди в режимі телефону)
                </div>
              </button>
            </div>

            <div className="space-y-1">
              <ToggleSwitch
                checked={keyboardSettings.showNumberRow}
                onChange={() =>
                  updateKeyboardSettings({ showNumberRow: !keyboardSettings.showNumberRow })
                }
                label="Верхній ряд цифр (1–0)"
              />
              <ToggleSwitch
                checked={keyboardSettings.showArrowRow}
                onChange={() =>
                  updateKeyboardSettings({ showArrowRow: !keyboardSettings.showArrowRow })
                }
                label="Рядок стрілок керування курсором (← →)"
              />
              <ToggleSwitch
                checked={keyboardSettings.autoCapitalize}
                onChange={() =>
                  updateKeyboardSettings({ autoCapitalize: !keyboardSettings.autoCapitalize })
                }
                label="Автозаголовна літера після крапки"
              />
              <ToggleSwitch
                checked={keyboardSettings.soundEnabled}
                onChange={() =>
                  updateKeyboardSettings({ soundEnabled: !keyboardSettings.soundEnabled })
                }
                label="Звук натискання клавіш"
                description="М'який синтезований відгук через Web Audio API"
              />
              <ToggleSwitch
                checked={keyboardSettings.vibrationEnabled}
                onChange={() =>
                  updateKeyboardSettings({ vibrationEnabled: !keyboardSettings.vibrationEnabled })
                }
                label="Вібровідгук при наборі"
              />
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Висота клавіш
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'compact', label: 'Компактна' },
                  { id: 'normal', label: 'Стандартна' },
                  { id: 'tall', label: 'Висока' },
                ] as { id: KeyboardKeyHeight; label: string }[]).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateKeyboardSettings({ keyHeight: opt.id })}
                    style={
                      keyboardSettings.keyHeight === opt.id
                        ? { backgroundColor: 'var(--accent-primary)' }
                        : undefined
                    }
                    className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${segmentedBtn(
                      keyboardSettings.keyHeight === opt.id
                    )}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">Масштаб мініклави</span>
                  <span className="font-mono-tabular font-semibold win10x-accent-text">
                    {Math.round(keyboardSettings.scale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.25}
                  step={0.05}
                  value={keyboardSettings.scale}
                  onChange={(e) =>
                    updateKeyboardSettings({ scale: parseFloat(e.target.value) })
                  }
                  style={{ accentColor: 'var(--accent-primary)' }}
                  className="w-full"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">Прозорість клавіатури</span>
                  <span className="font-mono-tabular font-semibold win10x-accent-text">
                    {Math.round(keyboardSettings.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.0}
                  step={0.01}
                  value={keyboardSettings.opacity}
                  onChange={(e) =>
                    updateKeyboardSettings({ opacity: parseFloat(e.target.value) })
                  }
                  style={{ accentColor: 'var(--accent-primary)' }}
                  className="w-full"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                Координати: X={Math.round(keyboardSettings.floatingX)}, Y=
                {Math.round(keyboardSettings.floatingY)}
              </span>
              <button
                type="button"
                onClick={() => {
                  const centeredX = Math.max(
                    12,
                    Math.round((viewportWidth - 540 * keyboardSettings.scale) / 2)
                  );
                  const centeredY = Math.max(12, Math.round((viewportHeight - 300) / 2));
                  updateKeyboardSettings({
                    floatingX: centeredX,
                    floatingY: centeredY,
                    scale: 1,
                    opacity: 0.96,
                  });
                  showToast('Клавіатура', 'Позицію мініклавіатури відцентровано.');
                }}
                className="win10x-accent-text hover:underline font-medium"
              >
                Скинути по центру
              </button>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Поле для перевірки набору
                </span>
                <button
                  type="button"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => setIsKeyboardOpen(true)}
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                  className="px-3 py-1.5 rounded-lg text-white text-xs font-medium transition-colors"
                >
                  Показати клавіатуру
                </button>
              </div>
              <input
                type="text"
                inputMode="none"
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder="Торкніться тут та перевірте введення..."
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        )}

        {/* 5. ЕКРАН БЛОКУВАННЯ */}
        {section === 'lockscreen' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold">Екран блокування</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Формат годинника, інформація на екрані та спосіб входу в оболонку.
                </p>
              </div>
              <button
                type="button"
                onClick={lockScreen}
                style={{ backgroundColor: 'var(--accent-primary)' }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-white text-xs font-medium shrink-0"
              >
                <Lock size={14} />
                <span>Перевірити</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-sm font-medium">Формат часу</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Використовується на локскріні, у треї та віджетах
                </div>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => updateSettings({ lockClockFormat: '24h' })}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    settings.lockClockFormat === '24h'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  24 години
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ lockClockFormat: '12h' })}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    settings.lockClockFormat === '12h'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  12 год (AM/PM)
                </button>
              </div>
            </div>

            <div>
              <ToggleSwitch
                checked={settings.showLockWidgets}
                onChange={() => updateSettings({ showLockWidgets: !settings.showLockWidgets })}
                label="Віджет подій і нагадувань на локскріні"
              />
              <ToggleSwitch
                checked={settings.showLockBattery}
                onChange={() => updateSettings({ showLockBattery: !settings.showLockBattery })}
                label="Рівень заряду батареї у статус-барі локскріна"
              />
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-sm font-medium">Спосіб розблокування</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {([
                  { id: 'swipe', title: 'Свайп вгору', desc: 'Жест або Enter' },
                  { id: 'click', title: 'Швидкий клік', desc: 'Дотик у будь-якому місці' },
                  { id: 'pin', title: 'PIN-код', desc: 'Захист всередині лаунчера' },
                ] as { id: UnlockMethod; title: string; desc: string }[]).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateSettings({ unlockMethod: opt.id })}
                    style={
                      settings.unlockMethod === opt.id
                        ? { borderColor: 'var(--accent-primary)', backgroundColor: 'var(--accent-soft)' }
                        : undefined
                    }
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      settings.unlockMethod === opt.id
                        ? ''
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {opt.desc}
                    </div>
                  </button>
                ))}
              </div>

              {settings.unlockMethod === 'pin' && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold">Активний PIN-код (4–6 цифр)</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Стандартний PIN: 1234
                    </div>
                  </div>
                  <input
                    type="text"
                    inputMode="none"
                    maxLength={6}
                    value={settings.lockPin}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 6);
                      updateSettings({ lockPin: digits });
                    }}
                    placeholder="1234"
                    className="w-36 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono-tabular tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* 6. СИСТЕМА ТА BRIDGE */}
        {section === 'system' && (
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-semibold">Стан AndroidBridge та дозволи ОС</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Модуль{' '}
                <code className="font-mono-tabular text-[11px] bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">
                  Capacitor.Plugins.LauncherNative
                </code>{' '}
                для керування пакетами, яскравістю та гучністю.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Статус оболонки</span>
                <span className="font-semibold">{bridgeStatus.label}</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                {bridgeStatus.detail}
              </p>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                <span className="text-slate-500 dark:text-slate-400">Джерело додатків</span>
                <span className="font-mono-tabular font-semibold">
                  {appsSource === 'native' ? 'LauncherNative (APK)' : 'Автономний каталог'} (
                  {androidApps.length})
                </span>
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                <span className="text-slate-500 dark:text-slate-400">Системний лаунчер (Home)</span>
                <span
                  className={`font-semibold ${
                    defaultLauncherStatus.isDefault
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-blue-600 dark:text-blue-400'
                  }`}
                >
                  {defaultLauncherStatus.supported
                    ? defaultLauncherStatus.isDefault
                      ? 'Активний за замовчуванням'
                      : 'Потрібно обрати в ОС'
                    : 'Реєструється в APK'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                <span className="text-slate-500 dark:text-slate-400">Дозвіл WRITE_SETTINGS</span>
                <span
                  className={`font-semibold ${
                    writeSettingsStatus.granted
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {writeSettingsStatus.supported
                    ? writeSettingsStatus.granted
                      ? 'Надано'
                      : 'Потрібне підтвердження'
                    : 'Керується в APK'}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => openAndroidSettings('main')}
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-white text-xs font-medium hover:brightness-110 active:scale-95 transition-all"
                >
                  <Cpu size={14} />
                  <span>Відкрити налаштування Android</span>
                </button>
                <button
                  type="button"
                  onClick={() => requestDefaultLauncher(defaultLauncherStatus.isDefault)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium active:scale-95 transition-all"
                >
                  <Smartphone size={14} />
                  <span>
                    {defaultLauncherStatus.isDefault
                      ? 'Змінити / вимкнути системний лаунчер'
                      : 'Зробити системним лаунчером'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const granted = await checkWriteSettingsPermission();
                    if (granted) {
                      showToast('WRITE_SETTINGS', 'Дозвіл уже активний для зміни яскравості.', true);
                    } else {
                      await requestWriteSettingsPermission();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium active:scale-95 transition-all"
                >
                  <ShieldCheck size={14} />
                  <span>Перевірити / Запитати WRITE_SETTINGS</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await refreshAndroidApps();
                    showToast('Синхронізація пакетів', 'Список додатків оновлено');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium active:scale-95 transition-all"
                >
                  <RefreshCw size={14} />
                  <span>Оновити пакети</span>
                </button>
                <button
                  type="button"
                  onClick={clearAppCache}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium active:scale-95 transition-all"
                >
                  <Trash2 size={14} />
                  <span>Очистити кеш оглядача та даних</span>
                </button>
              </div>

              <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
                  Швидкі розділи системних налаштувань Android:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'home' as const, label: 'Головний екран (Home)' },
                    { id: 'apps' as const, label: 'Додатки' },
                    { id: 'wifi' as const, label: 'Wi-Fi' },
                    { id: 'display' as const, label: 'Екран' },
                    { id: 'battery' as const, label: 'Батарея' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openAndroidSettings(item.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium active:scale-95 transition-all"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Експорт / Імпорт / Скидання конфігурації */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div>
                <h4 className="text-sm font-semibold">Резервна копія конфігурації (JSON)</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Збережіть або перенесіть усі налаштування лаунчера, клавіатури та панелі керування.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportConfig}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-medium transition-colors"
                >
                  <Download size={14} />
                  <span>Експорт JSON</span>
                </button>

                <input
                  ref={importConfigRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportConfig}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importConfigRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors"
                >
                  <Upload size={14} />
                  <span>Імпорт JSON</span>
                </button>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-medium transition-colors ml-auto"
                  >
                    <RotateCcw size={14} />
                    <span>Скинути всі налаштування</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={() => {
                        resetAllSettings();
                        setConfirmReset(false);
                      }}
                      className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium"
                    >
                      Підтвердити скидання
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-2.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-xs font-medium"
                    >
                      Скасувати
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Зареєстровані пакети ({androidApps.length})
              </h4>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {androidApps.map((app) => (
                  <div
                    key={app.id}
                    className="flex items-center gap-3 px-3.5 py-2.5 bg-white dark:bg-slate-900 text-xs"
                  >
                    <AppIcon iconKey={app.iconKey} iconBase64={app.iconBase64} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold truncate">{app.name}</div>
                      <div className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 truncate">
                        {app.packageName}
                      </div>
                    </div>
                    {AndroidBridge.isNativeAvailable() ? (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await AndroidBridge.uninstallApp(app.packageName);
                          showToast('Видалення', res.reason);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                        title="Видалити пакет"
                      >
                        <Trash2 size={14} />
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400 shrink-0">{app.category}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
