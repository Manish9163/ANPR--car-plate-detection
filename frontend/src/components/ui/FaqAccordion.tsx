import { useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';

export interface FaqItem {
  id?: string | number;
  question: string;
  answer: string;
  category?: string;
}

export interface FaqAccordionProps {
  items: FaqItem[];
  defaultOpenIndex?: number | null;
  allowMultiple?: boolean;
  className?: string;
}


export function FaqAccordion({
  items,
  defaultOpenIndex = 0,
  allowMultiple = false,
  className = '',
}: FaqAccordionProps) {
  const [openIndices, setOpenIndices] = useState<number[]>(
    defaultOpenIndex !== null ? [defaultOpenIndex] : []
  );

  const toggleItem = (index: number) => {
    if (allowMultiple) {
      setOpenIndices((prev) =>
        prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
      );
    } else {
      setOpenIndices((prev) => (prev.includes(index) ? [] : [index]));
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {items.map((item, idx) => {
        const isOpen = openIndices.includes(idx);

        return (
          <div
            key={item.id ?? idx}
            className={`
              relative rounded-xl border transition-all duration-300 overflow-hidden
              ${
                isOpen
                  ? 'bg-zinc-900/90 border-teal-500/40 shadow-lg shadow-teal-950/30'
                  : 'bg-zinc-900/40 border-white/[0.08] hover:border-white/[0.16] hover:bg-zinc-900/60'
              }
            `}
          >
            {isOpen && (
              <div className="absolute top-0 bottom-0 left-0 w-1 bg-gradient-to-b from-teal-400 to-cyan-500 shadow-[0_0_12px_rgba(20,184,166,0.6)]" />
            )}

            <button
              onClick={() => toggleItem(idx)}
              className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 cursor-pointer select-none transition-colors"
              aria-expanded={isOpen}
            >
              <div className="flex items-center gap-3 pr-2">
                <span
                  className={`
                    w-7 h-7 rounded-lg text-xs font-mono font-bold flex items-center justify-center shrink-0 border transition-colors
                    ${
                      isOpen
                        ? 'bg-teal-500/20 border-teal-500/40 text-teal-300'
                        : 'bg-zinc-800 border-white/[0.08] text-zinc-400'
                    }
                  `}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="font-semibold text-white text-sm sm:text-base leading-snug">
                  {item.question}
                </span>
              </div>

              <div
                className={`
                  w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-all duration-300
                  ${
                    isOpen
                      ? 'bg-teal-500/20 border-teal-500/30 text-teal-300 rotate-180'
                      : 'bg-zinc-800/60 border-white/[0.06] text-zinc-400 rotate-0'
                  }
                `}
              >
                <ChevronDown className="w-4 h-4" />
              </div>
            </button>

            <div
              className={`
                grid transition-all duration-300 ease-in-out
                ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}
              `}
            >
              <div className="overflow-hidden">
                <div className="px-6 pb-6 pt-2 text-sm text-zinc-300 leading-relaxed border-t border-white/[0.04]">
                  {item.category && (
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-teal-400 mb-2 px-2 py-0.5 rounded bg-teal-950/40 border border-teal-800/40">
                      <Sparkles className="w-3 h-3" />
                      <span>{item.category}</span>
                    </div>
                  )}
                  <p className="whitespace-pre-line">{item.answer}</p>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default FaqAccordion;
