import type { ReactNode } from 'react';
import { SpotlightCard } from './SpotlightCard';
import { StatsCounter } from './StatsCounter';

export interface StatProps {
  label: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon?: ReactNode;
  description?: string;
  glowColor?: string;
}

export function Stat({
  label,
  value,
  change,
  trend,
  icon,
  description,
  glowColor = 'rgba(13, 148, 136, 0.16)',
}: StatProps) {
  const trendColor =
    trend === 'up'
      ? 'text-emerald-400 bg-emerald-950/40 border-emerald-800/40'
      : trend === 'down'
      ? 'text-rose-400 bg-rose-950/40 border-rose-800/40'
      : 'text-zinc-400 bg-zinc-800/40 border-zinc-700/40';

  let numericVal: number | null = null;
  let suffix = '';
  let prefix = '';

  if (typeof value === 'number') {
    numericVal = value;
  } else if (typeof value === 'string') {
    const match = value.match(/^([^0-9.-]*)([0-9,.]+)(.*)$/);
    if (match) {
      prefix = match[1] || '';
      const parsed = parseFloat(match[2].replace(/,/g, ''));
      if (!isNaN(parsed)) {
        numericVal = parsed;
        suffix = match[3] || '';
      }
    }
  }

  const decimals = numericVal !== null && numericVal % 1 !== 0 ? 1 : 0;

  return (
    <SpotlightCard
      glowColor={glowColor}
      className="p-6 sm:p-7 flex flex-col justify-between gap-4"
    >
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
            {label}
          </span>
          {icon && (
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 shrink-0">
              {icon}
            </div>
          )}
        </div>

        <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-mono">
          {numericVal !== null ? (
            <StatsCounter
              value={numericVal}
              decimals={decimals}
              prefix={prefix}
              suffix={suffix}
            />
          ) : (
            value
          )}
        </div>
      </div>

      {(change || description) && (
        <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
          {description && <span className="text-zinc-400 truncate">{description}</span>}
          {change && (
            <span className={`px-2 py-0.5 rounded-md border font-medium text-[11px] ${trendColor}`}>
              {change}
            </span>
          )}
        </div>
      )}
    </SpotlightCard>
  );
}

export default Stat;
