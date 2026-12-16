import React, { useState } from 'react';
import {
  Cog,
  Compass,
  FileText,
  Gamepad2,
  Globe,
  Image,
  MessageCircle,
  Play,
  Settings,
  Terminal,
} from 'lucide-react';
import { AppIconKey } from '../types/launcher';

interface AppIconProps {
  iconKey: AppIconKey;
  iconBase64?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'w-7 h-7 rounded-lg', icon: 16 },
  md: { box: 'w-10 h-10 rounded-xl', icon: 20 },
  lg: { box: 'w-12 h-12 rounded-2xl', icon: 24 },
};

const ICON_STYLES: Record<AppIconKey, { bg: string; fg: string }> = {
  browser: { bg: 'bg-sky-600', fg: 'text-white' },
  settings: { bg: 'bg-slate-700', fg: 'text-white' },
  notes: { bg: 'bg-amber-500', fg: 'text-white' },
  terminal: { bg: 'bg-slate-900', fg: 'text-emerald-400' },
  youtube: { bg: 'bg-red-600', fg: 'text-white' },
  telegram: { bg: 'bg-sky-500', fg: 'text-white' },
  chrome: { bg: 'bg-blue-600', fg: 'text-white' },
  'android-settings': { bg: 'bg-slate-600', fg: 'text-white' },
  gallery: { bg: 'bg-teal-600', fg: 'text-white' },
  game: { bg: 'bg-indigo-600', fg: 'text-white' },
};

export const AppIcon: React.FC<AppIconProps> = ({
  iconKey,
  iconBase64,
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const dims = SIZE_MAP[size];
  const palette = ICON_STYLES[iconKey] ?? ICON_STYLES.settings;

  if (iconBase64 && !imgError) {
    return (
      <img
        src={iconBase64}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`shrink-0 object-cover shadow-sm ${dims.box} ${className}`}
      />
    );
  }

  const renderGlyph = () => {
    switch (iconKey) {
      case 'browser':
        return <Globe size={dims.icon} strokeWidth={1.9} />;
      case 'settings':
        return <Settings size={dims.icon} strokeWidth={1.9} />;
      case 'notes':
        return <FileText size={dims.icon} strokeWidth={1.9} />;
      case 'terminal':
        return <Terminal size={dims.icon} strokeWidth={1.9} />;
      case 'youtube':
        return <Play size={dims.icon} fill="currentColor" strokeWidth={1.5} />;
      case 'telegram':
        return <MessageCircle size={dims.icon} strokeWidth={1.9} />;
      case 'chrome':
        return <Compass size={dims.icon} strokeWidth={1.9} />;
      case 'android-settings':
        return <Cog size={dims.icon} strokeWidth={1.9} />;
      case 'gallery':
        return <Image size={dims.icon} strokeWidth={1.9} />;
      case 'game':
        return <Gamepad2 size={dims.icon} strokeWidth={1.9} />;
      default:
        return <Settings size={dims.icon} strokeWidth={1.9} />;
    }
  };

  return (
    <div
      className={`flex items-center justify-center shrink-0 shadow-sm ${dims.box} ${palette.bg} ${palette.fg} ${className}`}
    >
      {renderGlyph()}
    </div>
  );
};

export const Win10XStartGlyph: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect x="3" y="3" width="8.2" height="8.2" rx="1.6" fill="#0078D4" />
    <rect x="12.8" y="3" width="8.2" height="8.2" rx="1.6" fill="#2B88D8" />
    <rect x="3" y="12.8" width="8.2" height="8.2" rx="1.6" fill="#2B88D8" />
    <rect x="12.8" y="12.8" width="8.2" height="8.2" rx="1.6" fill="#50A0E4" />
  </svg>
);
