import { useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';

export interface WindowGeometry {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly maximized: boolean;
}

interface DesktopWindowProps {
  id: string;
  title: string;
  subtitle?: string;
  zIndex: number;
  geometry: WindowGeometry;
  focused: boolean;
  onFocus: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onMove: (x: number, y: number) => void;
  children: ReactNode;
}

export function DesktopWindow({
  id,
  title,
  subtitle,
  zIndex,
  geometry,
  focused,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onMove,
  children,
}: DesktopWindowProps) {
  const winRef = useRef<HTMLElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    offsetX: number;
    offsetY: number;
  }>({ active: false, offsetX: 0, offsetY: 0 });

  const handleTitlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (window.innerWidth <= 767 || geometry.maximized) return;
    if ((e.target as HTMLElement).closest('button')) return;
    onFocus();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      offsetX: e.clientX - geometry.x,
      offsetY: e.clientY - geometry.y,
    };
  };

  const handleTitlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const winW = winRef.current?.offsetWidth ?? geometry.width;
    const winH = winRef.current?.offsetHeight ?? 360;
    const maxX = Math.max(12, window.innerWidth - winW - 12);
    const maxY = Math.max(40, window.innerHeight - Math.min(winH, 220) - 72);
    const nextX = Math.max(12, Math.min(maxX, e.clientX - dragRef.current.offsetX));
    const nextY = Math.max(40, Math.min(maxY, e.clientY - dragRef.current.offsetY));
    onMove(nextX, nextY);
  };

  const handleTitlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <section
      ref={winRef}
      id={`win-${id}`}
      role="dialog"
      aria-label={title}
      className={`os-window${focused ? ' os-window--focused' : ''}${
        geometry.maximized ? ' os-window--maximized' : ''
      }`}
      style={
        geometry.maximized
          ? { zIndex }
          : {
              zIndex,
              left: `${geometry.x}px`,
              top: `${geometry.y}px`,
              width: `${geometry.width}px`,
            }
      }
      onPointerDown={onFocus}
    >
      <div
        className="os-window__titlebar"
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={handleTitlePointerUp}
      >
        <div className="os-window__controls">
          <button
            type="button"
            className="os-win-dot os-win-dot--close"
            onClick={onClose}
            aria-label={`Close ${title}`}
          />
          <button
            type="button"
            className="os-win-dot os-win-dot--min"
            onClick={onMinimize}
            aria-label={`Minimize ${title}`}
          />
          <button
            type="button"
            className="os-win-dot os-win-dot--max"
            onClick={onToggleMaximize}
            aria-label={
              geometry.maximized ? `Restore ${title}` : `Maximize ${title}`
            }
          />
        </div>
        <div className="os-window__title">
          <span>{title}</span>
          {subtitle && <span className="os-window__subtitle">{subtitle}</span>}
        </div>
        <div className="os-window__spacer" aria-hidden="true" />
      </div>

      <div className="os-window__body">{children}</div>
    </section>
  );
}
