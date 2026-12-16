import React, { useState, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const emptySubscribe = () => () => {};

export interface CursorCardProps {
  children: ReactNode;
  content: ReactNode;
  className?: string;
  cardClassName?: string;
}

export const CursorCard: React.FC<CursorCardProps> = ({
  children,
  content,
  className = '',
  cardClassName = '',
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: -9999, y: -9999 });
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const cardWidth = 320;
    const cardHeight = 220;
    const padding = 16;

    let targetX = e.clientX + padding;
    let targetY = e.clientY + padding;

    if (targetX + cardWidth > window.innerWidth - padding) {
      targetX = e.clientX - cardWidth - padding;
    }
    if (targetY + cardHeight > window.innerHeight - padding) {
      targetY = e.clientY - cardHeight - padding;
    }

    setPos({
      x: Math.max(padding, targetX),
      y: Math.max(padding, targetY),
    });
  };

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    handleMouseMove(e);
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative inline-block ${className}`}
    >
      {children}

      {isMounted &&
        isHovered &&
        createPortal(
          <div
            className={`
              pointer-events-none fixed z-[9999] transition-opacity duration-150 ease-out animate-fade-in
              p-5 sm:p-6 rounded-2xl bg-zinc-950/95 border border-teal-500/40 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.9)]
              backdrop-blur-2xl min-w-[240px] max-w-[340px]
              ${cardClassName}
            `}
            style={{
              left: `${pos.x}px`,
              top: `${pos.y}px`,
            }}
          >
            <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-teal-400/80 to-transparent rounded-t-2xl pointer-events-none" />

            <div className="absolute top-2 right-2 w-2 h-2 border-t border-r border-teal-400/50 rounded-tr" />
            <div className="absolute bottom-2 left-2 w-2 h-2 border-b border-l border-teal-400/50 rounded-bl" />

            <div className="relative z-10">{content}</div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default CursorCard;
