export type AppIconKey =
  | 'browser'
  | 'settings'
  | 'notes'
  | 'terminal'
  | 'youtube'
  | 'telegram'
  | 'chrome'
  | 'android-settings'
  | 'gallery'
  | 'game';

export type WindowAppType = 'browser' | 'settings' | 'notes' | 'terminal' | 'android-app';

export interface AndroidAppInfo {
  id: string;
  name: string;
  packageName: string;
  iconKey: AppIconKey;
  iconBase64?: string;
  category: string;
  accentColor: string;
  version?: string;
  webUrl?: string;
  builtinFallback?: Exclude<WindowAppType, 'android-app'>;
}

export interface WallpaperPreset {
  id: string;
  name: string;
  subtitle: string;
  type: 'image' | 'gradient';
  imageUrl?: string;
  gradientCss?: string;
  isDark: boolean;
}

export type SnapZone = 'none' | 'left' | 'right' | 'full';

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AppWindowState {
  id: string;
  appType: WindowAppType;
  title: string;
  iconKey: AppIconKey;
  iconBase64?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  snapZone?: SnapZone;
  restoreBounds?: WindowBounds;
  androidApp?: AndroidAppInfo;
}

export type DeviceMode = 'auto' | 'tablet' | 'phone';
export type KeyboardMode = 'docked' | 'floating';
export type KeyboardLayoutLang = 'uk' | 'en' | 'pl' | 'de';
export type UiTheme = 'light' | 'dark';
export type AccentColorId = 'blue' | 'sky' | 'violet' | 'emerald' | 'amber' | 'rose';
export type IconSize = 'sm' | 'md' | 'lg';
export type IconLabelSize = 'sm' | 'md' | 'lg';
export type GridSpacing = 'compact' | 'normal' | 'spacious';
export type TaskbarPosition = 'center' | 'full';
export type TaskbarHeight = 'compact' | 'normal' | 'tall';
export type WindowAnimationSpeed = 'smooth' | 'fast' | 'none';
export type WindowCornerRadius = 'sharp' | 'medium' | 'rounded';
export type DefaultWindowScale = 'compact' | 'standard' | 'large';
export type LockClockFormat = '24h' | '12h';
export type UnlockMethod = 'swipe' | 'click' | 'pin';
export type KeyboardKeyHeight = 'compact' | 'normal' | 'tall';

export interface KeyboardSettings {
  mode: KeyboardMode;
  showNumberRow: boolean;
  showArrowRow: boolean;
  autoCapitalize: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  keyHeight: KeyboardKeyHeight;
  language: KeyboardLayoutLang;
  enabledLanguages: KeyboardLayoutLang[];
  scale: number;
  opacity: number;
  floatingX: number;
  floatingY: number;
}

export interface ControlCenterState {
  brightness: number;
  volume: number;
  wifiEnabled: boolean;
  bluetoothEnabled: boolean;
  doNotDisturb: boolean;
  nightLight: boolean;
  autoSyncPackages: boolean;
}

export interface LauncherSettings {
  // Персоналізація та зовнішній вигляд
  wallpaperId: string;
  customWallpaperUrl?: string;
  wallpaperBlur: number;
  wallpaperDim: number;
  uiTheme: UiTheme;
  accentColor: AccentColorId;
  acrylicOpacity: number;
  acrylicBlur: number;
  showSurfaceBorders: boolean;
  showSurfaceShadows: boolean;

  // Робочий стіл і панель задач
  desktopIconSize: IconSize;
  desktopLabelSize: IconLabelSize;
  desktopGridSpacing: GridSpacing;
  showDesktopLabels: boolean;
  taskbarPosition: TaskbarPosition;
  taskbarHeight: TaskbarHeight;
  autoHideTaskbar: boolean;
  showTaskbarSeconds: boolean;
  showTaskbarBattery: boolean;
  showTaskbarKeyboardBtn: boolean;
  showWidgets: boolean;
  showClockWidget: boolean;
  showNotesWidget: boolean;

  // Вікна та керування
  deviceMode: DeviceMode;
  uiScale: number;
  windowAnimationSpeed: WindowAnimationSpeed;
  windowCornerRadius: WindowCornerRadius;
  enableSnapLayouts: boolean;
  defaultWindowSize: DefaultWindowScale;

  // Екран блокування
  lockClockFormat: LockClockFormat;
  showLockWidgets: boolean;
  showLockBattery: boolean;
  unlockMethod: UnlockMethod;
  lockPin: string;
}

export interface CalendarEvent {
  id: string;
  dateKey: string; // YYYY-MM-DD
  time?: string;
  title: string;
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  history: string[];
  historyIndex: number;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export interface ContextMenuState {
  isOpen: boolean;
  x: number;
  y: number;
}
