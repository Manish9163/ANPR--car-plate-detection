import { useEffect, useState, useRef } from 'react';

export interface CarLoaderProps {
  loading: boolean;
  onExitComplete?: () => void;
  className?: string;
}

const PIPELINE_STEPS = [
  'Ingesting vehicle frame…',
  'YOLOv8 neural plate detection…',
  'Bilateral denoising filter…',
  'CLAHE contrast equalization…',
  'Homography rectification…',
  'Tesseract LSTM OCR read…',
  'MoRTH confusion matrix…',
];

export function CarLoader({ loading, onExitComplete, className = '' }: CarLoaderProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [exiting, setExiting] = useState(false);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!loading || exiting) return;
    const iv = setInterval(() => {
      setStepIdx((p) => (p + 1) % PIPELINE_STEPS.length);
    }, 700);
    return () => clearInterval(iv);
  }, [loading, exiting]);

  useEffect(() => {
    if (!loading && !exiting) {
      setExiting(true);
      exitTimerRef.current = setTimeout(() => {
        onExitComplete?.();
      }, 900);
    }
    return () => {
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    };
  }, [loading]);

  useEffect(() => {
    if (loading) {
      setExiting(false);
      setStepIdx(0);
    }
  }, [loading]);

  const progressPercent = Math.round(((stepIdx + 1) / PIPELINE_STEPS.length) * 100);

  return (
    <div className={`car-loader ${exiting ? 'car-loader--exit' : ''} ${className}`}>
      <div className="car-loader__road">
        <div className="car-loader__lane-marks" />

        <div className="car-loader__car">
          <div className="car-loader__headlight" />
          <svg viewBox="0 0 120 50" className="car-loader__car-svg" aria-hidden="true">
            <rect x="5" y="28" width="110" height="14" rx="5" fill="url(#carBody)" />
            <path
              d="M30 28 Q32 10, 55 10 L80 10 Q95 10, 92 28"
              fill="url(#carCabin)"
              stroke="rgba(255,255,255,0.15)"
              strokeWidth="0.5"
            />
            <path
              d="M38 26 Q40 14, 56 14 L76 14 Q88 14, 86 26"
              fill="rgba(45,212,191,0.15)"
              stroke="rgba(45,212,191,0.3)"
              strokeWidth="0.5"
            />
            <path d="M42 13 L74 13" stroke="rgba(45,212,191,0.4)" strokeWidth="0.4" fill="none" />
            <rect x="6" y="30" width="4" height="6" rx="1" fill="#ef4444" opacity="0.9">
              <animate attributeName="opacity" values="0.5;1;0.5" dur="0.8s" repeatCount="indefinite" />
            </rect>
            <rect x="108" y="30" width="5" height="5" rx="1.5" fill="#fef9c3">
              <animate attributeName="opacity" values="0.7;1;0.7" dur="0.6s" repeatCount="indefinite" />
            </rect>

            <defs>
              <linearGradient id="carBody" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="100%" stopColor="#1e293b" />
              </linearGradient>
              <linearGradient id="carCabin" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
            </defs>
          </svg>

          <div className="car-loader__wheel car-loader__wheel--rear" />
          <div className="car-loader__wheel car-loader__wheel--front" />
        </div>

        <div className="car-loader__exhaust">
          <span /><span /><span />
        </div>
      </div>

      <div className="car-loader__info">
        <p className="car-loader__step" key={stepIdx}>
          {PIPELINE_STEPS[stepIdx]}
        </p>
        <div className="car-loader__progress-track">
          <div className="car-loader__progress-bar" style={{ width: `${progressPercent}%` }} />
        </div>
        <span className="car-loader__percent">{progressPercent}%</span>
      </div>
    </div>
  );
}

export default CarLoader;
