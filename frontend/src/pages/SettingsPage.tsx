import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  User,
  Sliders,
  Save,
  CheckCircle2,
} from 'lucide-react';
import {
  Input,
  Badge,
  SpotlightCard,
  RadialGlowButton,
  FaqAccordion,
} from '@/components/ui';
import type { User as UserType } from '@/types';

interface ContextType {
  user: UserType | null;
}

const SETTINGS_STORAGE_KEY = 'platevision_settings';

function loadSavedSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore invalid localStorage JSON
  }
  return null;
}

export function SettingsPage() {
  const { user } = useOutletContext<ContextType>();
  const saved = loadSavedSettings();

  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(saved?.confidenceThreshold ?? 60);
  const [autoSaveDetections, setAutoSaveDetections] = useState<boolean>(saved?.autoSaveDetections ?? true);
  const [cameraResolution, setCameraResolution] = useState<string>(saved?.cameraResolution ?? '1280x720');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ confidenceThreshold, autoSaveDetections, cameraResolution })
    );
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="p-6 sm:p-8 lg:p-12 max-w-5xl mx-auto space-y-10 lg:space-y-12 animate-fade-in">
      {/* Page Header */}
      <SpotlightCard className="p-8 sm:p-10 space-y-3 rounded-2xl shadow-2xl bg-gradient-to-b from-zinc-900/80 via-zinc-900/60 to-zinc-950/90 border border-white/[0.09]">
        <div className="flex items-center gap-2.5">
          <Badge variant="accent">SYSTEM CONFIG</Badge>
          <span className="text-xs font-mono text-zinc-400">Environment Preferences</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Platform Settings
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400">
          Configure computer vision thresholds, hardware capture preferences, and operator credentials.
        </p>
      </SpotlightCard>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Account Profile Card */}
        <SpotlightCard className="p-7 sm:p-8 space-y-5">
          <div className="flex items-center gap-2 text-white font-semibold text-sm">
            <User className="w-4 h-4 text-teal-400" />
            <span>Operator Identity</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Username</label>
              <Input value={user?.username || 'admin'} disabled />
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Access Role</label>
              <div className="flex items-center h-10 px-3 rounded-xl bg-zinc-950/60 border border-white/[0.08]">
                <Badge variant="accent">{user?.role || 'ADMIN'}</Badge>
              </div>
            </div>
          </div>
        </SpotlightCard>

        {/* Inference & Detection Parameters */}
        <SpotlightCard className="p-7 sm:p-8 space-y-5">
          <div className="flex items-center gap-2 text-white font-semibold text-sm">
            <Sliders className="w-4 h-4 text-teal-400" />
            <span>Optical Recognition Parameters</span>
          </div>

          <div className="space-y-4 pt-2">
            <div>
              <div className="flex items-center justify-between mb-1 text-xs">
                <span className="text-zinc-300">Low-Confidence Alert Cutoff</span>
                <span className="font-mono text-teal-400 font-bold">{confidenceThreshold}%</span>
              </div>
              <input
                type="range"
                min="30"
                max="90"
                value={confidenceThreshold}
                onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                className="w-full accent-teal-500 cursor-pointer"
              />
              <span className="text-[0.68rem] text-zinc-400 block mt-1">
                Detections falling below this threshold trigger manual operator review.
              </span>
            </div>

            <div>
              <label className="text-xs text-zinc-400 block mb-1">Live Camera Feed Resolution</label>
              <select
                value={cameraResolution}
                onChange={(e) => setCameraResolution(e.target.value)}
                className="w-full bg-zinc-950/80 border border-white/[0.08] text-zinc-200 text-xs rounded-xl px-3 py-2.5 outline-none focus:border-teal-500"
              >
                <option value="640x480">640 × 480 (VGA, Low CPU)</option>
                <option value="1280x720">1280 × 720 (HD 720p, Recommended)</option>
                <option value="1920x1080">1920 × 1080 (Full HD 1080p, High Accuracy)</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div>
                <span className="text-xs text-white block font-medium">Auto-Save Recognition Logs</span>
                <span className="text-[0.68rem] text-zinc-400">
                  Persist every plate recognition to database for audit compliance.
                </span>
              </div>
              <input
                type="checkbox"
                checked={autoSaveDetections}
                onChange={(e) => setAutoSaveDetections(e.target.checked)}
                className="w-4 h-4 accent-teal-500 rounded cursor-pointer"
              />
            </div>
          </div>
        </SpotlightCard>

        {/* Submit */}
        <div className="flex items-center justify-between pt-2">
          {savedSuccess ? (
            <span className="text-xs text-emerald-400 flex items-center gap-1.5 animate-fade-in">
              <CheckCircle2 className="w-4 h-4" />
              Settings successfully persisted.
            </span>
          ) : <span />}

          <RadialGlowButton type="submit" variant="accent" icon={<Save className="w-4 h-4" />}>
            Save Preferences
          </RadialGlowButton>
        </div>
      </form>

      {/* Platform FAQ & Operator Guidelines (Vengeance UI FaqAccordion) */}
      <div className="space-y-4 pt-4">
        <div className="flex items-center gap-2">
          <Badge variant="default">KNOWLEDGE BASE</Badge>
          <span className="text-xs font-mono text-zinc-400">ANPR Deployment & Calibration FAQ</span>
        </div>
        <FaqAccordion
          items={[
            {
              question: "How does the confidence threshold affect YOLOv8 and OCR throughput?",
              answer: "Higher thresholds (e.g. 75%+) reject ambiguous or motion-blurred plate detections prior to postprocessing, minimizing false positives. For nighttime or high-speed toll lanes, 60-65% with regex state validation is optimal.",
              category: "Accuracy"
            },
            {
              question: "Which resolution mode is recommended for multi-lane RTSP streams?",
              answer: "720p (1280x720) offers the best balance between plate pixel density (minimum 24px height required for clean OCR) and GPU inference frame rate (35-45 FPS on RTX cards).",
              category: "Hardware"
            },
            {
              question: "Are audit logs encrypted and tamper-evident?",
              answer: "Yes, when Auto-Save is enabled, all recognized plate strings, timestamps, bounding box crops, and confidence scores are written with cryptographic audit hashes in the database.",
              category: "Security"
            }
          ]}
        />
      </div>
    </div>
  );
}

export default SettingsPage;
