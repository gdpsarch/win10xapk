import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ExternalLink,
  Plus,
  RotateCw,
  Search,
  X,
} from 'lucide-react';
import { BROWSER_BOOKMARKS, KNOWN_IFRAME_BLOCKED_HOSTS } from '../../data/presets';
import { AndroidBridge } from '../../services/AndroidBridge';
import { useLauncher } from '../../context/LauncherContext';
import { BrowserTab } from '../../types/launcher';

function createInitialTab(url = BROWSER_BOOKMARKS[0].url, title = 'Вікіпедія'): BrowserTab {
  return {
    id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    url,
    history: [url],
    historyIndex: 0,
  };
}

function normalizeInputToUrl(raw: string): { url: string; title: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { url: 'https://example.com', title: 'Example.com' };
  }

  const hasProtocol = /^https?:\/\//i.test(trimmed);
  const looksLikeDomain = /^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed);

  if (hasProtocol) {
    try {
      const parsed = new URL(trimmed);
      return { url: parsed.toString(), title: parsed.hostname };
    } catch {
      return { url: trimmed, title: trimmed };
    }
  }

  if (looksLikeDomain) {
    const withHttps = `https://${trimmed}`;
    try {
      const parsed = new URL(withHttps);
      return { url: parsed.toString(), title: parsed.hostname };
    } catch {
      return { url: withHttps, title: trimmed };
    }
  }

  const searchUrl = `https://uk.wikipedia.org/w/index.php?search=${encodeURIComponent(trimmed)}`;
  return { url: searchUrl, title: `Пошук: ${trimmed}` };
}

function isHostLikelyBlocked(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return KNOWN_IFRAME_BLOCKED_HOSTS.some(
      (blocked) => host === blocked || host.endsWith(`.${blocked}`)
    );
  } catch {
    return false;
  }
}

export const BrowserApp: React.FC = () => {
  const { showToast, pendingBrowserRequest } = useLauncher();
  const [tabs, setTabs] = useState<BrowserTab[]>(() => [createInitialTab()]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0].id);
  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];

  const [addressInput, setAddressInput] = useState<string>(activeTab.url);
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [iframeBlocked, setIframeBlocked] = useState<boolean>(() =>
    isHostLikelyBlocked(activeTab.url)
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const lastHandledNonceRef = useRef<number>(0);

  // Відкриття зовнішньої веб-адреси в новій вкладці за запитом з лаунчера
  useEffect(() => {
    if (!pendingBrowserRequest || pendingBrowserRequest.nonce === lastHandledNonceRef.current) {
      return;
    }
    lastHandledNonceRef.current = pendingBrowserRequest.nonce;
    const { url, title } = normalizeInputToUrl(pendingBrowserRequest.url);
    const newTab = createInitialTab(url, pendingBrowserRequest.title || title);
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
  }, [pendingBrowserRequest]);

  useEffect(() => {
    const handleClearCache = () => {
      const fresh = createInitialTab();
      setTabs([fresh]);
      setActiveTabId(fresh.id);
      setAddressInput(fresh.url);
      setReloadNonce((n) => n + 1);
    };
    window.addEventListener('win10xClearBrowserCache', handleClearCache);
    return () => window.removeEventListener('win10xClearBrowserCache', handleClearCache);
  }, []);

  useEffect(() => {
    setAddressInput(activeTab.url);
    const blocked = isHostLikelyBlocked(activeTab.url);
    setIframeBlocked(blocked);
    setIsLoading(!blocked);
  }, [activeTab.id, activeTab.url]);

  const navigateTo = (rawUrlOrQuery: string, customTitle?: string) => {
    const { url, title } = normalizeInputToUrl(rawUrlOrQuery);
    const finalTitle = customTitle || title;
    const blocked = isHostLikelyBlocked(url);

    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== activeTab.id) return tab;
        const nextHistory = tab.history.slice(0, tab.historyIndex + 1);
        nextHistory.push(url);
        return {
          ...tab,
          url,
          title: finalTitle,
          history: nextHistory,
          historyIndex: nextHistory.length - 1,
        };
      })
    );
    setAddressInput(url);
    setIframeBlocked(blocked);
    setIsLoading(!blocked);
    setReloadNonce((n) => n + 1);
  };

  const handleBack = () => {
    if (activeTab.historyIndex <= 0) return;
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== activeTab.id) return tab;
        const nextIdx = tab.historyIndex - 1;
        return {
          ...tab,
          url: tab.history[nextIdx],
          historyIndex: nextIdx,
        };
      })
    );
  };

  const handleForward = () => {
    if (activeTab.historyIndex >= activeTab.history.length - 1) return;
    setTabs((prev) =>
      prev.map((tab) => {
        if (tab.id !== activeTab.id) return tab;
        const nextIdx = tab.historyIndex + 1;
        return {
          ...tab,
          url: tab.history[nextIdx],
          historyIndex: nextIdx,
        };
      })
    );
  };

  const handleReload = () => {
    setIframeBlocked(isHostLikelyBlocked(activeTab.url));
    setIsLoading(true);
    setReloadNonce((n) => n + 1);
  };

  const handleAddTab = () => {
    const newTab = createInitialTab('https://example.com', 'Нова вкладка');
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
  };

  const handleCloseTab = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (tabs.length === 1) {
      const replacement = createInitialTab('https://example.com', 'Нова вкладка');
      setTabs([replacement]);
      setActiveTabId(replacement.id);
      return;
    }
    const idx = tabs.findIndex((t) => t.id === tabId);
    const nextTabs = tabs.filter((t) => t.id !== tabId);
    setTabs(nextTabs);
    if (activeTabId === tabId) {
      const nextActive = nextTabs[Math.max(0, idx - 1)];
      setActiveTabId(nextActive.id);
    }
  };

  const handleOpenWithBridge = async () => {
    const res = await AndroidBridge.openExternalUrl(activeTab.url);
    if (res.executed) {
      showToast('AndroidBridge', `Відкрито в системному оглядачі: ${activeTab.url}`);
    } else {
      showToast('Зовнішнє відкриття', res.reason ?? 'Скористайтеся кнопкою зовнішнього посилання.');
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100">
      {/* Вкладки */}
      <div className="flex items-center gap-1 px-2 pt-1.5 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 overflow-x-auto shrink-0">
        {tabs.map((tab) => {
          const isTabActive = tab.id === activeTab.id;
          return (
            <div
              key={tab.id}
              role="tab"
              aria-selected={isTabActive}
              onClick={() => setActiveTabId(tab.id)}
              className={`group flex items-center gap-2 h-9 px-3 rounded-t-lg text-xs font-medium cursor-pointer max-w-[180px] min-w-[110px] shrink-0 transition-colors ${
                isTabActive
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-t border-x border-slate-200 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <span className="truncate flex-1">{tab.title}</span>
              <button
                type="button"
                aria-label={`Закрити вкладку ${tab.title}`}
                onClick={(e) => handleCloseTab(tab.id, e)}
                className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/80 dark:hover:bg-slate-700 shrink-0"
              >
                <X size={12} />
              </button>
            </div>
          );
        })}

        <button
          type="button"
          title="Нова вкладка"
          aria-label="Нова вкладка"
          onClick={handleAddTab}
          className="w-8 h-8 mb-0.5 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800 shrink-0 transition-colors"
        >
          <Plus size={15} />
        </button>
      </div>

      {/* Адресний рядок і навігація */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          navigateTo(addressInput);
        }}
        className="flex items-center gap-1.5 px-2.5 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0"
      >
        <button
          type="button"
          title="Назад"
          aria-label="Назад"
          disabled={activeTab.historyIndex <= 0}
          onClick={handleBack}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none shrink-0"
        >
          <ArrowLeft size={16} />
        </button>

        <button
          type="button"
          title="Вперед"
          aria-label="Вперед"
          disabled={activeTab.historyIndex >= activeTab.history.length - 1}
          onClick={handleForward}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none shrink-0"
        >
          <ArrowRight size={16} />
        </button>

        <button
          type="button"
          title="Оновити"
          aria-label="Оновити сторінку"
          onClick={handleReload}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
        >
          <RotateCw size={15} className={isLoading ? 'animate-spin text-blue-600' : ''} />
        </button>

        <div className="relative flex-1 min-w-0 flex items-center">
          <Search size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
          <input
            type="text"
            inputMode="none"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Введіть URL або пошуковий запит..."
            className="w-full h-9 pl-8 pr-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <button
          type="submit"
          className="px-3 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shrink-0 transition-colors whitespace-nowrap"
        >
          Перейти
        </button>
      </form>

      {/* Закладки та перемикач режиму перегляду */}
      <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 overflow-x-auto shrink-0">
        <Bookmark size={13} className="text-slate-400 shrink-0 mr-0.5" />
        {BROWSER_BOOKMARKS.map((bm) => (
          <button
            key={bm.title}
            type="button"
            title={bm.hint || bm.url}
            onClick={() => navigateTo(bm.url, bm.title)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              activeTab.url === bm.url
                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            {bm.title}
          </button>
        ))}

        <div className="ml-auto flex items-center gap-1.5 shrink-0 pl-2">
          <button
            type="button"
            onClick={() => setIframeBlocked((prev) => !prev)}
            className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap px-2 py-1 rounded hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
          >
            {iframeBlocked ? 'Режим iframe' : 'Режим зовнішнього відкриття'}
          </button>
          <a
            href={activeTab.url}
            target="_blank"
            rel="noopener noreferrer"
            title="Відкрити у новій вкладці"
            className="p-1.5 rounded text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-200/60 dark:hover:bg-slate-800"
          >
            <ExternalLink size={13} />
          </a>
        </div>
      </div>

      {/* Область перегляду */}
      <div className="relative flex-1 min-h-0 bg-white dark:bg-slate-900">
        {iframeBlocked ? (
          <div className="w-full h-full flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
            <div className="max-w-md w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-sm text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                <AlertTriangle size={24} />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold">Сайт обмежує вбудовування в iframe</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Ресурс{' '}
                  <span className="font-medium text-slate-800 dark:text-slate-200 break-all">
                    {activeTab.url}
                  </span>{' '}
                  забороняє відображення через заголовки <code className="font-mono-tabular">X-Frame-Options</code> або{' '}
                  <code className="font-mono-tabular">CSP</code>. Відкрийте його у зовнішньому вікні або через AndroidBridge.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
                <a
                  href={activeTab.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                >
                  <ExternalLink size={15} />
                  <span>Відкрити в новій вкладці</span>
                </a>
                {AndroidBridge.isNativeAvailable() && (
                  <button
                    type="button"
                    onClick={handleOpenWithBridge}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    <span>Системний оглядач Android</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <iframe
            key={`${activeTab.id}-${reloadNonce}`}
            src={activeTab.url}
            title={activeTab.title}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            onLoad={() => setIsLoading(false)}
            onError={() => {
              setIsLoading(false);
              setIframeBlocked(true);
            }}
            className="w-full h-full border-0 bg-white"
          />
        )}
      </div>
    </div>
  );
};
