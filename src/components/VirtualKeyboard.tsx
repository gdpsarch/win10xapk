import React, { useRef, useState } from 'react';
import {
  ArrowBigUp,
  ArrowBigUpDash,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  CornerDownLeft,
  Delete,
  GripHorizontal,
  Languages,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { useAnimatedPresence } from '../hooks/useAnimatedPresence';
import { KeyboardLayoutLang } from '../types/launcher';

const NUMBER_ROW = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

const LAYOUT_ROWS: Record<KeyboardLayoutLang, string[][]> = {
  uk: [
    ['й', 'ц', 'у', 'к', 'е', 'н', 'г', 'ш', 'щ', 'з', 'х', 'ї'],
    ['ф', 'і', 'в', 'а', 'п', 'р', 'о', 'л', 'д', 'ж', 'є'],
    ['я', 'ч', 'с', 'м', 'и', 'т', 'ь', 'б', 'ю', 'ґ'],
  ],
  en: [
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
  ],
  pl: [
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ł'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm', 'ó', 'ż'],
  ],
  de: [
    ['q', 'w', 'e', 'r', 't', 'z', 'u', 'i', 'o', 'p', 'ü'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ö', 'ä'],
    ['y', 'x', 'c', 'v', 'b', 'n', 'm', 'ß'],
  ],
};

const LAYOUT_NAMES: Record<KeyboardLayoutLang, string> = {
  uk: 'Українська (ЙЦУКЕН)',
  en: 'English (QWERTY)',
  pl: 'Polski (QWERTY)',
  de: 'Deutsch (QWERTZ)',
};

const SYMBOL_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['@', '#', '$', '%', '&', '*', '-', '+', '(', ')'],
  ['!', '"', "'", ':', ';', '/', '?', '_', '=', '~'],
];

type ShiftState = 'off' | 'once' | 'caps';

export const VirtualKeyboard: React.FC = () => {
  const {
    isKeyboardOpen,
    setIsKeyboardOpen,
    keyboardSettings,
    updateKeyboardSettings,
    settings,
    isPhoneMode,
    viewportWidth,
    viewportHeight,
    lastFocusedInputRef,
  } = useLauncher();

  const [shiftState, setShiftState] = useState<ShiftState>('off');
  const [symbolsActive, setSymbolsActive] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const repeatTimerRef = useRef<number | null>(null);
  const repeatIntervalRef = useRef<number | null>(null);

  const animMs =
    settings.windowAnimationSpeed === 'none'
      ? 0
      : settings.windowAnimationSpeed === 'fast'
      ? 110
      : 190;
  const { shouldRender, isVisible } = useAnimatedPresence(isKeyboardOpen, animMs);

  if (!shouldRender) return null;

  const isDocked = isPhoneMode || keyboardSettings.mode === 'docked';
  const effectiveScale = isDocked ? 1 : keyboardSettings.scale;

  const playFeedback = () => {
    if (keyboardSettings.vibrationEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(10);
      } catch {
        // ignore
      }
    }
    if (keyboardSettings.soundEnabled && typeof window !== 'undefined') {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          if (!audioCtxRef.current) {
            audioCtxRef.current = new AudioCtx();
          }
          const ctx = audioCtxRef.current;
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
          }
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(520, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.024);
          gain.gain.setValueAtTime(0.06, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.024);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.026);
        }
      } catch {
        // ignore audio errors
      }
    }
  };

  const getActiveTarget = (): HTMLInputElement | HTMLTextAreaElement | null => {
    const active = document.activeElement;
    if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
      const nonTextTypes = new Set([
        'range',
        'checkbox',
        'radio',
        'button',
        'submit',
        'color',
        'file',
      ]);
      if (!(active instanceof HTMLInputElement && nonTextTypes.has(active.type))) {
        return active;
      }
    }
    const saved = lastFocusedInputRef.current;
    if (saved && saved.isConnected) {
      saved.focus({ preventScroll: true });
      return saved;
    }
    return null;
  };

  const shouldAutoCapitalize = (value: string, cursor: number): boolean => {
    if (!keyboardSettings.autoCapitalize || symbolsActive) return false;
    if (cursor === 0) return value.length === 0;
    const before = value.slice(0, cursor);
    return /(?:[.!?]\s+|\n)$/.test(before);
  };

  const applyTextEdit = (
    editFn: (
      value: string,
      start: number,
      end: number
    ) => { nextValue: string; nextCursor: number }
  ) => {
    const target = getActiveTarget();
    if (!target) return;

    const currentValue = target.value;
    const start = target.selectionStart ?? currentValue.length;
    const end = target.selectionEnd ?? currentValue.length;

    const { nextValue, nextCursor } = editFn(currentValue, start, end);

    const proto =
      target instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;

    if (nativeSetter) {
      nativeSetter.call(target, nextValue);
    } else {
      target.value = nextValue;
    }

    target.dispatchEvent(new Event('input', { bubbles: true }));

    requestAnimationFrame(() => {
      try {
        target.setSelectionRange(nextCursor, nextCursor);
      } catch {
        // ignore unsupported input types
      }
    });
  };

  const moveCursor = (delta: number | 'start' | 'end') => {
    playFeedback();
    const target = getActiveTarget();
    if (!target) return;
    const len = target.value.length;
    const pos = target.selectionStart ?? len;
    const nextPos =
      delta === 'start'
        ? 0
        : delta === 'end'
        ? len
        : Math.max(0, Math.min(len, pos + delta));
    requestAnimationFrame(() => {
      try {
        target.focus({ preventScroll: true });
        target.setSelectionRange(nextPos, nextPos);
      } catch {
        // ignore
      }
    });
  };

  const handleCharInsert = (char: string) => {
    playFeedback();
    const target = getActiveTarget();
    const currentValue = target?.value ?? '';
    const start = target?.selectionStart ?? currentValue.length;
    const autoCap = shouldAutoCapitalize(currentValue, start);
    const shouldUpper = !symbolsActive && (shiftState !== 'off' || autoCap);
    const output = shouldUpper ? char.toUpperCase() : char;

    applyTextEdit((value, s, e) => ({
      nextValue: value.slice(0, s) + output + value.slice(e),
      nextCursor: s + output.length,
    }));

    if (!symbolsActive && shiftState === 'once') {
      setShiftState('off');
    }
  };

  const handleBackspace = () => {
    playFeedback();
    applyTextEdit((value, start, end) => {
      if (start !== end) {
        return {
          nextValue: value.slice(0, start) + value.slice(end),
          nextCursor: start,
        };
      }
      if (start > 0) {
        return {
          nextValue: value.slice(0, start - 1) + value.slice(end),
          nextCursor: start - 1,
        };
      }
      return { nextValue: value, nextCursor: start };
    });
  };

  const stopBackspaceRepeat = () => {
    if (repeatTimerRef.current) {
      window.clearTimeout(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
    if (repeatIntervalRef.current) {
      window.clearInterval(repeatIntervalRef.current);
      repeatIntervalRef.current = null;
    }
  };

  const startBackspaceRepeat = (e: React.PointerEvent) => {
    e.preventDefault();
    handleBackspace();
    stopBackspaceRepeat();
    repeatTimerRef.current = window.setTimeout(() => {
      repeatIntervalRef.current = window.setInterval(() => {
        handleBackspace();
      }, 65);
    }, 380);
  };

  const handleEnter = () => {
    playFeedback();
    const target = getActiveTarget();
    if (!target) return;

    if (target instanceof HTMLTextAreaElement) {
      handleCharInsert('\n');
      return;
    }

    if (target instanceof HTMLInputElement && target.form) {
      target.form.requestSubmit();
    } else {
      target.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true })
      );
    }
  };

  const handleShiftPress = (e: React.PointerEvent) => {
    e.preventDefault();
    playFeedback();
    setShiftState((prev) => {
      if (prev === 'off') return 'once';
      if (prev === 'once') return 'caps';
      return 'off';
    });
  };

  const cycleLanguage = () => {
    playFeedback();
    setSymbolsActive(false);
    const list =
      keyboardSettings.enabledLanguages.length > 0
        ? keyboardSettings.enabledLanguages
        : (['uk', 'en'] as KeyboardLayoutLang[]);
    const idx = list.indexOf(keyboardSettings.language);
    const nextLang = list[(idx + 1) % list.length];
    updateKeyboardSettings({ language: nextLang });
  };

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDocked) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: keyboardSettings.floatingX,
      origY: keyboardSettings.floatingY,
    };
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const approxWidth = 540 * effectiveScale;
    const approxHeight = 290 * effectiveScale;
    const nextX = Math.max(
      8,
      Math.min(viewportWidth - Math.min(approxWidth, viewportWidth - 16), drag.origX + dx)
    );
    const nextY = Math.max(
      8,
      Math.min(viewportHeight - Math.min(approxHeight, viewportHeight - 16), drag.origY + dy)
    );
    updateKeyboardSettings({ floatingX: nextX, floatingY: nextY });
  };

  const handleDragEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const rows = symbolsActive
    ? SYMBOL_ROWS
    : LAYOUT_ROWS[keyboardSettings.language] ?? LAYOUT_ROWS.uk;

  const keyHeightClass =
    keyboardSettings.keyHeight === 'compact'
      ? 'h-8'
      : keyboardSettings.keyHeight === 'tall'
      ? 'h-12'
      : 'h-10';

  const containerStyle: React.CSSProperties = isDocked
    ? {}
    : {
        left: keyboardSettings.floatingX,
        top: keyboardSettings.floatingY,
        transform: `scale(${effectiveScale})`,
        transformOrigin: 'top left',
      };

  const keyBaseClass =
    'flex items-center justify-center rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 active:bg-slate-200 dark:active:bg-slate-600 active:scale-95 border border-slate-300/80 dark:border-slate-600/80 shadow-[0_1px_0_rgba(15,23,42,0.14)] text-slate-900 dark:text-slate-100 font-medium select-none transition-all duration-75 cursor-pointer';

  const modKeyClass =
    'flex items-center justify-center rounded-lg bg-slate-200/90 dark:bg-slate-700 hover:bg-slate-300/80 dark:hover:bg-slate-600 active:bg-slate-300 active:scale-95 border border-slate-300/80 dark:border-slate-600 shadow-[0_1px_0_rgba(15,23,42,0.12)] text-slate-800 dark:text-slate-100 font-medium select-none transition-all duration-75 cursor-pointer';

  return (
    <div
      role="region"
      aria-label="Віртуальна клавіатура"
      style={containerStyle}
      onPointerDown={(e) => e.stopPropagation()}
      className={`fixed z-[780] ${
        isVisible ? 'pointer-events-auto' : 'pointer-events-none'
      } ${
        isDocked
          ? 'bottom-0 left-0 right-0'
          : 'w-[540px] max-w-[calc(100vw-16px)]'
      }`}
    >
      <div
        style={{
          opacity: isVisible ? keyboardSettings.opacity : 0,
          transitionDuration: `${animMs}ms`,
        }}
        className={`w-full bg-slate-100/97 dark:bg-slate-900/97 backdrop-blur-2xl border border-white/85 dark:border-slate-700/85 text-slate-900 dark:text-slate-100 select-none transition-[transform,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isDocked
            ? `rounded-t-2xl shadow-[0_-14px_44px_rgba(15,23,42,0.26)] px-1.5 sm:px-4 pb-2 pt-1.5 ${
                isVisible ? 'translate-y-0' : 'translate-y-8'
              }`
            : `rounded-2xl shadow-[0_24px_64px_rgba(15,23,42,0.34)] p-2 ${
                isVisible ? 'scale-100 translate-y-0' : 'scale-[0.95] translate-y-3'
              }`
        }`}
      >
        {/* Панель перетягування / керування */}
        <div
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          style={{ touchAction: 'none', userSelect: 'none' }}
          className={`flex items-center justify-between gap-2 px-2 pb-1.5 mb-1 border-b border-slate-200/80 dark:border-slate-800 ${
            isDocked ? '' : 'cursor-grab active:cursor-grabbing'
          }`}
        >
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            {!isDocked && <GripHorizontal size={15} className="text-slate-400" />}
            <span>{symbolsActive ? 'Символи' : LAYOUT_NAMES[keyboardSettings.language]}</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              title="Цифровий ряд 1–0"
              onPointerDown={(e) => {
                e.preventDefault();
                updateKeyboardSettings({ showNumberRow: !keyboardSettings.showNumberRow });
              }}
              style={
                keyboardSettings.showNumberRow
                  ? { backgroundColor: 'var(--accent-soft)' }
                  : undefined
              }
              className={`px-2 h-7 rounded-md text-[11px] font-semibold transition-all active:scale-95 ${
                keyboardSettings.showNumberRow
                  ? 'win10x-accent-text'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              1–0
            </button>

          <button
            type="button"
            title="Стрілки курсора"
            onPointerDown={(e) => {
              e.preventDefault();
              updateKeyboardSettings({ showArrowRow: !keyboardSettings.showArrowRow });
            }}
            style={
              keyboardSettings.showArrowRow
                ? { backgroundColor: 'var(--accent-soft)' }
                : undefined
            }
            className={`px-2 h-7 rounded-md text-[11px] font-semibold transition-all active:scale-95 ${
              keyboardSettings.showArrowRow
                ? 'win10x-accent-text'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}
          >
            ← →
          </button>

          {!isPhoneMode && (
            <>
              {!isDocked && (
                <>
                  <button
                    type="button"
                    title="Зменшити клавіатуру"
                    aria-label="Зменшити клавіатуру"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      updateKeyboardSettings({
                        scale: Math.max(0.75, +(keyboardSettings.scale - 0.05).toFixed(2)),
                      });
                    }}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-all active:scale-95"
                  >
                    <ZoomOut size={13} />
                  </button>
                  <button
                    type="button"
                    title="Збільшити клавіатуру"
                    aria-label="Збільшити клавіатуру"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      updateKeyboardSettings({
                        scale: Math.min(1.25, +(keyboardSettings.scale + 0.05).toFixed(2)),
                      });
                    }}
                    className="w-7 h-7 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-all active:scale-95"
                  >
                    <ZoomIn size={13} />
                  </button>
                </>
              )}

              <button
                type="button"
                title={isDocked ? 'Режим мініклавіатури' : 'Закріпити знизу'}
                aria-label={isDocked ? 'Режим мініклавіатури' : 'Закріпити знизу'}
                onPointerDown={(e) => {
                  e.preventDefault();
                  updateKeyboardSettings({ mode: isDocked ? 'floating' : 'docked' });
                }}
                className="w-7 h-7 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-all active:scale-95"
              >
                {isDocked ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              </button>
            </>
          )}

          <button
            type="button"
            title="Сховати клавіатуру"
            aria-label="Сховати клавіатуру"
            onPointerDown={(e) => {
              e.preventDefault();
              setIsKeyboardOpen(false);
            }}
            className="w-7 h-7 rounded-md flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800 transition-all active:scale-95"
          >
            <ChevronDown size={16} />
          </button>
        </div>
      </div>

      {/* Клавіші */}
      <div className={`space-y-1.5 ${isDocked ? 'max-w-3xl mx-auto' : ''}`}>
        {keyboardSettings.showNumberRow && !symbolsActive && (
          <div className="grid grid-cols-10 gap-1">
            {NUMBER_ROW.map((num) => (
              <button
                key={num}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleCharInsert(num);
                }}
                className={`${keyBaseClass} h-8 text-xs sm:text-sm font-mono-tabular`}
              >
                {num}
              </button>
            ))}
          </div>
        )}

        {rows.map((row, rowIdx) => {
          const isBottomLetterRow = rowIdx === 2;
          return (
            <div key={rowIdx} className="flex items-center gap-1 justify-center">
              {isBottomLetterRow && (
                <button
                  type="button"
                  title="Shift / Caps Lock"
                  aria-label="Shift"
                  onPointerDown={handleShiftPress}
                  style={
                    shiftState !== 'off'
                      ? { backgroundColor: 'var(--accent-primary)', borderColor: 'var(--accent-primary)' }
                      : undefined
                  }
                  className={`${modKeyClass} ${keyHeightClass} px-2.5 min-w-[42px] sm:min-w-[50px] ${
                    shiftState !== 'off' ? '!text-white' : ''
                  }`}
                >
                  {shiftState === 'caps' ? <ArrowBigUpDash size={18} /> : <ArrowBigUp size={18} />}
                </button>
              )}

              {row.map((keyChar) => {
                const displayChar =
                  !symbolsActive && shiftState !== 'off' ? keyChar.toUpperCase() : keyChar;
                return (
                  <button
                    key={keyChar}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleCharInsert(keyChar);
                    }}
                    className={`${keyBaseClass} flex-1 min-w-0 ${keyHeightClass} text-sm sm:text-[15px]`}
                  >
                    {displayChar}
                  </button>
                );
              })}

              {isBottomLetterRow && (
                <button
                  type="button"
                  title="Backspace"
                  aria-label="Backspace"
                  onPointerDown={startBackspaceRepeat}
                  onPointerUp={stopBackspaceRepeat}
                  onPointerLeave={stopBackspaceRepeat}
                  onPointerCancel={stopBackspaceRepeat}
                  className={`${modKeyClass} ${keyHeightClass} px-2.5 min-w-[44px] sm:min-w-[52px]`}
                >
                  <Delete size={17} />
                </button>
              )}
            </div>
          );
        })}

        <div className="flex items-center gap-1 pt-0.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              playFeedback();
              setSymbolsActive((prev) => !prev);
            }}
            style={
              symbolsActive
                ? { backgroundColor: 'var(--accent-primary)', borderColor: 'var(--accent-primary)' }
                : undefined
            }
            className={`${modKeyClass} ${keyHeightClass} px-3 text-xs font-semibold min-w-[52px] ${
              symbolsActive ? '!text-white' : ''
            }`}
          >
            {symbolsActive ? 'АБВ' : '#+='}
          </button>

          <button
            type="button"
            title="Перемкнути мову"
            onPointerDown={(e) => {
              e.preventDefault();
              cycleLanguage();
            }}
            className={`${modKeyClass} ${keyHeightClass} px-2.5 gap-1 text-xs font-semibold min-w-[52px]`}
          >
            <Languages size={14} />
            <span>{keyboardSettings.language.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleCharInsert(',');
            }}
            className={`${keyBaseClass} ${keyHeightClass} w-9 text-base`}
          >
            ,
          </button>

          <button
            type="button"
            aria-label="Пробіл"
            onPointerDown={(e) => {
              e.preventDefault();
              handleCharInsert(' ');
            }}
            className={`${keyBaseClass} ${keyHeightClass} flex-1 text-xs text-slate-500 dark:text-slate-400`}
          >
            {keyboardSettings.language === 'uk' ? 'Пробіл' : 'Space'}
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleCharInsert('.');
            }}
            className={`${keyBaseClass} ${keyHeightClass} w-9 text-base`}
          >
            .
          </button>

          <button
            type="button"
            title="Enter"
            aria-label="Enter"
            onPointerDown={(e) => {
              e.preventDefault();
              handleEnter();
            }}
            style={{ backgroundColor: 'var(--accent-primary)' }}
            className={`flex items-center justify-center rounded-lg hover:brightness-110 active:brightness-90 active:scale-95 text-white font-medium ${keyHeightClass} px-3.5 min-w-[54px] shadow-2xs transition-transform duration-75 cursor-pointer`}
          >
            <CornerDownLeft size={16} />
          </button>
        </div>

        {/* Рядок керування курсором (← →) */}
        {keyboardSettings.showArrowRow && (
          <div className="grid grid-cols-4 gap-1 pt-0.5">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                moveCursor('start');
              }}
              className={`${modKeyClass} h-8 text-[11px] font-semibold`}
            >
              На початок
            </button>
            <button
              type="button"
              aria-label="Курсор ліворуч"
              onPointerDown={(e) => {
                e.preventDefault();
                moveCursor(-1);
              }}
              className={`${modKeyClass} h-8`}
            >
              <ArrowLeft size={15} />
            </button>
            <button
              type="button"
              aria-label="Курсор праворуч"
              onPointerDown={(e) => {
                e.preventDefault();
                moveCursor(1);
              }}
              className={`${modKeyClass} h-8`}
            >
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                moveCursor('end');
              }}
              className={`${modKeyClass} h-8 text-[11px] font-semibold`}
            >
              В кінець
            </button>
          </div>
        )}
      </div>
      </div>
    </div>
  );
};
