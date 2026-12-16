import { useEffect, useState, useRef } from 'react';


export function CustomCursor() {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isTouch] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  );

  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isTouch) {
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      if (!isVisible) setIsVisible(true);

      const target = e.target as HTMLElement | null;
      if (target) {
        const isInteractive = Boolean(
          target.closest(
            'button, a, input, select, textarea, [role="button"], .cursor-pointer, [data-cursor-hover]'
          )
        );
        setIsHovered(isInteractive);
      }
    };

    const handleMouseDown = () => setIsClicked(true);
    const handleMouseUp = () => setIsClicked(false);
    const handleMouseLeave = () => setIsVisible(false);
    const handleMouseEnter = () => setIsVisible(true);

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, [isVisible, isTouch]);

  if (isTouch || !isVisible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[99999] overflow-hidden">
      <div
        ref={ringRef}
        className={`
          fixed top-0 left-0 rounded-full pointer-events-none transition-all duration-150 ease-out
          ${
            isHovered
              ? 'w-12 h-12 border-2 border-teal-400 bg-teal-400/15 shadow-[0_0_20px_rgba(20,184,166,0.45)] backdrop-blur-[1px]'
              : 'w-8 h-8 border border-teal-400/60 bg-teal-500/5 shadow-[0_0_10px_rgba(20,184,166,0.2)]'
          }
          ${isClicked ? 'scale-75 brightness-150' : 'scale-100'}
        `}
        style={{
          transform: `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%)`,
        }}
      />

      <div
        ref={dotRef}
        className={`
          fixed top-0 left-0 rounded-full pointer-events-none transition-transform duration-75 ease-out
          ${isHovered ? 'w-1.5 h-1.5 bg-teal-300 shadow-[0_0_8px_#2dd4bf]' : 'w-2 h-2 bg-teal-400 shadow-[0_0_6px_#14b8a6]'}
          ${isClicked ? 'scale-50' : 'scale-100'}
        `}
        style={{
          transform: `translate(${pos.x}px, ${pos.y}px) translate(-50%, -50%)`,
        }}
      />
    </div>
  );
}

export default CustomCursor;
