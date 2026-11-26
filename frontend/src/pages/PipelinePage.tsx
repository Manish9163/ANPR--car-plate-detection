import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
} from 'lucide-react';
import {
  Button,
  Badge,
} from '@/components/ui';
import { NineteenStageValidation } from '@/components/NineteenStageValidation';
import { api } from '@/services/api';
import type { RecognitionResult } from '@/types';

export function PipelinePage() {
  const navigate = useNavigate();
  const [recognition, setRecognition] = useState<RecognitionResult | null>(null);

  useEffect(() => {
    // 1. Check session storage for recently inspected recognition
    const cached = sessionStorage.getItem('current_recognition');
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setRecognition(parsed);
        return;
      } catch {
        // proceed
      }
    }

    // 2. Fetch latest recognition from history
    api.getHistory(1, 1).then((res) => {
      if (res && res.items && res.items.length > 0) {
        setRecognition(res.items[0]);
      }
    }).catch(() => {});
  }, []);

  return (
    <div className="p-6 sm:p-8 lg:p-12 max-w-7xl mx-auto space-y-10 lg:space-y-12 animate-fade-in">
      {/* ── Header Bar ── */}
      <div className="border-b border-white/[0.08] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(-1)}
              className="p-1.5 text-zinc-400 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Computer Vision Pipeline Inspector
            </h1>
            <Badge variant="accent">19 Stages</Badge>
          </div>
          <p className="text-xs text-zinc-400 mt-1 ml-9">
            Complete step-by-step examination of raw pixel manipulations, mathematical filters, homography transforms, and deep learning inferences.
          </p>
        </div>
      </div>

      {/* ── 19-Stage Computer Vision Verification & Validation Suite ── */}
      <NineteenStageValidation
        recognition={recognition}
        plateText={recognition?.plate_number || 'DL 01 AB 1234'}
      />
    </div>
  );
}
