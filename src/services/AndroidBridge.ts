import { AndroidAppInfo } from '../types/launcher';

export interface LauncherNativePluginInterface {
  getInstalledApps: () => Promise<{ apps: AndroidAppInfo[] } | AndroidAppInfo[]>;
  launchApp: (options: { packageName: string; freeform?: boolean }) => Promise<{
    launched: boolean;
    packageName?: string;
    message?: string;
  }>;
  uninstallApp?: (options: { packageName: string }) => Promise<{
    requested: boolean;
    packageName?: string;
  }>;
  openExternalUrl?: (options: { url: string }) => Promise<{ opened?: boolean } | void>;
  checkWriteSettingsPermission?: () => Promise<{
    granted: boolean;
    packageName?: string;
  }>;
  requestWriteSettingsPermission?: () => Promise<{
    granted: boolean;
    openedSettings?: boolean;
  }>;
  getDefaultLauncherStatus?: () => Promise<{
    isDefault: boolean;
    currentHomePackage?: string;
    packageName?: string;
    canRequestRole?: boolean;
  }>;
  requestDefaultLauncher?: (options?: { forceSettings?: boolean }) => Promise<{
    isDefault: boolean;
    openedSettings?: boolean;
  }>;
  openAndroidSettings?: (options?: {
    section?: 'main' | 'home' | 'apps' | 'wifi' | 'bluetooth' | 'display' | 'sound' | 'battery';
  }) => Promise<{
    opened: boolean;
    section?: string;
    action?: string;
  }>;
  setFullscreenMode?: () => Promise<{
    applied: boolean;
  }>;
  getSystemState?: () => Promise<{
    canWriteSettings: boolean;
    brightness: number;
    volume: number;
    isDark: boolean;
  }>;
  setScreenBrightness?: (options: { brightness: number }) => Promise<{
    appliedSystem: boolean;
    appliedWindow?: boolean;
    needsPermission?: boolean;
    brightness: number;
  }>;
  setSystemVolume?: (options: { volume: number }) => Promise<{
    applied: boolean;
    volume: number;
  }>;
  setSystemNightLight?: (options: { enabled: boolean }) => Promise<{
    applied: boolean;
    appliedSystem?: boolean;
    enabled: boolean;
  }>;
  setSystemTheme?: (options: { theme: 'light' | 'dark' }) => Promise<{
    applied: boolean;
    theme: string;
  }>;
  addListener?: (
    eventName: string,
    listenerFunc: (data?: unknown) => void
  ) => Promise<{ remove: () => void }> | { remove: () => void };
}

interface CapacitorGlobal {
  Plugins?: {
    LauncherNative?: LauncherNativePluginInterface;
  };
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
}

declare global {
  interface Window {
    Capacitor?: CapacitorGlobal;
    triggerLockScreen?: () => void;
  }
}

export const OFFLINE_SESSION_APPS: AndroidAppInfo[] = [
  {
    id: 'app-youtube',
    name: 'YouTube',
    packageName: 'com.google.android.youtube',
    iconKey: 'youtube',
    category: 'Відео та медіа',
    accentColor: '#DC2626',
    webUrl: 'https://www.youtube.com',
  },
  {
    id: 'app-telegram',
    name: 'Telegram',
    packageName: 'org.telegram.messenger',
    iconKey: 'telegram',
    category: 'Месенджер',
    accentColor: '#0284C7',
    webUrl: 'https://web.telegram.org',
  },
  {
    id: 'app-gallery',
    name: 'Галерея',
    packageName: 'com.android.gallery3d',
    iconKey: 'gallery',
    category: 'Локальні фото (IndexedDB)',
    accentColor: '#0D9488',
  },
  {
    id: 'app-game',
    name: 'Horizon Target',
    packageName: 'com.studio.horizondrift',
    iconKey: 'game',
    category: 'Аркада',
    accentColor: '#7C3AED',
  },
];

export interface LaunchResult {
  executed: boolean;
  mode: 'native' | 'autonomous';
  app: AndroidAppInfo;
  reason?: string;
  fallbackUrl?: string;
}

export interface PackageChangePayload {
  eventType: 'added' | 'removed' | 'replaced' | 'changed';
  packageName: string;
  replacing?: boolean;
  apps?: AndroidAppInfo[];
}

class AndroidBridgeService {
  private getPlugin(): LauncherNativePluginInterface | undefined {
    if (typeof window === 'undefined') return undefined;
    return window.Capacitor?.Plugins?.LauncherNative;
  }

  public isNativeAvailable(): boolean {
    return typeof window !== 'undefined' && Boolean(this.getPlugin());
  }

  public getEnvironmentStatus(): {
    isNative: boolean;
    label: string;
    detail: string;
  } {
    if (this.isNativeAvailable()) {
      const platform = window.Capacitor?.getPlatform?.() ?? 'android';
      return {
        isNative: true,
        label: `Нативний міст підключено (${platform})`,
        detail:
          'Синхронізація пакетів та системне керування яскравістю/гучністю активні через LauncherNative.',
      };
    }
    return {
      isNative: false,
      label: 'Режим автономної сесії',
      detail:
        'Оболонка працює з локальними системними модулями та онлайн-сервісами без нативного Android-контейнера.',
    };
  }

  public async checkWriteSettingsPermission(): Promise<{
    supported: boolean;
    granted: boolean;
    packageName?: string;
  }> {
    const plugin = this.getPlugin();
    if (!plugin?.checkWriteSettingsPermission) {
      return { supported: false, granted: false };
    }
    try {
      const res = await plugin.checkWriteSettingsPermission();
      return {
        supported: true,
        granted: Boolean(res?.granted),
        packageName: res?.packageName,
      };
    } catch {
      return { supported: true, granted: false };
    }
  }

  public async requestWriteSettingsPermission(): Promise<{
    supported: boolean;
    granted: boolean;
    openedSettings: boolean;
    message: string;
  }> {
    const plugin = this.getPlugin();
    if (!plugin?.requestWriteSettingsPermission) {
      return {
        supported: false,
        granted: false,
        openedSettings: false,
        message: 'Системний дозвіл WRITE_SETTINGS керується всередині зібраного Android APK.',
      };
    }
    try {
      const res = await plugin.requestWriteSettingsPermission();
      const granted = Boolean(res?.granted);
      const openedSettings = Boolean(res?.openedSettings);
      return {
        supported: true,
        granted,
        openedSettings,
        message: granted
          ? 'Дозвіл WRITE_SETTINGS уже надано.'
          : openedSettings
          ? 'Відкрито системний екран дозволу «Зміна системних налаштувань».'
          : 'Не вдалося відкрити екран дозволів.',
      };
    } catch (err) {
      return {
        supported: true,
        granted: false,
        openedSettings: false,
        message: err instanceof Error ? err.message : 'Помилка запиту дозволу WRITE_SETTINGS.',
      };
    }
  }

  public async getDefaultLauncherStatus(): Promise<{
    supported: boolean;
    isDefault: boolean;
    currentHomePackage?: string;
  }> {
    const plugin = this.getPlugin();
    if (!plugin?.getDefaultLauncherStatus) {
      return { supported: false, isDefault: false };
    }
    try {
      const res = await plugin.getDefaultLauncherStatus();
      return {
        supported: true,
        isDefault: Boolean(res?.isDefault),
        currentHomePackage: res?.currentHomePackage,
      };
    } catch {
      return { supported: true, isDefault: false };
    }
  }

  public async requestDefaultLauncher(forceSettings = false): Promise<{
    supported: boolean;
    isDefault: boolean;
    openedSettings: boolean;
    message: string;
  }> {
    const plugin = this.getPlugin();
    if (!plugin?.requestDefaultLauncher) {
      return {
        supported: false,
        isDefault: false,
        openedSettings: false,
        message: 'Вибір системного лаунчера доступний у встановленому Android APK.',
      };
    }
    try {
      const res = await plugin.requestDefaultLauncher({ forceSettings });
      const isDefault = Boolean(res?.isDefault);
      const openedSettings = Boolean(res?.openedSettings);
      return {
        supported: true,
        isDefault,
        openedSettings,
        message: openedSettings
          ? 'Відкрито системний вибір лаунчера Android (Головний екран).'
          : isDefault
          ? 'Win10X Launcher встановлено системним лаунчером за замовчуванням.'
          : 'Запит на встановлення системного лаунчера скасовано.',
      };
    } catch (err) {
      return {
        supported: true,
        isDefault: false,
        openedSettings: false,
        message: err instanceof Error ? err.message : 'Помилка вибору системного лаунчера.',
      };
    }
  }

  public async openAndroidSettings(
    section: 'main' | 'home' | 'apps' | 'wifi' | 'bluetooth' | 'display' | 'sound' | 'battery' = 'main'
  ): Promise<{
    supported: boolean;
    opened: boolean;
    message: string;
  }> {
    const plugin = this.getPlugin();
    if (!plugin?.openAndroidSettings) {
      return {
        supported: false,
        opened: false,
        message: 'Налаштування Android відкриваються нативно всередині зібраного APK.',
      };
    }
    try {
      const res = await plugin.openAndroidSettings({ section });
      return {
        supported: true,
        opened: Boolean(res?.opened),
        message: 'Відкрито системні налаштування Android.',
      };
    } catch (err) {
      return {
        supported: true,
        opened: false,
        message:
          err instanceof Error
            ? err.message
            : 'Не вдалося відкрити системні налаштування Android.',
      };
    }
  }

  public async setFullscreenMode(): Promise<boolean> {
    const plugin = this.getPlugin();
    if (!plugin?.setFullscreenMode) return false;
    try {
      const res = await plugin.setFullscreenMode();
      return Boolean(res?.applied);
    } catch {
      return false;
    }
  }

  public async getSystemState(): Promise<{
    supported: boolean;
    canWriteSettings: boolean;
    brightness?: number;
    volume?: number;
    isDark?: boolean;
  }> {
    const plugin = this.getPlugin();
    if (!plugin?.getSystemState) {
      return { supported: false, canWriteSettings: false };
    }
    try {
      const res = await plugin.getSystemState();
      return {
        supported: true,
        canWriteSettings: Boolean(res?.canWriteSettings),
        brightness: typeof res?.brightness === 'number' ? res.brightness : undefined,
        volume: typeof res?.volume === 'number' ? res.volume : undefined,
        isDark: typeof res?.isDark === 'boolean' ? res.isDark : undefined,
      };
    } catch {
      return { supported: false, canWriteSettings: false };
    }
  }

  public async setScreenBrightness(brightness: number): Promise<{
    nativeExecuted: boolean;
    appliedSystem: boolean;
    needsPermission: boolean;
  }> {
    const plugin = this.getPlugin();
    if (!plugin?.setScreenBrightness) {
      return { nativeExecuted: false, appliedSystem: false, needsPermission: false };
    }
    try {
      const res = await plugin.setScreenBrightness({ brightness });
      return {
        nativeExecuted: true,
        appliedSystem: Boolean(res?.appliedSystem),
        needsPermission: Boolean(res?.needsPermission),
      };
    } catch {
      return { nativeExecuted: false, appliedSystem: false, needsPermission: false };
    }
  }

  public async setSystemVolume(volume: number): Promise<{
    nativeExecuted: boolean;
    applied: boolean;
  }> {
    const plugin = this.getPlugin();
    if (!plugin?.setSystemVolume) {
      return { nativeExecuted: false, applied: false };
    }
    try {
      const res = await plugin.setSystemVolume({ volume });
      return {
        nativeExecuted: true,
        applied: Boolean(res?.applied),
      };
    } catch {
      return { nativeExecuted: false, applied: false };
    }
  }

  public async setSystemNightLight(enabled: boolean): Promise<{
    nativeExecuted: boolean;
    appliedSystem: boolean;
  }> {
    const plugin = this.getPlugin();
    if (!plugin?.setSystemNightLight) {
      return { nativeExecuted: false, appliedSystem: false };
    }
    try {
      const res = await plugin.setSystemNightLight({ enabled });
      return {
        nativeExecuted: true,
        appliedSystem: Boolean(res?.appliedSystem),
      };
    } catch {
      return { nativeExecuted: false, appliedSystem: false };
    }
  }

  public async setSystemTheme(theme: 'light' | 'dark'): Promise<boolean> {
    const plugin = this.getPlugin();
    if (!plugin?.setSystemTheme) return false;
    try {
      const res = await plugin.setSystemTheme({ theme });
      return Boolean(res?.applied);
    } catch {
      return false;
    }
  }

  public async getInstalledApps(): Promise<{
    apps: AndroidAppInfo[];
    source: 'native' | 'autonomous';
  }> {
    const plugin = this.getPlugin();
    if (plugin) {
      try {
        const result = await plugin.getInstalledApps();
        const rawList = Array.isArray(result) ? result : result?.apps;
        if (Array.isArray(rawList) && rawList.length > 0) {
          const normalized: AndroidAppInfo[] = rawList.map((item) => ({
            ...item,
            iconKey: item.iconKey || 'android-settings',
            accentColor: item.accentColor || '#475569',
            category: item.category || 'Android',
          }));
          return { apps: normalized, source: 'native' };
        }
      } catch (err) {
        console.warn('[AndroidBridge] Помилка синхронізації пакетів:', err);
      }
    }
    return { apps: OFFLINE_SESSION_APPS, source: 'autonomous' };
  }

  public async launchApp(
    app: AndroidAppInfo,
    options: { freeform?: boolean } = { freeform: true }
  ): Promise<LaunchResult> {
    const plugin = this.getPlugin();
    if (!plugin) {
      return {
        executed: false,
        mode: 'autonomous',
        app,
        reason: `Пакет ${app.packageName} відкрито в режимі автономної сесії.`,
        fallbackUrl: app.webUrl,
      };
    }

    try {
      const res = await plugin.launchApp({
        packageName: app.packageName,
        freeform: options.freeform ?? true,
      });
      return {
        executed: Boolean(res?.launched),
        mode: 'native',
        app,
        reason: res?.message,
      };
    } catch (err) {
      return {
        executed: false,
        mode: 'autonomous',
        app,
        reason:
          err instanceof Error
            ? `Помилка запуску пакета: ${err.message}`
            : 'Не вдалося запустити системний пакет.',
        fallbackUrl: app.webUrl,
      };
    }
  }

  public async uninstallApp(packageName: string): Promise<{
    executed: boolean;
    reason: string;
  }> {
    const plugin = this.getPlugin();
    if (!plugin?.uninstallApp) {
      return {
        executed: false,
        reason:
          'Видалення системних APK-пакетів доступне лише за активного нативного мосту.',
      };
    }
    try {
      const res = await plugin.uninstallApp({ packageName });
      return {
        executed: Boolean(res?.requested),
        reason: `Системний запит видалення для ${packageName} передано в ОС.`,
      };
    } catch (err) {
      return {
        executed: false,
        reason: err instanceof Error ? err.message : 'Помилка запиту видалення пакета.',
      };
    }
  }

  public async openExternalUrl(url: string): Promise<{
    executed: boolean;
    mode: 'native' | 'autonomous';
    url: string;
    reason?: string;
  }> {
    const plugin = this.getPlugin();
    if (plugin?.openExternalUrl) {
      try {
        await plugin.openExternalUrl({ url });
        return { executed: true, mode: 'native', url };
      } catch (err) {
        return {
          executed: false,
          mode: 'native',
          url,
          reason: err instanceof Error ? err.message : 'Помилка відкриття зовнішнього перегляду',
        };
      }
    }
    return {
      executed: false,
      mode: 'autonomous',
      url,
      reason: 'Відкрийте ресурс у новій вкладці системного оглядача.',
    };
  }

  public subscribePackageChanges(
    onChange: (payload: PackageChangePayload) => void
  ): () => void {
    const handleCustomEvent = (e: Event) => {
      const custom = e as CustomEvent<PackageChangePayload>;
      if (custom.detail) {
        onChange(custom.detail);
      }
    };
    window.addEventListener('launcherPackagesChanged', handleCustomEvent);

    const plugin = this.getPlugin();
    let listenerHandle: Promise<{ remove: () => void }> | { remove: () => void } | undefined;

    if (plugin?.addListener) {
      try {
        listenerHandle = plugin.addListener('packagesChanged', (data) => {
          const payload = (data || {
            eventType: 'changed',
            packageName: '',
          }) as PackageChangePayload;
          onChange(payload);
        });
      } catch (err) {
        console.warn('[AndroidBridge] Не вдалося підписатися на packagesChanged:', err);
      }
    }

    return () => {
      window.removeEventListener('launcherPackagesChanged', handleCustomEvent);
      if (listenerHandle) {
        if (listenerHandle instanceof Promise) {
          listenerHandle.then((h) => h?.remove?.()).catch(() => {});
        } else {
          listenerHandle.remove?.();
        }
      }
    };
  }

  public subscribeScreenOff(onLock: () => void): () => void {
    window.triggerLockScreen = onLock;

    const handleNativeEvent = () => {
      onLock();
    };
    window.addEventListener('androidScreenOff', handleNativeEvent);

    const plugin = this.getPlugin();
    let handlePromiseOrObj: Promise<{ remove: () => void }> | { remove: () => void } | undefined;

    if (plugin?.addListener) {
      try {
        handlePromiseOrObj = plugin.addListener('screenOff', () => {
          onLock();
        });
      } catch (err) {
        console.warn('[AndroidBridge] Не вдалося підписатися на screenOff:', err);
      }
    }

    return () => {
      window.removeEventListener('androidScreenOff', handleNativeEvent);
      if (handlePromiseOrObj) {
        if (handlePromiseOrObj instanceof Promise) {
          handlePromiseOrObj.then((h) => h?.remove?.()).catch(() => {});
        } else {
          handlePromiseOrObj.remove?.();
        }
      }
    };
  }
}

export const AndroidBridge = new AndroidBridgeService();
