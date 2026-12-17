import React, { useEffect, useRef, useState } from 'react';
import {
  FilePlus2,
  Image as ImageIcon,
  Keyboard,
  LayoutGrid,
  Lock,
  Moon,
  Settings,
  Sun,
  Terminal,
} from 'lucide-react';
import { SYSTEM_APPS } from '../data/presets';
import { useLauncher } from '../context/LauncherContext';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { AppIcon } from './AppIcon';

export const Desktop: React.FC = () => {
  const {
    activeWallpaper,
    androidApps,
    openSystemApp,
    launchAndroidApp,
    openAndroidSettings,
    requestDefaultLauncher,
    contextMenu,
    openContextMenu,
    closeContextMenu,
    createQuickNote,
    lockScreen,
    isKeyboardOpen,
    setIsKeyboardOpen,
    setIsStartOpen,
    isPhoneMode,
    settings,
    updateSettings,
  } = useLauncher();

  const ctxAnimMs =
    settings.windowAnimationSpeed === 'none'
      ? 0
      : settings.windowAnimationSpeed === 'fast'
      ? 90
      : 150;
  const { shouldRender: shouldRenderCtx, isVisible: isCtxVisible } = useAnimatedPresence(
    contextMenu.isOpen,
    ctxAnimMs
  );

  const [imgFailed, setImgFailed] = useState(false);
  const longPressTimerRef = useRef<number | null>(null);
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setImgFailed(false);
  }, [activeWallpaper.imageUrl]);

  const handleDesktopPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;

    setIsStartOpen(false);
    closeContextMenu();

    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      pressOriginRef.current = { x: e.clientX, y: e.clientY };
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = window.setTimeout(() => {
        openContextMenu(e.clientX, e.clientY);
        longPressTimerRef.current = null;
      }, 480);
    }
  };

  const handleDesktopPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!longPressTimerRef.current || !pressOriginRef.current) return;
    const dx = Math.abs(e.clientX - pressOriginRef.current.x);
    const dy = Math.abs(e.clientY - pressOriginRef.current.y);
    if (dx > 10 || dy > 10) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const clearLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    openContextMenu(e.clientX, e.clientY);
  };

  const systemTitles = new Set(SYSTEM_APPS.map((s) => s.title.toLowerCase()));
  const uniqueAndroidApps = androidApps.filter(
    (app) => !app.builtinFallback && !systemTitles.has(app.name.toLowerCase())
  );

  const desktopShortcuts = [
    ...SYSTEM_APPS.map((sys) => ({
      id: `sys-${sys.appType}`,
      label: sys.title,
      iconKey: sys.iconKey,
      iconBase64: undefined as string | undefined,
      onOpen: () => openSystemApp(sys.appType),
    })),
    {
      id: 'android-system-settings',
      label: 'Налаштування Android',
      iconKey: 'android-settings' as const,
      iconBase64: undefined as string | undefined,
      onOpen: () => openAndroidSettings('main'),
    },
    ...uniqueAndroidApps.slice(0, 5).map((app) => ({
      id: app.id,
      label: app.name,
      iconKey: app.iconKey,
      iconBase64: app.iconBase64,
      onOpen: () => launchAndroidApp(app),
    })),
  ];

  const labelColorClass = activeWallpaper.isDark
    ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
    : 'text-slate-900 drop-shadow-[0_1px_2px_rgba(255,255,255,0.85)]';

  const shortcutHoverClass = activeWallpaper.isDark
    ? 'hover:bg-white/15 active:bg-white/25'
    : 'hover:bg-white/45 active:bg-white/65';

  const iconCompSize =
    settings.desktopIconSize === 'sm'
      ? 'sm'
      : settings.desktopIconSize === 'lg'
      ? 'lg'
      : 'md';

  const tileBoxClass =
    settings.desktopIconSize === 'sm'
      ? isPhoneMode
        ? 'w-full max-w-[104px] min-h-[76px]'
        : 'w-[96px] min-h-[82px]'
      : settings.desktopIconSize === 'lg'
      ? isPhoneMode
        ? 'w-full max-w-[116px] min-h-[100px]'
        : 'w-[118px] min-h-[106px]'
      : isPhoneMode
      ? 'w-full max-w-[110px] min-h-[88px]'
      : 'w-[108px] min-h-[92px]';

  const labelSizeClass =
    settings.desktopLabelSize === 'sm'
      ? 'text-[10.5px]'
      : settings.desktopLabelSize === 'lg'
      ? 'text-[13px]'
      : 'text-[12px]';

  const gridGapClass =
    settings.desktopGridSpacing === 'compact'
      ? 'gap-1.5'
      : settings.desktopGridSpacing === 'spacious'
      ? 'gap-4'
      : 'gap-2.5';

  const wallpaperFilterStyle: React.CSSProperties = {
    filter: settings.wallpaperBlur > 0 ? `blur(${settings.wallpaperBlur}px)` : undefined,
    transform: settings.wallpaperBlur > 0 ? 'scale(1.06)' : undefined,
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      onPointerDown={handleDesktopPointerDown}
      onPointerMove={handleDesktopPointerMove}
      onPointerUp={clearLongPress}
      onPointerCancel={clearLongPress}
      onContextMenu={handleContextMenu}
    >
      {/* Фон робочого столу */}
      {activeWallpaper.type === 'image' && activeWallpaper.imageUrl && !imgFailed ? (
        <img
          src={activeWallpaper.imageUrl}
          alt={activeWallpaper.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          style={wallpaperFilterStyle}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none transition-all duration-300"
        />
      ) : (
        <div
          className="absolute inset-0 w-full h-full pointer-events-none transition-all duration-300"
          style={{
            ...wallpaperFilterStyle,
            background:
              activeWallpaper.gradientCss ||
              'radial-gradient(120% 90% at 20% 10%, #dbeafe 0%, #e2e8f0 50%, #cbd5e1 100%)',
          }}
        />
      )}

      {/* Затемнення фону шпалер */}
      {settings.wallpaperDim > 0 && (
        <div
          aria-hidden="true"
          style={{ opacity: settings.wallpaperDim / 100 }}
          className="absolute inset-0 bg-slate-950 pointer-events-none transition-opacity duration-200"
        />
      )}

      {/* Сітка ярликів робочого столу */}
      <div
        className={`relative z-10 ${
          settings.autoHideTaskbar ? 'h-full' : 'h-[calc(100%-76px)]'
        } p-4 sm:p-6 safe-desktop-pad pointer-events-none ${
          isPhoneMode
            ? `grid grid-cols-3 sm:grid-cols-4 ${gridGapClass} content-start justify-items-center`
            : `flex flex-col flex-wrap content-start ${gridGapClass}`
        }`}
      >
        {desktopShortcuts.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              closeContextMenu();
              setIsStartOpen(false);
              item.onOpen();
            }}
            style={{ outlineColor: 'var(--accent-primary)' }}
            className={`pointer-events-auto group flex flex-col items-center justify-start gap-1.5 px-1.5 py-2 rounded-xl transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 ${tileBoxClass} ${shortcutHoverClass}`}
          >
            <div className="transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
              <AppIcon
                iconKey={item.iconKey}
                iconBase64={item.iconBase64}
                size={iconCompSize}
                className={settings.desktopIconSize === 'lg' ? '!w-14 !h-14' : undefined}
              />
            </div>
            {settings.showDesktopLabels && (
              <span
                className={`${labelSizeClass} font-medium leading-tight text-center line-clamp-2 break-words [overflow-wrap:anywhere] w-full ${labelColorClass}`}
              >
                {item.label}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Контекстне меню (ПКМ / довгий тап) */}
      {shouldRenderCtx && (
        <div
          role="menu"
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            left: contextMenu.x,
            top: contextMenu.y,
            transitionDuration: `${ctxAnimMs}ms`,
          }}
          className={`fixed z-[900] w-56 rounded-xl win10x-acrylic ${
            settings.showSurfaceBorders ? 'border border-white/75 dark:border-slate-700/80' : ''
          } ${
            settings.showSurfaceShadows ? 'shadow-[0_20px_50px_rgba(15,23,42,0.28)]' : ''
          } py-1.5 text-slate-800 dark:text-slate-100 origin-top-left transition-[transform,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isCtxVisible
              ? 'opacity-100 scale-100 pointer-events-auto'
              : 'opacity-0 scale-95 pointer-events-none'
          }`}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => openSystemApp('settings')}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-sm text-left hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all active:scale-[0.98]"
          >
            <ImageIcon size={16} className="text-sky-600 dark:text-sky-400 shrink-0" />
            <span>Змінити шпалери</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              closeContextMenu();
              createQuickNote();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-sm text-left hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all active:scale-[0.98]"
          >
            <FilePlus2 size={16} className="text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Створити нотатку</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => openSystemApp('terminal')}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-sm text-left hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all active:scale-[0.98]"
          >
            <Terminal size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Відкрити термінал</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              closeContextMenu();
              updateSettings({
                uiTheme: settings.uiTheme === 'dark' ? 'light' : 'dark',
              });
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-sm text-left hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all active:scale-[0.98]"
          >
            {settings.uiTheme === 'dark' ? (
              <Sun size={16} className="text-amber-400 shrink-0" />
            ) : (
              <Moon size={16} className="text-slate-600 shrink-0" />
            )}
            <span>
              {settings.uiTheme === 'dark' ? 'Світла тема вікон' : 'Темна тема вікон'}
            </span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => openSystemApp('settings')}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-sm text-left hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all active:scale-[0.98]"
          >
            <Settings size={16} className="text-slate-600 dark:text-slate-300 shrink-0" />
            <span>Налаштування лаунчера</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => openAndroidSettings('main')}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-sm text-left hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all active:scale-[0.98]"
          >
            <Settings size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Налаштування Android</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              closeContextMenu();
              requestDefaultLauncher(true);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-sm text-left hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all active:scale-[0.98]"
          >
            <LayoutGrid size={16} className="text-blue-600 dark:text-blue-400 shrink-0" />
            <span>Змінити лаунчер (Home)</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              closeContextMenu();
              updateSettings({ showWidgets: !settings.showWidgets });
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-sm text-left hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all active:scale-[0.98]"
          >
            <LayoutGrid size={16} className="win10x-accent-text shrink-0" />
            <span>{settings.showWidgets ? 'Сховати віджети' : 'Показати віджети'}</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              closeContextMenu();
              setIsKeyboardOpen(!isKeyboardOpen);
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-sm text-left hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all active:scale-[0.98]"
          >
            <Keyboard size={16} className="text-slate-600 dark:text-slate-300 shrink-0" />
            <span>{isKeyboardOpen ? 'Сховати клавіатуру' : 'Екранна клавіатура'}</span>
          </button>
          <div className="my-1 border-t border-slate-200/80 dark:border-slate-700/80" />
          <button
            type="button"
            role="menuitem"
            onClick={lockScreen}
            className="w-full flex items-center gap-3 px-3.5 py-2 text-sm text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-all active:scale-[0.98]"
          >
            <Lock size={16} className="shrink-0" />
            <span>Заблокувати екран</span>
          </button>
        </div>
      )}
    </div>
  );
};
