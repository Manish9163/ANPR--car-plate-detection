import React, { type ReactNode } from 'react';

export interface GlowBorderCardProps {
  children: ReactNode;
  className?: string;
  glowColor?: 'teal' | 'indigo' | 'amber' | 'emerald' | 'rose';
  borderWidth?: number;
  interactive?: boolean;
}


export const GlowBorderCard: React.FC<GlowBorderCardProps> = ({
  children,
  className = '',
  glowColor = 'teal',
  borderWidth = 1,
  interactive = false,
}) => {
  const colorMap = {
    teal: {
      gradient: 'from-teal-500 via-cyan-400 to-transparent',
      shadow: 'hover:shadow-[0_0_25px_rgba(20,184,166,0.2)]',
    },
    indigo: {
      gradient: 'from-indigo-500 via-violet-400 to-transparent',
      shadow: 'hover:shadow-[0_0_25px_rgba(99,102,241,0.2)]',
    },
    amber: {
      gradient: 'from-amber-500 via-yellow-300 to-transparent',
      shadow: 'hover:shadow-[0_0_25px_rgba(245,158,11,0.2)]',
    },
    emerald: {
      gradient: 'from-emerald-500 via-teal-300 to-transparent',
      shadow: 'hover:shadow-[0_0_25px_rgba(16,185,129,0.2)]',
    },
    rose: {
      gradient: 'from-rose-500 via-pink-400 to-transparent',
      shadow: 'hover:shadow-[0_0_25px_rgba(244,63,94,0.2)]',
    },
  }[glowColor];

  return (
    <div
      className={`
        relative rounded-2xl p-[1px] overflow-hidden transition-all duration-300
        ${interactive ? colorMap.shadow : ''}
        ${className}
      `}
      style={{ padding: `${borderWidth}px` }}
    >
      <div
        className="animate-border-beam absolute inset-[-100%] rounded-full pointer-events-none"
        style={{
          background: `conic-gradient(from var(--border-angle), transparent 20%, #14b8a6 40%, transparent 60%)`,
        }}
      />

      <div className="absolute inset-0 rounded-2xl border border-white/[0.08] pointer-events-none" />

      <div className="relative w-full h-full bg-zinc-950/90 backdrop-blur-xl rounded-[inherit] overflow-hidden border border-white/[0.04]">
        {children}
      </div>
    </div>
  );
};

export default GlowBorderCard;
