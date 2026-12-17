import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ACCENT_PRESETS, SYSTEM_APPS, WALLPAPER_PRESETS } from '../data/presets';
import { AndroidBridge, OFFLINE_SESSION_APPS } from '../services/AndroidBridge';
import { getAllNotesFromDb, saveAllNotesToDb } from '../services/storageDb';
import {
  AndroidAppInfo,
  AppWindowState,
  CalendarEvent,
  ContextMenuState,
  ControlCenterState,
  KeyboardSettings,
  LauncherSettings,
  NoteItem,
  SnapZone,
  WallpaperPreset,
  WindowAppType,
} from '../types/launcher';

export const STORAGE_KEYS = {
  LAUNCHER_SETTINGS: 'win10x_launcher_settings_v1',
  KEYBOARD_SETTINGS: 'win10x_keyboard_settings_v1',
  CONTROL_CENTER: 'win10x_control_center_v1',
  CALENDAR_EVENTS: 'win10x_calendar_events_v1',
  NOTES: 'win10x_notes_v1',
};

export const DEFAULT_LAUNCHER_SETTINGS: LauncherSettings = {
  wallpaperId: 'fluent-bloom',
  customWallpaperUrl: '',
  wallpaperBlur: 0,
  wallpaperDim: 0,
  uiTheme: 'light',
  accentColor: 'blue',
  acrylicOpacity: 92,
  acrylicBlur: 24,
  showSurfaceBorders: true,
  showSurfaceShadows: true,

  desktopIconSize: 'md',
  desktopLabelSize: 'md',
  desktopGridSpacing: 'normal',
  showDesktopLabels: true,
  taskbarPosition: 'center',
  taskbarHeight: 'normal',
  autoHideTaskbar: false,
  showTaskbarSeconds: false,
  showTaskbarBattery: true,
  showTaskbarKeyboardBtn: true,
  showWidgets: true,
  showClockWidget: true,
  showNotesWidget: true,

  deviceMode: 'auto',
  uiScale: 1,
  windowAnimationSpeed: 'smooth',
  windowCornerRadius: 'rounded',
  enableSnapLayouts: true,
  defaultWindowSize: 'standard',

  lockClockFormat: '24h',
  showLockWidgets: true,
  showLockBattery: true,
  unlockMethod: 'swipe',
  lockPin: '1234',
};

export const DEFAULT_KEYBOARD_SETTINGS: KeyboardSettings = {
  mode: 'floating',
  showNumberRow: true,
  showArrowRow: false,
  autoCapitalize: true,
  soundEnabled: false,
  vibrationEnabled: true,
  keyHeight: 'normal',
  language: 'uk',
  enabledLanguages: ['uk', 'en'],
  scale: 1,
  opacity: 0.96,
  floatingX: 160,
  floatingY: 280,
};

export const DEFAULT_CONTROL_CENTER: ControlCenterState = {
  brightness: 100,
  volume: 75,
  wifiEnabled: true,
  bluetoothEnabled: false,
  doNotDisturb: false,
  nightLight: false,
  autoSyncPackages: true,
};

const DEFAULT_NOTES: NoteItem[] = [
  {
    id: 'note-welcome',
    title: 'Нотатки Windows 10X',
    content:
      'Нотатки автоматично зберігаються в IndexedDB та localStorage.\n\nКорисні можливості:\n• Перемикання розкладок (UA / EN / PL / DE / #+=) на вбудованій клавіатурі\n• Прилипання вікон до країв екрана (Snap ліворуч, праворуч або на весь екран)\n• Календар подій, Панель керування та Термінал (help, apps, windows, closeall, lock, theme).',
    updatedAt: Date.now(),
  },
];

function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const DEFAULT_CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: 'evt-welcome',
    dateKey: getTodayDateKey(),
    time: '14:00',
    title: 'Перевірка оновлень системи',
  },
];

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function loadArrayFromStorage<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export interface ToastNotice {
  id: string;
  title: string;
  description?: string;
}

export interface BatteryStatus {
  level: number;
  charging: boolean;
  supported: boolean;
}

interface BatteryManagerLike {
  level: number;
  charging: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

interface LauncherContextValue {
  viewportWidth: number;
  viewportHeight: number;
  isPhoneMode: boolean;
  settings: LauncherSettings;
  updateSettings: (partial: Partial<LauncherSettings>) => void;
  activeWallpaper: WallpaperPreset;
  keyboardSettings: KeyboardSettings;
  updateKeyboardSettings: (partial: Partial<KeyboardSettings>) => void;
  controlCenter: ControlCenterState;
  updateControlCenter: (partial: Partial<ControlCenterState>) => void;
  writeSettingsStatus: { supported: boolean; granted: boolean };
  checkWriteSettingsPermission: () => Promise<boolean>;
  requestWriteSettingsPermission: () => Promise<void>;
  defaultLauncherStatus: { supported: boolean; isDefault: boolean; currentHomePackage?: string };
  checkDefaultLauncherStatus: () => Promise<boolean>;
  requestDefaultLauncher: (forceSettings?: boolean) => Promise<void>;
  openAndroidSettings: (
    section?: 'main' | 'home' | 'apps' | 'wifi' | 'bluetooth' | 'display' | 'sound' | 'battery'
  ) => Promise<void>;
  calendarEvents: CalendarEvent[];
  addCalendarEvent: (dateKey: string, title: string, time?: string) => void;
  deleteCalendarEvent: (id: string) => void;
  androidApps: AndroidAppInfo[];
  appsSource: 'native' | 'autonomous';
  refreshAndroidApps: () => Promise<void>;
  windows: AppWindowState[];
  closingWindowIds: string[];
  activeWindowId: string | null;
  openSystemApp: (appType: Exclude<WindowAppType, 'android-app'>) => void;
  openBrowserUrl: (url: string, title?: string) => void;
  pendingBrowserRequest: { url: string; title?: string; nonce: number } | null;
  launchAndroidApp: (app: AndroidAppInfo) => Promise<void>;
  focusWindow: (id: string) => void;
  closeWindow: (id: string) => void;
  closeAllWindows: () => void;
  minimizeWindow: (id: string) => void;
  toggleMaximizeWindow: (id: string) => void;
  snapWindow: (id: string, zone: SnapZone) => void;
  updateWindowBounds: (
    id: string,
    bounds: Partial<
      Pick<AppWindowState, 'x' | 'y' | 'width' | 'height' | 'snapZone' | 'restoreBounds' | 'isMaximized'>
    >
  ) => void;
  snapPreview: SnapZone;
  setSnapPreview: React.Dispatch<React.SetStateAction<SnapZone>>;
  altTabOpen: boolean;
  altTabIndex: number;
  cycleWindowSwitcher: () => void;
  isStartOpen: boolean;
  setIsStartOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isCalendarOpen: boolean;
  setIsCalendarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isControlCenterOpen: boolean;
  setIsControlCenterOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isTaskViewOpen: boolean;
  setIsTaskViewOpen: React.Dispatch<React.SetStateAction<boolean>>;
  closeAllFlyouts: () => void;
  isKeyboardOpen: boolean;
  setIsKeyboardOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isLocked: boolean;
  lockScreen: () => void;
  unlockScreen: () => void;
  contextMenu: ContextMenuState;
  openContextMenu: (x: number, y: number) => void;
  closeContextMenu: () => void;
  notes: NoteItem[];
  setNotes: React.Dispatch<React.SetStateAction<NoteItem[]>>;
  createQuickNote: () => void;
  lastFocusedInputRef: React.MutableRefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  toast: ToastNotice | null;
  showToast: (title: string, description?: string, force?: boolean) => void;
  dismissToast: () => void;
  batteryStatus: BatteryStatus;
  isOnline: boolean;
  clearAppCache: () => Promise<void>;
  exportConfigJson: () => string;
  importConfigJson: (rawJson: string) => boolean;
  resetAllSettings: () => void;
}

const LauncherContext = createContext<LauncherContextValue | null>(null);

export const LauncherProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [viewportHeight, setViewportHeight] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 800
  );

  const [settings, setSettings] = useState<LauncherSettings>(() =>
    loadFromStorage(STORAGE_KEYS.LAUNCHER_SETTINGS, DEFAULT_LAUNCHER_SETTINGS)
  );

  const [keyboardSettings, setKeyboardSettings] = useState<KeyboardSettings>(() => {
    const loaded = loadFromStorage(STORAGE_KEYS.KEYBOARD_SETTINGS, DEFAULT_KEYBOARD_SETTINGS);
    if (!Array.isArray(loaded.enabledLanguages) || loaded.enabledLanguages.length === 0) {
      loaded.enabledLanguages = ['uk', 'en'];
    }
    if (!loaded.enabledLanguages.includes(loaded.language)) {
      loaded.language = loaded.enabledLanguages[0];
    }
    if (typeof window !== 'undefined') {
      loaded.floatingX = Math.max(
        12,
        Math.min(loaded.floatingX, Math.max(12, window.innerWidth - 520))
      );
      loaded.floatingY = Math.max(
        12,
        Math.min(loaded.floatingY, Math.max(12, window.innerHeight - 360))
      );
    }
    return loaded;
  });

  const [controlCenter, setControlCenter] = useState<ControlCenterState>(() =>
    loadFromStorage(STORAGE_KEYS.CONTROL_CENTER, DEFAULT_CONTROL_CENTER)
  );

  const [writeSettingsStatus, setWriteSettingsStatus] = useState<{
    supported: boolean;
    granted: boolean;
  }>({ supported: false, granted: false });

  const [defaultLauncherStatus, setDefaultLauncherStatus] = useState<{
    supported: boolean;
    isDefault: boolean;
    currentHomePackage?: string;
  }>({ supported: false, isDefault: false });

  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(() =>
    loadArrayFromStorage(STORAGE_KEYS.CALENDAR_EVENTS, DEFAULT_CALENDAR_EVENTS)
  );

  const [notes, setNotes] = useState<NoteItem[]>(() => {
    const loaded = loadArrayFromStorage(STORAGE_KEYS.NOTES, DEFAULT_NOTES);
    return loaded.length > 0 ? loaded : DEFAULT_NOTES;
  });
  const notesHydratedRef = useRef(false);

  const [androidApps, setAndroidApps] = useState<AndroidAppInfo[]>(OFFLINE_SESSION_APPS);
  const [appsSource, setAppsSource] = useState<'native' | 'autonomous'>('autonomous');
  const [windows, setWindows] = useState<AppWindowState[]>([]);
  const [closingWindowIds, setClosingWindowIds] = useState<string[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const [pendingBrowserRequest, setPendingBrowserRequest] = useState<{
    url: string;
    title?: string;
    nonce: number;
  } | null>(null);

  const [snapPreview, setSnapPreview] = useState<SnapZone>('none');
  const [altTabOpen, setAltTabOpen] = useState(false);
  const [altTabIndex, setAltTabIndex] = useState(0);

  const [isStartOpen, setIsStartOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isControlCenterOpen, setIsControlCenterOpen] = useState(false);
  const [isTaskViewOpen, setIsTaskViewOpen] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ isOpen: false, x: 0, y: 0 });
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [batteryStatus, setBatteryStatus] = useState<BatteryStatus>({
    level: 100,
    charging: false,
    supported: false,
  });

  const zCounterRef = useRef<number>(20);
  const toastTimerRef = useRef<number | null>(null);
  const lastFocusedInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const dndRef = useRef<boolean>(controlCenter.doNotDisturb);
  const autoSyncRef = useRef<boolean>(controlCenter.autoSyncPackages);

  useEffect(() => {
    dndRef.current = controlCenter.doNotDisturb;
    autoSyncRef.current = controlCenter.autoSyncPackages;
  }, [controlCenter.doNotDisturb, controlCenter.autoSyncPackages]);

  const isPhoneMode = useMemo(() => {
    if (settings.deviceMode === 'phone') return true;
    if (settings.deviceMode === 'tablet') return false;
    return viewportWidth < 640;
  }, [settings.deviceMode, viewportWidth]);

  const activeWallpaper = useMemo<WallpaperPreset>(() => {
    if (settings.wallpaperId === 'custom' && settings.customWallpaperUrl) {
      return {
        id: 'custom',
        name: 'Власні шпалери',
        subtitle: 'Зображення користувача',
        type: 'image',
        imageUrl: settings.customWallpaperUrl,
        isDark: settings.uiTheme === 'dark',
      };
    }
    return WALLPAPER_PRESETS.find((w) => w.id === settings.wallpaperId) ?? WALLPAPER_PRESETS[0];
  }, [settings.customWallpaperUrl, settings.uiTheme, settings.wallpaperId]);

  // Sync Tailwind dark mode + CSS custom properties (accent, acrylic, anim speed, corner radius, uiScale)
  useEffect(() => {
    const root = document.documentElement;
    const isDark = settings.uiTheme === 'dark';
    root.classList.toggle('dark', isDark);

    const accent = ACCENT_PRESETS.find((a) => a.id === settings.accentColor) ?? ACCENT_PRESETS[0];
    root.style.setProperty('--accent-primary', accent.primary);
    root.style.setProperty('--accent-hover', accent.hover);
    root.style.setProperty('--accent-soft', isDark ? accent.softDark : accent.softLight);
    root.style.setProperty('--accent-ring', accent.ring);

    const alpha = Math.max(0.55, Math.min(0.99, settings.acrylicOpacity / 100));
    root.style.setProperty('--acrylic-opacity', alpha.toFixed(2));
    root.style.setProperty('--acrylic-blur', `${Math.max(0, Math.min(36, settings.acrylicBlur))}px`);

    const animMs =
      settings.windowAnimationSpeed === 'none'
        ? '0ms'
        : settings.windowAnimationSpeed === 'fast'
        ? '105ms'
        : '210ms';
    root.style.setProperty('--win-anim-ms', animMs);

    const radiusPx =
      settings.windowCornerRadius === 'sharp'
        ? '6px'
        : settings.windowCornerRadius === 'medium'
        ? '12px'
        : '18px';
    root.style.setProperty('--win-radius', radiusPx);

    const clampedScale = Math.max(0.8, Math.min(1.25, settings.uiScale || 1));
    root.style.fontSize = `${16 * clampedScale}px`;
  }, [
    settings.accentColor,
    settings.acrylicBlur,
    settings.acrylicOpacity,
    settings.uiScale,
    settings.uiTheme,
    settings.windowAnimationSpeed,
    settings.windowCornerRadius,
  ]);

  // Sync native Android system state, WRITE_SETTINGS & Default Home Launcher role
  const checkWriteSettingsPermission = useCallback(async () => {
    const res = await AndroidBridge.checkWriteSettingsPermission();
    setWriteSettingsStatus({ supported: res.supported, granted: res.granted });
    return res.granted;
  }, []);

  const checkDefaultLauncherStatus = useCallback(async () => {
    const res = await AndroidBridge.getDefaultLauncherStatus();
    setDefaultLauncherStatus({
      supported: res.supported,
      isDefault: res.isDefault,
      currentHomePackage: res.currentHomePackage,
    });
    return res.isDefault;
  }, []);

  useEffect(() => {
    const syncNativeHardware = async () => {
      const perm = await AndroidBridge.checkWriteSettingsPermission();
      setWriteSettingsStatus({ supported: perm.supported, granted: perm.granted });

      const homeStatus = await AndroidBridge.getDefaultLauncherStatus();
      setDefaultLauncherStatus({
        supported: homeStatus.supported,
        isDefault: homeStatus.isDefault,
        currentHomePackage: homeStatus.currentHomePackage,
      });

      const sysState = await AndroidBridge.getSystemState();
      if (sysState.supported) {
        setControlCenter((prev) => ({
          ...prev,
          brightness: typeof sysState.brightness === 'number' ? sysState.brightness : prev.brightness,
          volume: typeof sysState.volume === 'number' ? sysState.volume : prev.volume,
        }));
      }

      AndroidBridge.setFullscreenMode();
    };

    syncNativeHardware();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkWriteSettingsPermission();
        checkDefaultLauncherStatus();
        AndroidBridge.setFullscreenMode();
      }
    };
    const handleNativeResume = () => {
      checkWriteSettingsPermission();
      checkDefaultLauncherStatus();
      AndroidBridge.setFullscreenMode();
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('launcherResume', handleNativeResume);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('launcherResume', handleNativeResume);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [checkDefaultLauncherStatus, checkWriteSettingsPermission]);

  // Hydrate Notes from IndexedDB on mount
  useEffect(() => {
    getAllNotesFromDb().then((dbNotes) => {
      notesHydratedRef.current = true;
      if (dbNotes.length > 0) {
        setNotes(dbNotes);
      }
    });
  }, []);

  // Track viewport resize
  useEffect(() => {
    const onResize = () => {
      setViewportWidth(window.innerWidth);
      setViewportHeight(window.innerHeight);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Track online & battery status globally
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    let batteryRef: BatteryManagerLike | null = null;
    const updateBattery = () => {
      if (!batteryRef) return;
      setBatteryStatus({
        level: Math.round(batteryRef.level * 100),
        charging: Boolean(batteryRef.charging),
        supported: true,
      });
    };

    const nav = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManagerLike>;
    };
    if (typeof nav.getBattery === 'function') {
      nav
        .getBattery()
        .then((bat) => {
          batteryRef = bat;
          updateBattery();
          bat.addEventListener?.('levelchange', updateBattery);
          bat.addEventListener?.('chargingchange', updateBattery);
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      if (batteryRef) {
        batteryRef.removeEventListener?.('levelchange', updateBattery);
        batteryRef.removeEventListener?.('chargingchange', updateBattery);
      }
    };
  }, []);

  // Persist settings, control center, calendar events & notes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LAUNCHER_SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.KEYBOARD_SETTINGS, JSON.stringify(keyboardSettings));
    } catch {
      // ignore
    }
  }, [keyboardSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CONTROL_CENTER, JSON.stringify(controlCenter));
    } catch {
      // ignore
    }
  }, [controlCenter]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CALENDAR_EVENTS, JSON.stringify(calendarEvents));
    } catch {
      // ignore
    }
  }, [calendarEvents]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
    } catch {
      // ignore
    }
    if (notesHydratedRef.current) {
      saveAllNotesToDb(notes);
    }
  }, [notes]);

  // Автоматичне відкриття вбудованої клавіатури для будь-якого текстового поля
  useEffect(() => {
    const isTextField = (
      el: EventTarget | null
    ): el is HTMLInputElement | HTMLTextAreaElement => {
      if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) {
        return false;
      }
      if (el.disabled || el.readOnly) return false;
      if (el instanceof HTMLInputElement) {
        const nonTextTypes = new Set([
          'range',
          'checkbox',
          'radio',
          'button',
          'submit',
          'color',
          'file',
          'hidden',
        ]);
        if (nonTextTypes.has(el.type)) return false;
      }
      return true;
    };

    const activateBuiltInKeyboard = (target: HTMLInputElement | HTMLTextAreaElement) => {
      if (target.inputMode !== 'none') {
        target.inputMode = 'none';
      }
      lastFocusedInputRef.current = target;
      setIsKeyboardOpen(true);
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (isTextField(e.target)) {
        activateBuiltInKeyboard(e.target);
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (isTextField(e.target)) {
        activateBuiltInKeyboard(e.target);
      }
    };

    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('pointerup', handlePointerUp);
    return () => {
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const showToast = useCallback((title: string, description?: string, force = false) => {
    if (dndRef.current && !force) {
      return;
    }
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: String(Date.now()), title, description });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3600);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  const requestWriteSettingsPermission = useCallback(async () => {
    const res = await AndroidBridge.requestWriteSettingsPermission();
    setWriteSettingsStatus({ supported: res.supported, granted: res.granted });
    showToast('Системний дозвіл WRITE_SETTINGS', res.message, true);
  }, [showToast]);

  const requestDefaultLauncher = useCallback(
    async (forceSettings = false) => {
      const res = await AndroidBridge.requestDefaultLauncher(forceSettings);
      setDefaultLauncherStatus((prev) => ({
        ...prev,
        supported: res.supported,
        isDefault: res.isDefault,
      }));
      showToast('Системний лаунчер Android', res.message, true);
    },
    [showToast]
  );

  const openAndroidSettings = useCallback(
    async (
      section:
        | 'main'
        | 'home'
        | 'apps'
        | 'wifi'
        | 'bluetooth'
        | 'display'
        | 'sound'
        | 'battery' = 'main'
    ) => {
      setIsStartOpen(false);
      setIsCalendarOpen(false);
      setIsControlCenterOpen(false);
      setIsTaskViewOpen(false);
      setContextMenu((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
      const res = await AndroidBridge.openAndroidSettings(section);
      if (!res.opened) {
        showToast('Налаштування Android', res.message, true);
      }
    },
    [showToast]
  );

  const refreshAndroidApps = useCallback(async () => {
    const res = await AndroidBridge.getInstalledApps();
    setAndroidApps(res.apps);
    setAppsSource(res.source);
  }, []);

  // Підписка на screenOff і автоматичні зміни пакетів Android
  useEffect(() => {
    refreshAndroidApps();

    const unsubScreen = AndroidBridge.subscribeScreenOff(() => {
      setIsStartOpen(false);
      setIsCalendarOpen(false);
      setIsControlCenterOpen(false);
      setIsTaskViewOpen(false);
      setContextMenu({ isOpen: false, x: 0, y: 0 });
      setIsKeyboardOpen(false);
      setAltTabOpen(false);
      setIsLocked(true);
    });

    const unsubPackages = AndroidBridge.subscribePackageChanges(async (payload) => {
      if (!autoSyncRef.current) return;

      if (Array.isArray(payload.apps) && payload.apps.length > 0) {
        setAndroidApps(
          payload.apps.map((item) => ({
            ...item,
            iconKey: item.iconKey || 'android-settings',
            accentColor: item.accentColor || '#475569',
            category: item.category || 'Android',
          }))
        );
        setAppsSource('native');
      } else {
        await refreshAndroidApps();
      }

      const actionLabel =
        payload.eventType === 'added'
          ? 'Встановлено новий додаток'
          : payload.eventType === 'removed'
          ? 'Видалено додаток'
          : payload.eventType === 'replaced'
          ? 'Оновлено пакет'
          : 'Список додатків оновлено';

      showToast(actionLabel, payload.packageName || 'Синхронізація пакетів активна');
    });

    return () => {
      unsubScreen();
      unsubPackages();
    };
  }, [refreshAndroidApps, showToast]);

  const closeAllFlyouts = useCallback(() => {
    setIsStartOpen(false);
    setIsCalendarOpen(false);
    setIsControlCenterOpen(false);
    setIsTaskViewOpen(false);
    setContextMenu((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
  }, []);

  const updateSettings = useCallback((partial: Partial<LauncherSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      if (partial.uiTheme && partial.uiTheme !== prev.uiTheme) {
        AndroidBridge.setSystemTheme(partial.uiTheme);
      }
      return next;
    });
  }, []);

  const updateKeyboardSettings = useCallback((partial: Partial<KeyboardSettings>) => {
    setKeyboardSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const updateControlCenter = useCallback((partial: Partial<ControlCenterState>) => {
    setControlCenter((prev) => ({ ...prev, ...partial }));

    if (typeof partial.brightness === 'number') {
      AndroidBridge.setScreenBrightness(partial.brightness).then((res) => {
        if (res.nativeExecuted && res.needsPermission) {
          setWriteSettingsStatus((s) => ({ ...s, supported: true, granted: false }));
        } else if (res.appliedSystem) {
          setWriteSettingsStatus((s) => ({ ...s, supported: true, granted: true }));
        }
      });
    }

    if (typeof partial.volume === 'number') {
      AndroidBridge.setSystemVolume(partial.volume);
    }

    if (typeof partial.nightLight === 'boolean') {
      AndroidBridge.setSystemNightLight(partial.nightLight);
    }
  }, []);

  const addCalendarEvent = useCallback(
    (dateKey: string, title: string, time?: string) => {
      const cleanTitle = title.trim();
      if (!cleanTitle) return;
      const newEvent: CalendarEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        dateKey,
        time: time?.trim() || undefined,
        title: cleanTitle,
      };
      setCalendarEvents((prev) => [...prev, newEvent]);
      showToast('Календар', `Додано подію: «${cleanTitle}»`);
    },
    [showToast]
  );

  const deleteCalendarEvent = useCallback((id: string) => {
    setCalendarEvents((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const focusWindow = useCallback(
    (id: string) => {
      closeAllFlyouts();
      zCounterRef.current += 1;
      const nextZ = zCounterRef.current;
      setWindows((prev) =>
        prev.map((w) => (w.id === id ? { ...w, zIndex: nextZ, isMinimized: false } : w))
      );
      setActiveWindowId(id);
    },
    [closeAllFlyouts]
  );

  const getWindowScaleFactor = useCallback(() => {
    if (settings.defaultWindowSize === 'compact') return 0.85;
    if (settings.defaultWindowSize === 'large') return 1.15;
    return 1;
  }, [settings.defaultWindowSize]);

  const openSystemApp = useCallback(
    (appType: Exclude<WindowAppType, 'android-app'>) => {
      closeAllFlyouts();

      const def = SYSTEM_APPS.find((a) => a.appType === appType);
      if (!def) return;

      const sizeMult = getWindowScaleFactor();
      const barReserve = settings.autoHideTaskbar ? 12 : 76;

      setWindows((prev) => {
        const existing = prev.find((w) => w.appType === appType);
        zCounterRef.current += 1;
        const nextZ = zCounterRef.current;

        if (existing) {
          setClosingWindowIds((c) => c.filter((id) => id !== existing.id));
          setActiveWindowId(existing.id);
          return prev.map((w) =>
            w.id === existing.id ? { ...w, isMinimized: false, zIndex: nextZ } : w
          );
        }

        const safeW = Math.min(
          Math.round(def.defaultSize.width * sizeMult),
          Math.max(320, viewportWidth - 32)
        );
        const safeH = Math.min(
          Math.round(def.defaultSize.height * sizeMult),
          Math.max(240, viewportHeight - barReserve - 24)
        );
        const maxX = Math.max(8, viewportWidth - safeW - 8);
        const maxY = Math.max(8, viewportHeight - barReserve - safeH - 8);
        const offset = (prev.length % 5) * 24;
        const rawX = Math.round((viewportWidth - safeW) / 2) + offset - 24;
        const rawY = Math.round((viewportHeight - barReserve - safeH) / 2) + offset - 24;

        const newId = `win-${appType}`;
        setClosingWindowIds((c) => c.filter((id) => id !== newId));
        const newWin: AppWindowState = {
          id: newId,
          appType,
          title: def.title,
          iconKey: def.iconKey,
          x: Math.max(8, Math.min(rawX, maxX)),
          y: Math.max(8, Math.min(rawY, maxY)),
          width: safeW,
          height: safeH,
          zIndex: nextZ,
          isMinimized: false,
          isMaximized: false,
          snapZone: 'none',
        };
        setActiveWindowId(newId);
        return [...prev, newWin];
      });
    },
    [closeAllFlyouts, getWindowScaleFactor, settings.autoHideTaskbar, viewportHeight, viewportWidth]
  );

  const openBrowserUrl = useCallback(
    (url: string, title?: string) => {
      setPendingBrowserRequest({ url, title, nonce: Date.now() });
      openSystemApp('browser');
    },
    [openSystemApp]
  );

  const launchAndroidApp = useCallback(
    async (app: AndroidAppInfo) => {
      closeAllFlyouts();

      const result = await AndroidBridge.launchApp(app, { freeform: true });
      if (result.executed && result.mode === 'native') {
        showToast(app.name, `Запущено у вільному вікні (${app.packageName})`);
        return;
      }

      if (app.builtinFallback) {
        openSystemApp(app.builtinFallback);
        return;
      }

      if (app.webUrl) {
        openBrowserUrl(app.webUrl, app.name);
        return;
      }

      const sizeMult = getWindowScaleFactor();
      const barReserve = settings.autoHideTaskbar ? 12 : 76;

      setWindows((prev) => {
        const winId = `win-android-${app.id}`;
        const existing = prev.find((w) => w.id === winId);
        zCounterRef.current += 1;
        const nextZ = zCounterRef.current;

        if (existing) {
          setClosingWindowIds((c) => c.filter((id) => id !== existing.id));
          setActiveWindowId(existing.id);
          return prev.map((w) =>
            w.id === existing.id ? { ...w, isMinimized: false, zIndex: nextZ } : w
          );
        }

        const safeW = Math.min(Math.round(540 * sizeMult), Math.max(320, viewportWidth - 32));
        const safeH = Math.min(
          Math.round(540 * sizeMult),
          Math.max(240, viewportHeight - barReserve - 24)
        );
        const maxX = Math.max(8, viewportWidth - safeW - 8);
        const maxY = Math.max(8, viewportHeight - barReserve - safeH - 8);
        const offset = (prev.length % 4) * 24;
        const rawX = Math.round((viewportWidth - safeW) / 2) + offset - 20;
        const rawY = Math.round((viewportHeight - barReserve - safeH) / 2) + offset - 20;

        setClosingWindowIds((c) => c.filter((id) => id !== winId));
        const newWin: AppWindowState = {
          id: winId,
          appType: 'android-app',
          title: app.name,
          iconKey: app.iconKey,
          iconBase64: app.iconBase64,
          x: Math.max(8, Math.min(rawX, maxX)),
          y: Math.max(8, Math.min(rawY, maxY)),
          width: safeW,
          height: safeH,
          zIndex: nextZ,
          isMinimized: false,
          isMaximized: false,
          snapZone: 'none',
          androidApp: app,
        };
        setActiveWindowId(winId);
        return [...prev, newWin];
      });
    },
    [
      closeAllFlyouts,
      getWindowScaleFactor,
      openBrowserUrl,
      openSystemApp,
      settings.autoHideTaskbar,
      showToast,
      viewportHeight,
      viewportWidth,
    ]
  );

  const closeWindow = useCallback(
    (id: string) => {
      const animMs =
        settings.windowAnimationSpeed === 'none'
          ? 0
          : settings.windowAnimationSpeed === 'fast'
          ? 100
          : 185;

      const finalizeRemove = () => {
        setWindows((prev) => {
          const next = prev.filter((w) => w.id !== id);
          setActiveWindowId((curr) => {
            if (curr !== id) return curr;
            const visible = next.filter((w) => !w.isMinimized);
            if (visible.length === 0) return null;
            return visible.reduce((a, b) => (a.zIndex > b.zIndex ? a : b)).id;
          });
          return next;
        });
        setClosingWindowIds((prev) => prev.filter((cid) => cid !== id));
      };

      if (animMs === 0) {
        finalizeRemove();
        return;
      }

      setClosingWindowIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setActiveWindowId((curr) => {
        if (curr !== id) return curr;
        const visible = windows.filter((w) => w.id !== id && !w.isMinimized);
        if (visible.length === 0) return null;
        return visible.reduce((a, b) => (a.zIndex > b.zIndex ? a : b)).id;
      });
      window.setTimeout(finalizeRemove, animMs);
    },
    [settings.windowAnimationSpeed, windows]
  );

  const closeAllWindows = useCallback(() => {
    setClosingWindowIds([]);
    setWindows([]);
    setActiveWindowId(null);
    setIsTaskViewOpen(false);
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    setWindows((prev) => {
      const next = prev.map((w) => (w.id === id ? { ...w, isMinimized: true } : w));
      setActiveWindowId((curr) => {
        if (curr !== id) return curr;
        const visible = next.filter((w) => !w.isMinimized);
        if (visible.length === 0) return null;
        return visible.reduce((a, b) => (a.zIndex > b.zIndex ? a : b)).id;
      });
      return next;
    });
  }, []);

  const snapWindow = useCallback(
    (id: string, zone: SnapZone) => {
      zCounterRef.current += 1;
      const nextZ = zCounterRef.current;
      const barReserve = settings.autoHideTaskbar ? 12 : 76;
      const usableH = Math.max(260, viewportHeight - barReserve);

      setWindows((prev) =>
        prev.map((w) => {
          if (w.id !== id) return w;

          if (zone === 'none') {
            const rb = w.restoreBounds;
            return {
              ...w,
              isMaximized: false,
              snapZone: 'none',
              zIndex: nextZ,
              x: rb ? rb.x : w.x,
              y: rb ? rb.y : w.y,
              width: rb ? rb.width : w.width,
              height: rb ? rb.height : w.height,
              restoreBounds: undefined,
            };
          }

          const savedRestore =
            w.snapZone && w.snapZone !== 'none'
              ? w.restoreBounds
              : w.isMaximized
              ? w.restoreBounds
              : { x: w.x, y: w.y, width: w.width, height: w.height };

          if (zone === 'full') {
            return {
              ...w,
              isMaximized: true,
              isMinimized: false,
              snapZone: 'full',
              restoreBounds: savedRestore,
              zIndex: nextZ,
            };
          }

          const halfW = Math.floor(viewportWidth / 2);
          return {
            ...w,
            isMaximized: false,
            isMinimized: false,
            snapZone: zone,
            restoreBounds: savedRestore,
            x: zone === 'left' ? 0 : halfW,
            y: 0,
            width: zone === 'left' ? halfW : viewportWidth - halfW,
            height: usableH,
            zIndex: nextZ,
          };
        })
      );
      setActiveWindowId(id);
    },
    [settings.autoHideTaskbar, viewportHeight, viewportWidth]
  );

  const toggleMaximizeWindow = useCallback((id: string) => {
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        if (w.isMaximized || (w.snapZone && w.snapZone !== 'none')) {
          const rb = w.restoreBounds;
          return {
            ...w,
            isMaximized: false,
            isMinimized: false,
            snapZone: 'none',
            zIndex: nextZ,
            x: rb ? rb.x : w.x,
            y: rb ? rb.y : w.y,
            width: rb ? rb.width : w.width,
            height: rb ? rb.height : w.height,
            restoreBounds: undefined,
          };
        }
        return {
          ...w,
          isMaximized: true,
          isMinimized: false,
          snapZone: 'full',
          restoreBounds: { x: w.x, y: w.y, width: w.width, height: w.height },
          zIndex: nextZ,
        };
      })
    );
    setActiveWindowId(id);
  }, []);

  const updateWindowBounds = useCallback(
    (
      id: string,
      bounds: Partial<
        Pick<
          AppWindowState,
          'x' | 'y' | 'width' | 'height' | 'snapZone' | 'restoreBounds' | 'isMaximized'
        >
      >
    ) => {
      setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, ...bounds } : w)));
    },
    []
  );

  const cycleWindowSwitcher = useCallback(() => {
    if (windows.length === 0) return;
    const ordered = [...windows].sort((a, b) => b.zIndex - a.zIndex);
    const currentIdx = ordered.findIndex((w) => w.id === activeWindowId);
    const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % ordered.length : 0;
    focusWindow(ordered[nextIdx].id);
  }, [activeWindowId, focusWindow, windows]);

  const lockScreen = useCallback(() => {
    closeAllFlyouts();
    setIsKeyboardOpen(false);
    setAltTabOpen(false);
    setIsLocked(true);
  }, [closeAllFlyouts]);

  const unlockScreen = useCallback(() => {
    setIsLocked(false);
  }, []);

  const openContextMenu = useCallback(
    (x: number, y: number) => {
      setIsStartOpen(false);
      setIsCalendarOpen(false);
      setIsControlCenterOpen(false);
      setIsTaskViewOpen(false);
      const menuW = 236;
      const menuH = 296;
      const clampedX = Math.min(x, Math.max(12, viewportWidth - menuW - 12));
      const clampedY = Math.min(y, Math.max(12, viewportHeight - menuH - 84));
      setContextMenu({ isOpen: true, x: clampedX, y: clampedY });
    },
    [viewportHeight, viewportWidth]
  );

  const closeContextMenu = useCallback(() => {
    setContextMenu((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
  }, []);

  const createQuickNote = useCallback(() => {
    const newNote: NoteItem = {
      id: `note-${Date.now()}`,
      title: 'Нова нотатка',
      content: '',
      updatedAt: Date.now(),
    };
    setNotes((prev) => [newNote, ...prev]);
    openSystemApp('notes');
  }, [openSystemApp]);

  const clearAppCache = useCallback(async () => {
    let clearedCount = 0;
    try {
      sessionStorage.clear();
      clearedCount += 1;
    } catch {
      // ignore
    }
    if (typeof caches !== 'undefined') {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
        clearedCount += keys.length;
      } catch {
        // ignore
      }
    }
    window.dispatchEvent(new CustomEvent('win10xClearBrowserCache'));
    showToast(
      'Кеш очищено',
      `Тимчасові дані та вкладки оглядача скинуто (${clearedCount} областей).`,
      true
    );
  }, [showToast]);

  const exportConfigJson = useCallback(() => {
    return JSON.stringify(
      {
        version: 2,
        exportedAt: new Date().toISOString(),
        settings,
        keyboardSettings,
        controlCenter,
      },
      null,
      2
    );
  }, [controlCenter, keyboardSettings, settings]);

  const importConfigJson = useCallback(
    (rawJson: string): boolean => {
      try {
        const parsed = JSON.parse(rawJson);
        if (!parsed || typeof parsed !== 'object') return false;
        if (parsed.settings && typeof parsed.settings === 'object') {
          setSettings((prev) => ({ ...prev, ...parsed.settings }));
        }
        if (parsed.keyboardSettings && typeof parsed.keyboardSettings === 'object') {
          setKeyboardSettings((prev) => ({ ...prev, ...parsed.keyboardSettings }));
        }
        if (parsed.controlCenter && typeof parsed.controlCenter === 'object') {
          setControlCenter((prev) => ({ ...prev, ...parsed.controlCenter }));
        }
        showToast('Імпорт конфігурації', 'Параметри оболонки успішно відновлено.', true);
        return true;
      } catch {
        return false;
      }
    },
    [showToast]
  );

  const resetAllSettings = useCallback(() => {
    setSettings(DEFAULT_LAUNCHER_SETTINGS);
    setKeyboardSettings(DEFAULT_KEYBOARD_SETTINGS);
    setControlCenter(DEFAULT_CONTROL_CENTER);
    showToast('Скидання налаштувань', 'Відновлено стандартні параметри Windows 10X.', true);
  }, [showToast]);

  // Global keyboard shortcuts: Escape & Alt+Tab window switcher
  useEffect(() => {
    const orderedByZ = () => [...windows].sort((a, b) => b.zIndex - a.zIndex);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isLocked) return;

      if (e.key === 'Escape') {
        if (altTabOpen) {
          setAltTabOpen(false);
        } else if (isTaskViewOpen) {
          setIsTaskViewOpen(false);
        } else if (contextMenu.isOpen) {
          closeContextMenu();
        } else if (isCalendarOpen) {
          setIsCalendarOpen(false);
        } else if (isControlCenterOpen) {
          setIsControlCenterOpen(false);
        } else if (isStartOpen) {
          setIsStartOpen(false);
        } else if (isKeyboardOpen) {
          setIsKeyboardOpen(false);
        }
        return;
      }

      if (e.altKey && e.key === 'Tab') {
        e.preventDefault();
        const list = orderedByZ();
        if (list.length === 0) return;
        if (!altTabOpen) {
          setAltTabOpen(true);
          setAltTabIndex(list.length > 1 ? 1 : 0);
        } else {
          setAltTabIndex((prev) => (prev + 1) % list.length);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (altTabOpen && e.key === 'Alt') {
        const list = orderedByZ();
        const chosen = list[altTabIndex];
        setAltTabOpen(false);
        if (chosen) {
          focusWindow(chosen.id);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [
    altTabIndex,
    altTabOpen,
    closeContextMenu,
    contextMenu.isOpen,
    focusWindow,
    isCalendarOpen,
    isControlCenterOpen,
    isKeyboardOpen,
    isLocked,
    isStartOpen,
    isTaskViewOpen,
    windows,
  ]);

  // Android hardware/gesture Back and Home button handling as a system Launcher
  useEffect(() => {
    const handleNativeBack = () => {
      if (isLocked) return;
      if (altTabOpen) {
        setAltTabOpen(false);
      } else if (isTaskViewOpen) {
        setIsTaskViewOpen(false);
      } else if (contextMenu.isOpen) {
        closeContextMenu();
      } else if (isCalendarOpen) {
        setIsCalendarOpen(false);
      } else if (isControlCenterOpen) {
        setIsControlCenterOpen(false);
      } else if (isStartOpen) {
        setIsStartOpen(false);
      } else if (isKeyboardOpen) {
        setIsKeyboardOpen(false);
      } else if (activeWindowId) {
        const activeWin = windows.find((w) => w.id === activeWindowId && !w.isMinimized);
        if (activeWin) {
          minimizeWindow(activeWin.id);
        }
      }
    };

    const handleNativeHome = () => {
      if (isLocked) return;
      setAltTabOpen(false);
      setIsTaskViewOpen(false);
      setIsCalendarOpen(false);
      setIsControlCenterOpen(false);
      setIsStartOpen(false);
      setIsKeyboardOpen(false);
      closeContextMenu();
    };

    window.addEventListener('launcherBackPressed', handleNativeBack);
    window.addEventListener('launcherHomePressed', handleNativeHome);
    return () => {
      window.removeEventListener('launcherBackPressed', handleNativeBack);
      window.removeEventListener('launcherHomePressed', handleNativeHome);
    };
  }, [
    activeWindowId,
    altTabOpen,
    closeContextMenu,
    contextMenu.isOpen,
    isCalendarOpen,
    isControlCenterOpen,
    isKeyboardOpen,
    isLocked,
    isStartOpen,
    isTaskViewOpen,
    minimizeWindow,
    windows,
  ]);

  const value: LauncherContextValue = {
    viewportWidth,
    viewportHeight,
    isPhoneMode,
    settings,
    updateSettings,
    activeWallpaper,
    keyboardSettings,
    updateKeyboardSettings,
    controlCenter,
    updateControlCenter,
    writeSettingsStatus,
    checkWriteSettingsPermission,
    requestWriteSettingsPermission,
    defaultLauncherStatus,
    checkDefaultLauncherStatus,
    requestDefaultLauncher,
    openAndroidSettings,
    calendarEvents,
    addCalendarEvent,
    deleteCalendarEvent,
    androidApps,
    appsSource,
    refreshAndroidApps,
    windows,
    closingWindowIds,
    activeWindowId,
    openSystemApp,
    openBrowserUrl,
    pendingBrowserRequest,
    launchAndroidApp,
    focusWindow,
    closeWindow,
    closeAllWindows,
    minimizeWindow,
    toggleMaximizeWindow,
    snapWindow,
    updateWindowBounds,
    snapPreview,
    setSnapPreview,
    altTabOpen,
    altTabIndex,
    cycleWindowSwitcher,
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
    isLocked,
    lockScreen,
    unlockScreen,
    contextMenu,
    openContextMenu,
    closeContextMenu,
    notes,
    setNotes,
    createQuickNote,
    lastFocusedInputRef,
    toast,
    showToast,
    dismissToast,
    batteryStatus,
    isOnline,
    clearAppCache,
    exportConfigJson,
    importConfigJson,
    resetAllSettings,
  };

  return <LauncherContext.Provider value={value}>{children}</LauncherContext.Provider>;
};

export function useLauncher(): LauncherContextValue {
  const ctx = useContext(LauncherContext);
  if (!ctx) {
    throw new Error('useLauncher must be used inside LauncherProvider');
  }
  return ctx;
}
