import React, { useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';

export interface RadialGlowButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  icon?: ReactNode;
  glowColor?: string;
  variant?: 'accent' | 'glass' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}


export const RadialGlowButton: React.FC<RadialGlowButtonProps> = ({
  children,
  icon,
  glowColor = 'rgba(13, 148, 136, 0.45)',
  variant = 'accent',
  size = 'md',
  fullWidth = false,
  className = '',
  disabled,
  ...props
}) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: -100, y: -100 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!buttonRef.current || disabled) return;
    const rect = buttonRef.current.getBoundingClientRect();
    setPosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleMouseEnter = () => !disabled && setIsHovered(true);
  const handleMouseLeave = () => {
    setIsHovered(false);
    setPosition({ x: -100, y: -100 });
  };

  const sizeClasses = {
    sm: 'px-3.5 py-1.5 text-xs gap-1.5 rounded-lg',
    md: 'px-5 py-2.5 text-sm gap-2 rounded-xl',
    lg: 'px-6 py-3.5 text-base gap-2.5 rounded-xl',
  }[size];

  const variantStyles = {
    accent: {
      border: 'border-teal-500/40 hover:border-teal-400',
      bg: 'bg-zinc-950/80 hover:bg-zinc-900/90',
      text: 'text-white',
      innerGlow: 'bg-teal-500/10',
    },
    glass: {
      border: 'border-white/10 hover:border-white/20',
      bg: 'bg-white/[0.04] hover:bg-white/[0.08]',
      text: 'text-zinc-200 hover:text-white',
      innerGlow: 'bg-white/5',
    },
    danger: {
      border: 'border-rose-500/40 hover:border-rose-400',
      bg: 'bg-zinc-950/80 hover:bg-rose-950/40',
      text: 'text-rose-200 hover:text-white',
      innerGlow: 'bg-rose-500/10',
    },
  }[variant];

  return (
    <button
      ref={buttonRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      disabled={disabled}
      className={`
        relative group overflow-hidden font-medium inline-flex items-center justify-center
        transition-all duration-300 ease-out border backdrop-blur-md select-none
        ${sizeClasses}
        ${variantStyles.border}
        ${variantStyles.bg}
        ${variantStyles.text}
        ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer hover:shadow-lg hover:shadow-teal-950/50 active:scale-[0.98]'}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      {...props}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300 rounded-[inherit]"
        style={{
          opacity: isHovered && !disabled ? 1 : 0,
          background: `radial-gradient(130px circle at ${position.x}px ${position.y}px, ${glowColor}, transparent 70%)`,
        }}
      />

      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

      <span className="relative z-10 flex items-center gap-2">
        {icon && <span className="shrink-0 transition-transform duration-200 group-hover:scale-110">{icon}</span>}
        <span className="tracking-wide">{children}</span>
      </span>
    </button>
  );
};

export default RadialGlowButton;
