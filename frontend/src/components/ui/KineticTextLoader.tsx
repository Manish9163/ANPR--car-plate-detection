import { useEffect, useState } from 'react';
import { Sparkles, CheckCircle2 } from 'lucide-react';

export interface KineticTextLoaderProps {
  steps?: string[];
  durationPerStep?: number;
  onComplete?: () => void;
  className?: string;
}

const DEFAULT_STEPS = [
  'Ingesting vehicle image frame...',
  'YOLOv8 deep neural license plate localization...',
  'Bilateral edge-preserving denoising filter...',
  'CLAHE 8x8 adaptive contrast equalization...',
  '4-Point homography perspective rectification...',
  'Tesseract LSTM OCR character segmentation...',
  'Position-aware MoRTH confusion matrix validation...',
];

export function KineticTextLoader({
  steps = DEFAULT_STEPS,
  durationPerStep = 600,
  onComplete,
  className = '',
}: KineticTextLoaderProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStepIndex((prev) => {
        if (prev < steps.length - 1) {
          return prev + 1;
        }
        clearInterval(interval);
        if (onComplete) onComplete();
        return prev;
      });
    }, durationPerStep);

    return () => clearInterval(interval);
  }, [steps.length, durationPerStep, onComplete]);

  const progressPercent = Math.round(((currentStepIndex + 1) / steps.length) * 100);

  return (
    <div className={`flex flex-col items-center justify-center p-6 text-center select-none ${className}`}>
      <div className="relative mb-4">
        <div className="w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 animate-pulse">
          <Sparkles className="w-6 h-6 animate-spin" style={{ animationDuration: '6s' }} />
        </div>
        <span className="absolute -top-1 -right-1 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-teal-500" />
        </span>
      </div>

      <div className="min-h-[3rem] flex items-center justify-center px-4 max-w-md">
        <p
          key={currentStepIndex}
          className="text-sm sm:text-base font-mono font-semibold text-white tracking-wide transition-all duration-300 transform translate-y-0 opacity-100 animate-fade-in"
        >
          {steps[currentStepIndex]}
        </p>
      </div>

      <div className="w-full max-w-xs mt-3">
        <div className="flex items-center justify-between text-xs font-mono text-zinc-400 mb-1.5">
          <span className="flex items-center gap-1.5 text-teal-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Step {currentStepIndex + 1} of {steps.length}
          </span>
          <span className="font-bold">{progressPercent}%</span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden border border-white/[0.06]">
          <div
            className="h-full bg-gradient-to-r from-teal-500 to-cyan-400 transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export default KineticTextLoader;
