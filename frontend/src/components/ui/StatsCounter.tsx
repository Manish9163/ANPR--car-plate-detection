import { useEffect, useState, useRef } from 'react';

export interface StatsCounterProps {
  value: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}


export function StatsCounter({
  value,
  duration = 1200,
  decimals = 0,
  prefix = '',
  suffix = '',
  className = '',
}: StatsCounterProps) {
  const [displayValue, setDisplayValue] = useState<number>(0);
  const displayValueRef = useRef<number>(0);
  const startTimestampRef = useRef<number | null>(null);

  useEffect(() => {
    let animationFrameId: number;
    const startVal = displayValueRef.current;
    startTimestampRef.current = null;

    const easeOutExpo = (t: number): number => {
      return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
    };

    const step = (timestamp: number) => {
      if (!startTimestampRef.current) startTimestampRef.current = timestamp;
      const progress = Math.min((timestamp - startTimestampRef.current) / duration, 1);
      const easedProgress = easeOutExpo(progress);
      const current = startVal + (value - startVal) * easedProgress;

      displayValueRef.current = current;
      setDisplayValue(current);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      } else {
        displayValueRef.current = value;
        setDisplayValue(value);
      }
    };

    animationFrameId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [value, duration]);

  const formattedNumber = decimals > 0
    ? displayValue.toFixed(decimals)
    : Math.round(displayValue).toLocaleString();

  return (
    <span className={`inline-flex items-baseline font-mono tracking-tight font-bold ${className}`}>
      {prefix && <span className="text-zinc-400 text-[0.8em] mr-0.5 select-none">{prefix}</span>}
      <span>{formattedNumber}</span>
      {suffix && <span className="text-teal-400 text-[0.75em] ml-0.5 select-none">{suffix}</span>}
    </span>
  );
}

export default StatsCounter;
