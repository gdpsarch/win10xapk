import React, { useMemo, useState } from 'react';
import { ChevronRight, Lock, Search, Settings, Smartphone, User } from 'lucide-react';
import { SYSTEM_APPS } from '../data/presets';
import { useLauncher } from '../context/LauncherContext';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { AppIcon } from './AppIcon';

export const StartMenu: React.FC = () => {
  const {
    isStartOpen,
    setIsStartOpen,
    androidApps,
    appsSource,
    openSystemApp,
    launchAndroidApp,
    openAndroidSettings,
    lockScreen,
    isPhoneMode,
    settings,
  } = useLauncher();

  const [query, setQuery] = useState('');
  const [showAllApps, setShowAllApps] = useState(false);

  const animMs =
    settings.windowAnimationSpeed === 'none'
      ? 0
      : settings.windowAnimationSpeed === 'fast'
      ? 110
      : 190;
  const { shouldRender, isVisible } = useAnimatedPresence(isStartOpen, animMs);

  const normalizedQuery = query.trim().toLowerCase();

  const allItems = useMemo(() => {
    const sys = SYSTEM_APPS.map((s) => ({
      id: `sys-${s.appType}`,
      name: s.title,
      subtitle: s.subtitle,
      iconKey: s.iconKey,
      iconBase64: undefined as string | undefined,
      isSystem: true as const,
      onLaunch: () => openSystemApp(s.appType),
    }));
    const androidSettingsShortcut = {
      id: 'android-system-settings',
      name: 'Налаштування Android',
      subtitle: 'Системні параметри ОС, Wi-Fi, Додатки, Лаунчер',
      iconKey: 'android-settings' as const,
      iconBase64: undefined as string | undefined,
      isSystem: true as const,
      onLaunch: () => openAndroidSettings('main'),
    };
    const systemTitles = new Set(SYSTEM_APPS.map((s) => s.title.toLowerCase()));
    const droid = androidApps
      .filter((a) => !a.builtinFallback && !systemTitles.has(a.name.toLowerCase()))
      .map((a) => ({
        id: a.id,
        name: a.name,
        subtitle: a.category,
        iconKey: a.iconKey,
        iconBase64: a.iconBase64,
        isSystem: false as const,
        onLaunch: () => launchAndroidApp(a),
      }));
    return [...sys, androidSettingsShortcut, ...droid];
  }, [androidApps, launchAndroidApp, openAndroidSettings, openSystemApp]);

  const filteredItems = useMemo(() => {
    if (!normalizedQuery) return allItems;
    return allItems.filter(
      (item) =>
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.subtitle.toLowerCase().includes(normalizedQuery)
    );
  }, [allItems, normalizedQuery]);

  if (!shouldRender) return null;

  const durationClass =
    settings.windowAnimationSpeed === 'none'
      ? 'duration-0'
      : settings.windowAnimationSpeed === 'fast'
      ? 'duration-100'
      : 'duration-200';

  return (
    <div
      className={`fixed inset-0 z-[650] flex items-end justify-center pt-3 pb-[74px] px-2.5 sm:px-4 ${
        isStartOpen ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) {
          setIsStartOpen(false);
        }
      }}
    >
      <section
        aria-label="Меню Пуск"
        className={`w-full max-w-[540px] max-h-[calc(100vh-88px)] flex flex-col rounded-2xl win10x-acrylic ${
          settings.showSurfaceBorders ? 'border border-white/80 dark:border-slate-700/80' : ''
        } ${
          settings.showSurfaceShadows ? 'shadow-[0_24px_64px_rgba(15,23,42,0.3)]' : ''
        } text-slate-900 dark:text-slate-100 overflow-hidden transition-all ${durationClass} ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isVisible
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 translate-y-4 scale-[0.97] pointer-events-none'
        } ${isPhoneMode ? 'max-w-full' : ''}`}
      >
        <div className="p-4 pb-3 border-b border-slate-200/70 dark:border-slate-800 shrink-0">
          <div className="relative flex items-center">
            <Search size={17} className="absolute left-3.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              inputMode="none"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Пошук програм і налаштувань..."
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-5">
          {normalizedQuery ? (
            <div>
              <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Результати пошуку ({filteredItems.length})
                </h2>
              </div>
              {filteredItems.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  Нічого не знайдено за запитом «{query}»
                </p>
              ) : (
                <div className="space-y-1">
                  {filteredItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setQuery('');
                        item.onLaunch();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 active:scale-[0.98] text-left transition-all"
                    >
                      <AppIcon iconKey={item.iconKey} iconBase64={item.iconBase64} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium truncate">{item.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : showAllApps ? (
            <div>
              <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="text-sm font-semibold">Усі додатки</h2>
                <button
                  type="button"
                  onClick={() => setShowAllApps(false)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 text-slate-700 dark:text-slate-200 transition-all whitespace-nowrap"
                >
                  Назад до закріплених
                </button>
              </div>
              <div className="space-y-1">
                {allItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.onLaunch}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 active:scale-[0.98] text-left transition-all min-h-[48px]"
                  >
                    <AppIcon iconKey={item.iconKey} iconBase64={item.iconBase64} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium truncate">{item.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                    {!item.isSystem && (
                      <span className="text-[11px] text-slate-400 shrink-0 flex items-center gap-1">
                        <Smartphone size={12} />
                        {appsSource === 'native' ? 'Android' : 'Онлайн'}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between mb-3 px-1">
                  <h2 className="text-sm font-semibold">Закріплені</h2>
                  <button
                    type="button"
                    onClick={() => setShowAllApps(true)}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 text-slate-700 dark:text-slate-200 transition-all whitespace-nowrap"
                  >
                    <span>Усі додатки</span>
                    <ChevronRight size={14} />
                  </button>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-4 gap-2">
                  {allItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onLaunch}
                      className="flex flex-col items-center justify-start gap-2 px-1.5 py-2.5 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 active:scale-95 transition-all min-h-[84px]"
                    >
                      <AppIcon iconKey={item.iconKey} iconBase64={item.iconBase64} size="md" />
                      <span className="text-[11.5px] font-medium leading-tight text-center line-clamp-2 break-words [overflow-wrap:anywhere] w-full">
                        {item.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2.5 px-1">
                  <h2 className="text-sm font-semibold">Каталог пакетів</h2>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {appsSource === 'native'
                      ? 'Синхронізація пакетів активна'
                      : 'Локальний каталог додатків'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {androidApps.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => launchAndroidApp(app)}
                      className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 active:scale-[0.98] text-left transition-all min-h-[48px]"
                    >
                      <AppIcon iconKey={app.iconKey} iconBase64={app.iconBase64} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium truncate">{app.name}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {app.packageName}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between px-4 py-3 bg-slate-100/80 dark:bg-slate-800/85 border-t border-slate-200/70 dark:border-slate-700/70 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              style={{ backgroundColor: 'var(--accent-primary)' }}
              className="w-8 h-8 rounded-full text-white flex items-center justify-center shrink-0"
            >
              <User size={16} />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">Користувач Android</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {appsSource === 'native' ? 'Нативний міст підключено' : 'Режим автономної сесії'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              title="Системні налаштування Android"
              onClick={() => openAndroidSettings('main')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold shadow-2xs transition-all whitespace-nowrap min-h-[40px]"
            >
              <Settings size={14} className="text-emerald-600 dark:text-emerald-400" />
              <span>Android</span>
            </button>
            <button
              type="button"
              onClick={lockScreen}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold shadow-2xs transition-all whitespace-nowrap min-h-[40px]"
            >
              <Lock size={14} className="text-slate-600 dark:text-slate-300" />
              <span>Заблокувати</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
