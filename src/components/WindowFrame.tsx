import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { AppWindowState, SnapZone } from '../types/launcher';
import { AppIcon } from './AppIcon';

interface WindowFrameProps {
  win: AppWindowState;
  children: React.ReactNode;
}

type ResizeDir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

const MIN_WIDTH = 320;
const MIN_HEIGHT = 240;

export const WindowFrame: React.FC<WindowFrameProps> = ({ win, children }) => {
  const {
    activeWindowId,
    closingWindowIds,
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    snapWindow,
    updateWindowBounds,
    setSnapPreview,
    isPhoneMode,
    viewportWidth,
    viewportHeight,
    closeAllFlyouts,
    settings,
  } = useLauncher();

  const isClosing = closingWindowIds.includes(win.id);
  const isActive = activeWindowId === win.id && !win.isMinimized && !isClosing;
  const fullScreen = isPhoneMode || win.isMaximized;

  const frameRef = useRef<HTMLDivElement | null>(null);
  const [isInteracting, setIsInteracting] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [isMinimizedHidden, setIsMinimizedHidden] = useState(win.isMinimized);

  // Анімація появи внутрішньої обгортки (не конфліктує з translate3d на зовнішньому контейнері)
  useEffect(() => {
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setHasEntered(true);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, []);

  // Плавне згортання перед приховуванням з hit-testing
  useEffect(() => {
    if (!win.isMinimized) {
      setIsMinimizedHidden(false);
      return;
    }
    const ms =
      settings.windowAnimationSpeed === 'none'
        ? 0
        : settings.windowAnimationSpeed === 'fast'
        ? 110
        : 210;
    const timer = window.setTimeout(() => setIsMinimizedHidden(true), ms);
    return () => window.clearTimeout(timer);
  }, [settings.windowAnimationSpeed, win.isMinimized]);

  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    currentX: number;
    currentY: number;
    rafId: number | null;
    pendingZone: SnapZone;
  } | null>(null);

  const resizeStateRef = useRef<{
    pointerId: number;
    dir: ResizeDir;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    nextX: number;
    nextY: number;
    nextW: number;
    nextH: number;
    rafId: number | null;
    lastClientX: number;
    lastClientY: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      document.body.style.userSelect = '';
      if (dragStateRef.current?.rafId) {
        cancelAnimationFrame(dragStateRef.current.rafId);
      }
      if (resizeStateRef.current?.rafId) {
        cancelAnimationFrame(resizeStateRef.current.rafId);
      }
    };
  }, []);

  const barReserve = settings.autoHideTaskbar ? 8 : 74;

  const detectSnapZone = (clientX: number, clientY: number): SnapZone => {
    if (isPhoneMode || !settings.enableSnapLayouts) return 'none';
    if (clientY <= 18) return 'full';
    if (clientX <= 24) return 'left';
    if (clientX >= viewportWidth - 24) return 'right';
    return 'none';
  };

  const clampDragCoords = (
    origX: number,
    origY: number,
    dx: number,
    dy: number,
    wWidth = win.width,
    wHeight = win.height
  ) => {
    const maxX = Math.max(0, viewportWidth - Math.min(wWidth, viewportWidth));
    const maxY = Math.max(0, viewportHeight - barReserve - Math.min(wHeight, viewportHeight - barReserve));
    const nextX = Math.max(0, Math.min(maxX, origX + dx));
    const nextY = Math.max(0, Math.min(maxY, origY + dy));
    return { nextX, nextY };
  };

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPhoneMode || isClosing) return;
    if ((e.target as HTMLElement).closest('button')) return;

    e.preventDefault();
    e.stopPropagation();
    closeAllFlyouts();
    focusWindow(win.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    document.body.style.userSelect = 'none';
    setIsInteracting(true);

    const wasSnappedOrMax =
      win.isMaximized || (win.snapZone !== undefined && win.snapZone !== 'none');

    let origX = win.x;
    let origY = win.y;
    let restoredW = win.width;
    let restoredH = win.height;

    if (wasSnappedOrMax && win.restoreBounds) {
      restoredW = Math.min(win.restoreBounds.width, Math.max(MIN_WIDTH, viewportWidth - 16));
      restoredH = Math.min(
        win.restoreBounds.height,
        Math.max(MIN_HEIGHT, viewportHeight - barReserve - 16)
      );
      const clamped = clampDragCoords(
        e.clientX - restoredW / 2,
        e.clientY - 20,
        0,
        0,
        restoredW,
        restoredH
      );
      origX = clamped.nextX;
      origY = clamped.nextY;
      updateWindowBounds(win.id, {
        isMaximized: false,
        snapZone: 'none',
        x: origX,
        y: origY,
        width: restoredW,
        height: restoredH,
        restoreBounds: undefined,
      });
    } else if (wasSnappedOrMax) {
      // Якщо не було збережених restoreBounds
      restoredW = Math.min(win.width, Math.max(MIN_WIDTH, viewportWidth - 32));
      restoredH = Math.min(win.height, Math.max(MIN_HEIGHT, viewportHeight - barReserve - 24));
      origX = Math.max(0, Math.min(viewportWidth - restoredW, e.clientX - restoredW / 2));
      origY = Math.max(0, e.clientY - 20);
      updateWindowBounds(win.id, {
        isMaximized: false,
        snapZone: 'none',
        x: origX,
        y: origY,
        width: restoredW,
        height: restoredH,
        restoreBounds: undefined,
      });
    }

    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX,
      origY,
      currentX: origX,
      currentY: origY,
      rafId: null,
      pendingZone: 'none',
    };
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const rawDx = e.clientX - drag.startX;
    const rawDy = e.clientY - drag.startY;
    const { nextX, nextY } = clampDragCoords(drag.origX, drag.origY, rawDx, rawDy);
    drag.currentX = nextX;
    drag.currentY = nextY;

    if (drag.rafId === null) {
      drag.rafId = requestAnimationFrame(() => {
        if (frameRef.current && dragStateRef.current) {
          frameRef.current.style.transform = `translate3d(${dragStateRef.current.currentX}px, ${dragStateRef.current.currentY}px, 0)`;
        }
        if (dragStateRef.current) {
          dragStateRef.current.rafId = null;
        }
      });
    }

    const zone = detectSnapZone(e.clientX, e.clientY);
    if (zone !== drag.pendingZone) {
      drag.pendingZone = zone;
      setSnapPreview(zone);
    }
  };

  const handleDragEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    if (drag.rafId !== null) {
      cancelAnimationFrame(drag.rafId);
    }
    const finalZone = drag.pendingZone;
    const finalX = drag.currentX;
    const finalY = drag.currentY;
    const moved = finalX !== drag.origX || finalY !== drag.origY;

    dragStateRef.current = null;
    document.body.style.userSelect = '';
    setIsInteracting(false);
    setSnapPreview('none');

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (finalZone !== 'none') {
      snapWindow(win.id, finalZone);
    } else if (moved) {
      updateWindowBounds(win.id, { x: finalX, y: finalY });
    }
  };

  const computeResizeBounds = (
    rs: NonNullable<typeof resizeStateRef.current>,
    clientX: number,
    clientY: number
  ) => {
    const dx = clientX - rs.startX;
    const dy = clientY - rs.startY;

    let nextX = rs.origX;
    let nextY = rs.origY;
    let nextW = rs.origW;
    let nextH = rs.origH;

    if (rs.dir.includes('e')) {
      nextW = Math.max(MIN_WIDTH, Math.min(viewportWidth - rs.origX, rs.origW + dx));
    }
    if (rs.dir.includes('s')) {
      nextH = Math.max(MIN_HEIGHT, Math.min(viewportHeight - barReserve - rs.origY, rs.origH + dy));
    }
    if (rs.dir.includes('w')) {
      const candidateW = rs.origW - dx;
      if (candidateW >= MIN_WIDTH) {
        const clampedX = Math.max(0, rs.origX + dx);
        nextW = rs.origW + (rs.origX - clampedX);
        nextX = clampedX;
      }
    }
    if (rs.dir.includes('n')) {
      const candidateH = rs.origH - dy;
      if (candidateH >= MIN_HEIGHT) {
        const clampedY = Math.max(0, rs.origY + dy);
        nextH = rs.origH + (rs.origY - clampedY);
        nextY = clampedY;
      }
    }

    return { nextX, nextY, nextW, nextH };
  };

  const handleResizeStart = (dir: ResizeDir) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (fullScreen || isClosing) return;
    e.preventDefault();
    e.stopPropagation();
    closeAllFlyouts();
    focusWindow(win.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    document.body.style.userSelect = 'none';
    setIsInteracting(true);

    resizeStateRef.current = {
      pointerId: e.pointerId,
      dir,
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
      origW: win.width,
      origH: win.height,
      nextX: win.x,
      nextY: win.y,
      nextW: win.width,
      nextH: win.height,
      rafId: null,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
    };
  };

  const handleResizeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rs = resizeStateRef.current;
    if (!rs || rs.pointerId !== e.pointerId) return;

    rs.lastClientX = e.clientX;
    rs.lastClientY = e.clientY;

    if (rs.rafId === null) {
      rs.rafId = requestAnimationFrame(() => {
        const current = resizeStateRef.current;
        if (!current) return;
        const { nextX, nextY, nextW, nextH } = computeResizeBounds(
          current,
          current.lastClientX,
          current.lastClientY
        );
        current.nextX = nextX;
        current.nextY = nextY;
        current.nextW = nextW;
        current.nextH = nextH;

        if (frameRef.current) {
          frameRef.current.style.transform = `translate3d(${nextX}px, ${nextY}px, 0)`;
          frameRef.current.style.width = `${nextW}px`;
          frameRef.current.style.height = `${nextH}px`;
        }
        current.rafId = null;
      });
    }
  };

  const handleResizeEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const rs = resizeStateRef.current;
    if (!rs || rs.pointerId !== e.pointerId) return;
    if (rs.rafId !== null) {
      cancelAnimationFrame(rs.rafId);
    }

    const { nextX, nextY, nextW, nextH } = computeResizeBounds(rs, e.clientX, e.clientY);
    resizeStateRef.current = null;
    document.body.style.userSelect = '';
    setIsInteracting(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    updateWindowBounds(win.id, {
      x: nextX,
      y: nextY,
      width: nextW,
      height: nextH,
      snapZone: 'none',
    });
  };

  const isSnappedSide = win.snapZone === 'left' || win.snapZone === 'right';
  const targetX = fullScreen ? 0 : Math.max(0, Math.min(win.x, Math.max(0, viewportWidth - win.width)));
  const targetY = fullScreen
    ? 0
    : Math.max(0, Math.min(win.y, Math.max(0, viewportHeight - barReserve - win.height)));

  const fullHeight = settings.autoHideTaskbar ? '100%' : 'calc(100% - 72px)';
  const transitionDurationClass =
    settings.windowAnimationSpeed === 'none'
      ? 'duration-0'
      : settings.windowAnimationSpeed === 'fast'
      ? 'duration-100'
      : 'duration-200';

  const cornerClass =
    fullScreen || isSnappedSide
      ? 'rounded-none'
      : settings.windowCornerRadius === 'sharp'
      ? 'rounded-md'
      : settings.windowCornerRadius === 'medium'
      ? 'rounded-xl'
      : 'rounded-2xl';

  // Зовнішній контейнер відповідає виключно за координати, розмір і z-index
  const outerStyle: React.CSSProperties = {
    left: 0,
    top: 0,
    width: fullScreen ? '100%' : win.width,
    height: fullScreen ? fullHeight : win.height,
    transform: `translate3d(${targetX}px, ${targetY}px, 0)`,
    zIndex: win.zIndex,
  };

  // Внутрішня обгортка відповідає за scale / opacity / тіні та оформлення
  const innerVisualStateClass = isClosing
    ? 'opacity-0 scale-[0.93] translate-y-3'
    : win.isMinimized
    ? 'opacity-0 scale-[0.88] translate-y-9'
    : hasEntered
    ? 'opacity-100 scale-100 translate-y-0'
    : 'opacity-0 scale-[0.95] translate-y-2.5';

  const innerShadowStyle: React.CSSProperties = {
    boxShadow:
      settings.showSurfaceShadows && isActive
        ? '0 24px 64px rgba(15,23,42,0.34), 0 0 0 1.5px var(--accent-ring)'
        : settings.showSurfaceShadows
        ? '0 12px 32px rgba(15,23,42,0.16)'
        : undefined,
  };

  return (
    <div
      ref={frameRef}
      role="dialog"
      aria-label={win.title}
      aria-hidden={win.isMinimized || isClosing}
      style={outerStyle}
      onPointerDownCapture={() => {
        if (win.isMinimized || isClosing) return;
        closeAllFlyouts();
        if (!isActive) focusWindow(win.id);
      }}
      className={`fixed ${
        win.isMinimized || isClosing ? 'pointer-events-none' : 'pointer-events-auto'
      } ${isMinimizedHidden ? 'invisible' : 'visible'} ${
        isInteracting
          ? 'will-change-[transform,width,height] select-none transition-none'
          : `transition-[transform,width,height] ${transitionDurationClass} ease-[cubic-bezier(0.16,1,0.3,1)]`
      }`}
    >
      {/* Внутрішня обгортка: відповідає за появу, згортання, закриття та акрилову поверхню */}
      <div
        style={innerShadowStyle}
        className={`relative w-full h-full flex flex-col win10x-acrylic text-slate-900 dark:text-slate-100 overflow-hidden transition-[transform,opacity,box-shadow] ${transitionDurationClass} ease-[cubic-bezier(0.16,1,0.3,1)] ${innerVisualStateClass} ${cornerClass} ${
          settings.showSurfaceBorders ? 'border border-white/80 dark:border-slate-700/85' : ''
        }`}
      >
        {/* Заголовок вікна (Drag Handle) */}
        <div
          style={{ touchAction: 'none', userSelect: 'none' }}
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          onDoubleClick={() => {
            if (!isPhoneMode) toggleMaximizeWindow(win.id);
          }}
          className={`flex items-center justify-between h-11 px-3 select-none touch-none border-b border-slate-200/80 dark:border-slate-800 shrink-0 ${
            isActive
              ? 'bg-white/95 dark:bg-slate-800/95'
              : 'bg-slate-100/90 dark:bg-slate-900/95'
          } ${isPhoneMode ? '' : 'cursor-grab active:cursor-grabbing'}`}
        >
          <div className="flex items-center gap-2.5 min-w-0 pointer-events-none">
            <AppIcon
              iconKey={win.iconKey}
              iconBase64={win.iconBase64}
              size="sm"
              className="!w-6 !h-6 !rounded-md"
            />
            <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
              {win.title}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              title="Згорнути"
              aria-label="Згорнути вікно"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                minimizeWindow(win.id);
              }}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 active:scale-95 transition-all"
            >
              <Minus size={15} />
            </button>

            {!isPhoneMode && (
              <button
                type="button"
                title={win.isMaximized ? 'Відновити' : 'Розгорнути'}
                aria-label={win.isMaximized ? 'Відновити розмір вікна' : 'Розгорнути вікно'}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleMaximizeWindow(win.id);
                }}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 active:scale-95 transition-all"
              >
                {win.isMaximized ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
            )}

            <button
              type="button"
              title="Закрити"
              aria-label="Закрити вікно"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                closeWindow(win.id);
              }}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-rose-600 hover:text-white active:scale-95 transition-all"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Вміст вікна */}
        <div className="flex-1 min-h-0 overflow-hidden bg-white dark:bg-slate-900">{children}</div>

        {/* Маркери зміни розміру */}
        {!fullScreen && (
          <>
            <div
              onPointerDown={handleResizeStart('n')}
              onPointerMove={handleResizeMove}
              onPointerUp={handleResizeEnd}
              onPointerCancel={handleResizeEnd}
              className="absolute top-0 left-3 right-3 h-1.5 cursor-ns-resize touch-none"
            />
            <div
              onPointerDown={handleResizeStart('s')}
              onPointerMove={handleResizeMove}
              onPointerUp={handleResizeEnd}
              onPointerCancel={handleResizeEnd}
              className="absolute bottom-0 left-3 right-3 h-2 cursor-ns-resize touch-none"
            />
            <div
              onPointerDown={handleResizeStart('w')}
              onPointerMove={handleResizeMove}
              onPointerUp={handleResizeEnd}
              onPointerCancel={handleResizeEnd}
              className="absolute left-0 top-3 bottom-3 w-2 cursor-ew-resize touch-none"
            />
            <div
              onPointerDown={handleResizeStart('e')}
              onPointerMove={handleResizeMove}
              onPointerUp={handleResizeEnd}
              onPointerCancel={handleResizeEnd}
              className="absolute right-0 top-3 bottom-3 w-2 cursor-ew-resize touch-none"
            />
            <div
              onPointerDown={handleResizeStart('nw')}
              onPointerMove={handleResizeMove}
              onPointerUp={handleResizeEnd}
              onPointerCancel={handleResizeEnd}
              className="absolute top-0 left-0 w-3.5 h-3.5 cursor-nwse-resize touch-none"
            />
            <div
              onPointerDown={handleResizeStart('ne')}
              onPointerMove={handleResizeMove}
              onPointerUp={handleResizeEnd}
              onPointerCancel={handleResizeEnd}
              className="absolute top-0 right-0 w-3.5 h-3.5 cursor-nesw-resize touch-none"
            />
            <div
              onPointerDown={handleResizeStart('sw')}
              onPointerMove={handleResizeMove}
              onPointerUp={handleResizeEnd}
              onPointerCancel={handleResizeEnd}
              className="absolute bottom-0 left-0 w-4 h-4 cursor-nesw-resize touch-none"
            />
            <div
              onPointerDown={handleResizeStart('se')}
              onPointerMove={handleResizeMove}
              onPointerUp={handleResizeEnd}
              onPointerCancel={handleResizeEnd}
              className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize touch-none flex items-end justify-end p-0.5"
            >
              <span className="w-2 h-2 border-r-2 border-b-2 border-slate-400/70 rounded-br-[2px]" />
            </div>
          </>
        )}
      </div>
    </div>
  );
};
