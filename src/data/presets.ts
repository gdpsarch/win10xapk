import { AccentColorId, AppIconKey, WallpaperPreset, WindowAppType } from '../types/launcher';

export interface AccentPreset {
  id: AccentColorId;
  name: string;
  primary: string;
  hover: string;
  softLight: string;
  softDark: string;
  ring: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    id: 'blue',
    name: 'Кобальт',
    primary: '#2563eb',
    hover: '#1d4ed8',
    softLight: 'rgba(37, 99, 235, 0.14)',
    softDark: 'rgba(59, 130, 246, 0.24)',
    ring: 'rgba(59, 130, 246, 0.42)',
  },
  {
    id: 'sky',
    name: 'Блакитний',
    primary: '#0284c7',
    hover: '#0369a1',
    softLight: 'rgba(2, 132, 199, 0.14)',
    softDark: 'rgba(14, 165, 233, 0.24)',
    ring: 'rgba(14, 165, 233, 0.42)',
  },
  {
    id: 'violet',
    name: 'Фіолетовий',
    primary: '#7c3aed',
    hover: '#6d28d9',
    softLight: 'rgba(124, 58, 237, 0.14)',
    softDark: 'rgba(139, 92, 246, 0.25)',
    ring: 'rgba(139, 92, 246, 0.42)',
  },
  {
    id: 'emerald',
    name: 'Смарагдовий',
    primary: '#059669',
    hover: '#047857',
    softLight: 'rgba(5, 150, 105, 0.14)',
    softDark: 'rgba(16, 185, 129, 0.24)',
    ring: 'rgba(16, 185, 129, 0.42)',
  },
  {
    id: 'amber',
    name: 'Помаранчевий',
    primary: '#d97706',
    hover: '#b45309',
    softLight: 'rgba(217, 119, 6, 0.14)',
    softDark: 'rgba(245, 158, 11, 0.24)',
    ring: 'rgba(245, 158, 11, 0.42)',
  },
  {
    id: 'rose',
    name: 'Рубіновий',
    primary: '#e11d48',
    hover: '#be123c',
    softLight: 'rgba(225, 29, 72, 0.14)',
    softDark: 'rgba(244, 63, 94, 0.24)',
    ring: 'rgba(244, 63, 94, 0.42)',
  },
];

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'fluent-bloom',
    name: 'Fluent Bloom',
    subtitle: 'Світла хвиля 10X',
    type: 'image',
    imageUrl: '/src/assets/images/wallpaper_fluent_bloom_1797452279707.jpg',
    isDark: false,
  },
  {
    id: 'dusk-horizon',
    name: 'Вечірній шовк',
    subtitle: 'Теплий захід',
    type: 'image',
    imageUrl: '/src/assets/images/wallpaper_dusk_horizon_1797452280620.jpg',
    isDark: true,
  },
  {
    id: 'obsidian-flow',
    name: 'Обсидіановий потік',
    subtitle: 'Темний графіт',
    type: 'image',
    imageUrl: '/src/assets/images/wallpaper_obsidian_flow_1797452281190.jpg',
    isDark: true,
  },
  {
    id: 'nordic-mist',
    name: 'Північний туман',
    subtitle: 'Стриманий градієнт',
    type: 'gradient',
    gradientCss:
      'radial-gradient(120% 90% at 15% 10%, #dbeafe 0%, #e2e8f0 42%, #cbd5e1 100%)',
    isDark: false,
  },
  {
    id: 'midnight-cobalt',
    name: 'Нічний кобальт',
    subtitle: 'Глибокий синій',
    type: 'gradient',
    gradientCss:
      'radial-gradient(110% 100% at 80% 15%, #1e3a8a 0%, #0f172a 55%, #020617 100%)',
    isDark: true,
  },
];

export interface SystemAppDefinition {
  appType: Exclude<WindowAppType, 'android-app'>;
  title: string;
  iconKey: AppIconKey;
  subtitle: string;
  defaultSize: { width: number; height: number };
}

export const SYSTEM_APPS: SystemAppDefinition[] = [
  {
    appType: 'browser',
    title: 'Браузер',
    iconKey: 'browser',
    subtitle: 'Веб-переглядач із вкладками',
    defaultSize: { width: 880, height: 580 },
  },
  {
    appType: 'notes',
    title: 'Нотатки',
    iconKey: 'notes',
    subtitle: 'Збереження в IndexedDB',
    defaultSize: { width: 640, height: 480 },
  },
  {
    appType: 'terminal',
    title: 'Термінал',
    iconKey: 'terminal',
    subtitle: 'Керування станом лаунчера',
    defaultSize: { width: 680, height: 440 },
  },
  {
    appType: 'settings',
    title: 'Налаштування',
    iconKey: 'settings',
    subtitle: 'Система, тема, клавіатура',
    defaultSize: { width: 820, height: 580 },
  },
];

export interface QuickBookmark {
  title: string;
  url: string;
  hint?: string;
}

export const BROWSER_BOOKMARKS: QuickBookmark[] = [
  {
    title: 'Вікіпедія',
    url: 'https://uk.wikipedia.org/wiki/%D0%93%D0%BE%D0%BB%D0%BE%D0%B2%D0%BD%D0%B0_%D1%81%D1%82%D0%BE%D1%80%D1%96%D0%BD%D0%BA%D0%B0',
    hint: 'Відкривається в iframe',
  },
  {
    title: 'OpenStreetMap',
    url: 'https://www.openstreetmap.org/export/embed.html?bbox=30.45,50.40,30.60,50.50&layer=mapnik',
    hint: 'Карта Києва',
  },
  {
    title: 'Example.com',
    url: 'https://example.com',
    hint: 'Базова сторінка',
  },
  {
    title: 'GitHub',
    url: 'https://github.com',
    hint: 'Обмеження X-Frame-Options',
  },
  {
    title: 'YouTube',
    url: 'https://www.youtube.com',
    hint: 'Обмеження X-Frame-Options',
  },
];

export const KNOWN_IFRAME_BLOCKED_HOSTS = [
  'google.com',
  'www.google.com',
  'github.com',
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'facebook.com',
  'instagram.com',
  'x.com',
  'twitter.com',
  't.me',
  'web.telegram.org',
];
