import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, ImagePlus, Play, RefreshCw, Trash2 } from 'lucide-react';
import { WALLPAPER_PRESETS } from '../../data/presets';
import {
  deleteFileFromDb,
  getAllFilesFromDb,
  saveFileToDb,
  StoredMediaFile,
} from '../../services/storageDb';
import { useLauncher } from '../../context/LauncherContext';
import { AndroidAppInfo } from '../../types/launcher';

interface AndroidAppWindowProps {
  app: AndroidAppInfo;
}

export const AndroidAppWindow: React.FC<AndroidAppWindowProps> = ({ app }) => {
  const { updateSettings, showToast, openBrowserUrl } = useLauncher();

  // Стан реальної галереї (IndexedDB + пресети)
  const [savedFiles, setSavedFiles] = useState<StoredMediaFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Стан аркадної міні-гри Horizon Target
  const [gameScore, setGameScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('win10x_horizon_best') || '0');
    } catch {
      return 0;
    }
  });
  const [targetPos, setTargetPos] = useState({ x: 45, y: 45 });

  useEffect(() => {
    if (app.iconKey === 'gallery') {
      getAllFilesFromDb().then(setSavedFiles);
    }
  }, [app.iconKey]);

  const handleImportImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const entry: StoredMediaFile = {
        id: `img-${Date.now()}`,
        name: file.name,
        mimeType: file.type || 'image/png',
        dataUrl: reader.result,
        createdAt: Date.now(),
      };
      await saveFileToDb(entry);
      setSavedFiles((prev) => [entry, ...prev]);
      showToast('Галерея', `Збережено «${file.name}» в IndexedDB`);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDeleteImage = async (id: string) => {
    await deleteFileFromDb(id);
    setSavedFiles((prev) => prev.filter((item) => item.id !== id));
  };

  if (app.iconKey === 'gallery') {
    return (
      <div className="flex flex-col h-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <span className="text-xs font-semibold">Галерея (IndexedDB)</span>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImportImage}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium transition-colors"
            >
              <ImagePlus size={14} />
              <span>Додати фото</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {savedFiles.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Ваші завантажені зображення ({savedFiles.length})
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {savedFiles.map((file) => (
                  <div
                    key={file.id}
                    className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <img
                      src={file.dataUrl}
                      alt={file.name}
                      referrerPolicy="no-referrer"
                      className="w-full aspect-video object-cover"
                    />
                    <div className="flex items-center justify-between px-2.5 py-1.5 gap-2">
                      <span className="text-xs font-medium truncate">{file.name}</span>
                      <button
                        type="button"
                        aria-label="Видалити зображення"
                        onClick={() => handleDeleteImage(file.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 shrink-0"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Вбудовані шпалери (натисніть для застосування)
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {WALLPAPER_PRESETS.filter((w) => w.type === 'image' && w.imageUrl).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    updateSettings({ wallpaperId: item.id });
                    showToast('Галерея', `Встановлено шпалери «${item.name}»`);
                  }}
                  className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 hover:border-blue-500 transition-colors text-left"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-video object-cover"
                  />
                  <div className="px-2.5 py-1.5 text-xs font-medium truncate">{item.name}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (app.iconKey === 'game') {
    return (
      <div className="flex flex-col h-full p-4 space-y-3 bg-slate-950 text-white">
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold text-slate-300">Horizon Target</div>
          <div className="flex items-center gap-3 text-xs font-mono-tabular">
            <span className="text-slate-400">Рекорд: {bestScore}</span>
            <span className="text-sm font-bold text-indigo-400">Рахунок: {gameScore}</span>
          </div>
        </div>
        <div className="relative flex-1 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
          <button
            type="button"
            aria-label="Ціль"
            onClick={() => {
              const next = gameScore + 10;
              setGameScore(next);
              if (next > bestScore) {
                setBestScore(next);
                try {
                  localStorage.setItem('win10x_horizon_best', String(next));
                } catch {
                  // ignore
                }
              }
              setTargetPos({
                x: 12 + Math.floor(Math.random() * 76),
                y: 12 + Math.floor(Math.random() * 76),
              });
            }}
            style={{ left: `${targetPos.x}%`, top: `${targetPos.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-2xl bg-indigo-500 hover:bg-indigo-400 active:scale-90 text-white flex items-center justify-center shadow-lg transition-all duration-100"
          >
            <Play size={18} fill="currentColor" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setGameScore(0)}
          className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium"
        >
          <RefreshCw size={13} />
          <span>Нова серія</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full p-6 text-center space-y-4 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
      <div className="space-y-1.5 max-w-sm">
        <h3 className="text-base font-semibold">{app.name}</h3>
        <p className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
          {app.packageName}
        </p>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-1">
          Системний пакет працює в режимі автономної сесії. За активного нативного мосту
          запуск передається безпосередньо в оболонку ОС.
        </p>
      </div>
      {app.webUrl && (
        <button
          type="button"
          onClick={() => openBrowserUrl(app.webUrl!, app.name)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors"
        >
          <ExternalLink size={14} />
          <span>Відкрити в оглядачі</span>
        </button>
      )}
    </div>
  );
};
