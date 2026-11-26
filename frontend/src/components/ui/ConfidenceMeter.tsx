export interface ConfidenceMeterProps {
  confidence?: number;
  value?: number;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  showPercentage?: boolean;
  className?: string;
}

export function ConfidenceMeter({
  confidence,
  value,
  label = 'Confidence',
  size = 'md',
  showPercentage = true,
  className = '',
}: ConfidenceMeterProps) {
  const rawValue = confidence !== undefined ? confidence : value !== undefined ? value : 0;
  const normalized = rawValue > 1 ? rawValue / 100 : rawValue;
  const percentage = Math.round(Math.min(1, Math.max(0, normalized)) * 100);

  const getColor = (pct: number) => {
    if (pct >= 85) return { bar: 'from-teal-500 to-emerald-400', text: 'text-emerald-400' };
    if (pct >= 60) return { bar: 'from-amber-500 to-yellow-400', text: 'text-amber-400' };
    return { bar: 'from-rose-600 to-rose-400', text: 'text-rose-400' };
  };

  const { bar, text } = getColor(percentage);
  const heightClass = size === 'sm' ? 'h-1.5' : size === 'lg' ? 'h-3' : 'h-2';

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-400 font-medium">{label}</span>
        {showPercentage && (
          <span className={`font-mono font-bold ${text}`}>{percentage}%</span>
        )}
      </div>

      <div className={`w-full ${heightClass} rounded-full bg-zinc-800/80 border border-white/[0.06] overflow-hidden p-0.5`}>
        <div
          className={`h-full rounded-full bg-gradient-to-r ${bar} transition-all duration-700 ease-out`}
          style={{ width: `${Math.max(4, percentage)}%` }}
        />
      </div>
    </div>
  );
}

export default ConfidenceMeter;
