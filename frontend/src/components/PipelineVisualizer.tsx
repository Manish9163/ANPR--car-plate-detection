import React, { useState } from 'react';
import {
  Layers,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Info,
  Sliders,
  ArrowLeft,
} from 'lucide-react';

import type { RecognitionResult, PipelineStage } from '../types';
import { api } from '../services/api';
import { SpotlightCard } from './ui/SpotlightCard';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';

interface PipelineVisualizerProps {
  recognition: RecognitionResult | null;
  onBackToScanner?: () => void;
}

export const PipelineVisualizer: React.FC<PipelineVisualizerProps> = ({
  recognition,
  onBackToScanner,
}) => {
  const [selectedStageIndex, setSelectedStageIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  if (!recognition || !recognition.pipeline_stages || recognition.pipeline_stages.length === 0) {
    return (
      <SpotlightCard className="p-12 text-center text-zinc-400 space-y-4 max-w-xl mx-auto my-12">
        <Layers className="w-16 h-16 mx-auto opacity-30 text-teal-400" />
        <h2 className="text-base font-bold text-white">No Pipeline Record Available</h2>
        <p className="text-xs max-w-sm mx-auto leading-relaxed">
          Scan a vehicle in the Scanner tab first to record the step-by-step computer vision transformations.
        </p>
        {onBackToScanner && (
          <Button variant="primary" size="sm" onClick={onBackToScanner}>
            Go to Live Scanner
          </Button>
        )}
      </SpotlightCard>
    );
  }

  const stages = recognition.pipeline_stages;
  const currentStage: PipelineStage = stages[selectedStageIndex] || stages[0];

  const stageImgUrl = currentStage.image_url
    ? api.getImageUrl(currentStage.image_url)
    : currentStage.base64_preview
    ? `data:image/jpeg;base64,${currentStage.base64_preview}`
    : null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      <SpotlightCard className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="accent" dot>
              19-STAGE CV PIPELINE
            </Badge>
            <span className="text-xs font-mono text-zinc-400">
              Plate: <strong className="text-white">{recognition.plate_text_normalized || recognition.plate_number}</strong>
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-teal-400" />
            <span>Interactive Computer Vision Pipeline Forensics</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-1 max-w-xl leading-relaxed">
            Frame-by-frame visual transformations from raw camera matrix to rectified character segmentations and normalized registration string.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {onBackToScanner && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onBackToScanner}
              icon={<ArrowLeft className="w-3.5 h-3.5" />}
            >
              Back to Scanner
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setFullscreen(!fullscreen)}
            icon={fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          >
            {fullscreen ? 'Normal View' : 'Fullscreen'}
          </Button>
        </div>
      </SpotlightCard>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-2">
          <div className="p-3 bg-zinc-950/60 rounded-2xl border border-white/[0.08] backdrop-blur-md">
            <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 border-b border-white/[0.06] mb-2 flex items-center justify-between">
              <span>Pipeline Stages</span>
              <span className="font-mono text-teal-400">{stages.length} Total</span>
            </div>

            <div className="space-y-1 max-h-[580px] overflow-y-auto pr-1">
              {stages.map((stage, idx) => {
                const isSelected = idx === selectedStageIndex;
                return (
                  <button
                    key={stage.id || idx}
                    onClick={() => setSelectedStageIndex(idx)}
                    className={`
                      w-full flex items-center justify-between p-3 rounded-xl text-left transition-all cursor-pointer
                      ${
                        isSelected
                          ? 'bg-teal-500/15 border border-teal-500/40 text-white shadow-lg shadow-teal-950/30'
                          : 'hover:bg-white/[0.04] text-zinc-400 border border-transparent'
                      }
                    `}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center font-mono text-xs shrink-0 ${
                          isSelected
                            ? 'bg-teal-500 text-zinc-950 font-bold'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {String(stage.stage_number || idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-xs font-semibold truncate ${isSelected ? 'text-white' : 'text-zinc-300'}`}>
                          {stage.title}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <SpotlightCard className="p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-teal-400">
                  STAGE {String(currentStage.stage_number || selectedStageIndex + 1).padStart(2, '0')} OF {stages.length}
                </span>
                <h2 className="text-lg font-bold text-white mt-0.5">
                  {currentStage.title}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSelectedStageIndex((i) => Math.max(0, i - 1))}
                  disabled={selectedStageIndex <= 0}
                  icon={<ChevronLeft className="w-3.5 h-3.5" />}
                >
                  Prev
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSelectedStageIndex((i) => Math.min(stages.length - 1, i + 1))}
                  disabled={selectedStageIndex >= stages.length - 1}
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </div>
            </div>

            <div className="relative rounded-2xl overflow-hidden bg-black/90 border border-white/[0.08] min-h-[340px] flex items-center justify-center p-4 shadow-2xl">
              {stageImgUrl ? (
                <img
                  src={stageImgUrl}
                  alt={currentStage.title}
                  className="max-h-[440px] w-auto object-contain rounded-lg shadow-xl"
                />
              ) : (
                <div className="text-center p-8 space-y-2 text-zinc-500">
                  <Info className="w-8 h-8 mx-auto opacity-40 text-teal-400" />

                  <p className="text-xs">No visual raster matrix output for this algorithmic validation step.</p>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-2">
              <p className="text-xs text-zinc-300 leading-relaxed">
                {currentStage.description || 'Applies mathematical transformation to isolate and enhance license plate features.'}
              </p>

              {currentStage.parameters && Object.keys(currentStage.parameters).length > 0 && (
                <div className="p-4 rounded-xl bg-zinc-950/70 border border-white/[0.06] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Sliders className="w-3.5 h-3.5 text-teal-400" />
                    <span>Algorithmic Parameters &amp; Matrix Metrics</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1 text-xs font-mono">
                    {Object.entries(currentStage.parameters).map(([k, v]) => (
                      <div key={k} className="p-2 rounded-lg bg-zinc-900/60 border border-white/[0.04]">
                        <span className="text-[10px] text-zinc-400 block">{k}</span>
                        <span className="text-teal-300 font-semibold truncate block">
                          {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </SpotlightCard>
        </div>
      </div>
    </div>
  );
};

export default PipelineVisualizer;
