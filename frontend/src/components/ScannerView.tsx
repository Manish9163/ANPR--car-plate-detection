import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Upload,
  Camera,
  Video,
  Zap,
  AlertTriangle,
  Clock,
  Sparkles,
  Layers,
  ShieldCheck,
  Car,
  Truck,
  Cpu,
  RefreshCw,
  Shuffle,
} from 'lucide-react';

import type { RecognitionResult } from '../types';
import { api } from '../services/api';
import {
  SpotlightCard,
  GlowBorderCard,
  RadialGlowButton,
  CarLoader,
  Button,
  Badge,
  ConfidenceMeter,
} from './ui';
import { NineteenStageValidation } from './NineteenStageValidation';

interface ScannerViewProps {
  onRecognitionComplete: (result: RecognitionResult) => void;
  onOpenPipeline: (result: RecognitionResult) => void;
  currentResult: RecognitionResult | null;
}

export const ScannerView: React.FC<ScannerViewProps> = ({
  onRecognitionComplete,
  onOpenPipeline,
  currentResult,
}) => {
  const [mode, setMode] = useState<'image' | 'webcam' | 'video'>('image');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Webcam stream states
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [webcamActive, setWebcamActive] = useState(false);
  const [autoScan, setAutoScan] = useState(false);
  const autoScanTimer = useRef<any>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopWebcam = useCallback(() => {
    if (autoScanTimer.current) {
      clearInterval(autoScanTimer.current);
      autoScanTimer.current = null;
    }
    setAutoScan(false);
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    setWebcamActive(false);
  }, []);

  // Cleanup webcam resources on unmount without triggering setState
  useEffect(() => {
    const videoEl = videoRef.current;
    return () => {
      if (autoScanTimer.current) {
        clearInterval(autoScanTimer.current);
        autoScanTimer.current = null;
      }
      if (videoEl && videoEl.srcObject) {
        const stream = videoEl.srcObject as MediaStream;
        stream.getTracks().forEach((t) => t.stop());
        videoEl.srcObject = null;
      }
    };
  }, []);

  const switchMode = (nextMode: 'image' | 'webcam' | 'video') => {
    if (nextMode !== 'webcam' && webcamActive) {
      stopWebcam();
    }
    setMode(nextMode);
    if (nextMode === 'webcam' && !webcamActive) {
      startWebcam();
    }
  };

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const startWebcam = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setWebcamActive(true);
      }
    } catch (err: any) {
      setError(`Camera access error: ${err.message || 'Permission denied'}`);
    }
  };

  const captureWebcamFrame = async () => {
    if (!videoRef.current || !videoRef.current.srcObject) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const b64 = canvas.toDataURL('image/jpeg', 0.85);

    try {
      setLoading(true);
      setError(null);
      const result = await api.recognizeWebcamFrame(b64);
      onRecognitionComplete(result);
    } catch (err: any) {
      setError(err.message || 'Webcam recognition failed');
    } finally {
      setLoading(false);
    }
  };

  const toggleAutoScan = () => {
    if (autoScan) {
      if (autoScanTimer.current) clearInterval(autoScanTimer.current);
      autoScanTimer.current = null;
      setAutoScan(false);
    } else {
      setAutoScan(true);
      autoScanTimer.current = setInterval(() => {
        captureWebcamFrame();
      }, 2500);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
    e.target.value = '';
  };

  const processFile = async (file: File) => {
    try {
      setLoading(true);
      setError(null);
      const url = URL.createObjectURL(file);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });

      const result = await api.recognizeImage(file);
      onRecognitionComplete(result);
    } catch (err: any) {
      setError(err.message || 'Recognition failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Real sample image loader & benchmark verification generator
  const loadDemoSample = async (sampleType: 'MH' | 'KL' | 'KA' | 'HR' | 'RJ' | 'TN' | 'SYNTHETIC' | 'RANDOM') => {
    try {
      setLoading(true);
      setError(null);

      let effectiveType = sampleType;
      if (effectiveType === 'RANDOM') {
        const pool: Array<'MH' | 'KL' | 'KA' | 'HR' | 'RJ' | 'TN'> = ['MH', 'KL', 'KA', 'HR', 'RJ', 'TN'];
        effectiveType = pool[Math.floor(Math.random() * pool.length)];
      }

      // Map to real vehicle dataset photos
      const sampleFiles: Record<string, { url: string; filename: string }> = {
        MH: { url: '/samples/car_mh.jpg', filename: 'MH20CS9817_skoda.jpg' },
        KL: { url: '/samples/car_kl.jpg', filename: 'KL05AK3300_hatchback.jpg' },
        KA: { url: '/samples/car_ka.jpg', filename: 'KA19TR02_sedan.jpg' },
        HR: { url: '/samples/car_hr.jpg', filename: 'HR26DA0471_maruti.jpg' },
        RJ: { url: '/samples/car_rj.jpg', filename: 'RJ02CC0784_sedan.jpg' },
        TN: { url: '/samples/car_tn.jpg', filename: 'TN66U8215_wagon.jpg' },
      };

      if (effectiveType in sampleFiles) {
        try {
          const res = await fetch(sampleFiles[effectiveType].url);
          if (res.ok) {
            const blob = await res.blob();
            const file = new File([blob], sampleFiles[effectiveType].filename, { type: blob.type || 'image/jpeg' });
            await processFile(file);
            return;
          }
        } catch {
          // If fetch fails, proceed to canvas generation below
        }
      }

      // Fallback: Generate realistic canvas vehicle frame
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 600;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const bgGrad = ctx.createLinearGradient(0, 0, 900, 600);
      bgGrad.addColorStop(0, '#18181b');
      bgGrad.addColorStop(0.5, '#27272a');
      bgGrad.addColorStop(1, '#09090b');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 900, 600);

      // Car bumper outline
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.roundRect(150, 250, 600, 220, 24);
      ctx.fill();

      // Number plate mount
      const plateText = sampleType === 'MH' ? 'MH 20 CS 9817' : sampleType === 'KA' ? 'KA 19 TR 02' : 'DL 01 AB 1234';
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(280, 310, 340, 90, 8);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#000000';
      ctx.stroke();

      // IND Blue Band
      ctx.fillStyle = '#0066b3';
      ctx.fillRect(284, 314, 36, 82);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('IND', 290, 360);

      // Plate Text
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 36px monospace';
      ctx.fillText(plateText, 335, 368);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
      if (blob) {
        const file = new File([blob], `${plateText.replace(/\s+/g, '')}_demo.jpg`, { type: 'image/jpeg' });
        await processFile(file);
      } else {
        setLoading(false);
        setError('Could not generate demo sample image.');
      }
    } catch (err: any) {
      setError(err.message || 'Demo load failed');
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 lg:space-y-12 max-w-7xl mx-auto animate-fade-in">
      {/* ── Top Banner / Mode Controls (Vengeance UI) ── */}
      <SpotlightCard className="p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8 shadow-2xl rounded-2xl bg-gradient-to-b from-zinc-900/80 via-zinc-900/60 to-zinc-950/90 border border-white/[0.09]">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 mb-1">
            <Badge variant="accent" dot>
              AI VISION INGESTION
            </Badge>
            <span className="text-xs font-mono text-zinc-400">
              YOLOv8 + Deep OCR Engine
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-3 tracking-tight">
            <Sparkles className="w-6 h-6 text-teal-400" />
            <span>Live Intelligent ANPR Scanner</span>
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-2xl leading-relaxed">
            Ingest vehicle photographs, live webcam streams, or dashcam video clips with automated 19-stage neural pipeline processing.
          </p>
        </div>

        {/* Mode Selector Pill */}
        <div className="flex items-center gap-2 p-1.5 bg-zinc-950/90 rounded-2xl border border-white/[0.09] shadow-inner shrink-0">
          <Button
            variant={mode === 'image' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => switchMode('image')}
            icon={<Upload className="w-3.5 h-3.5" />}
            className="px-4 py-2 font-medium"
          >
            Image File
          </Button>
          <Button
            variant={mode === 'webcam' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => switchMode('webcam')}
            icon={<Camera className="w-3.5 h-3.5" />}
            className="px-4 py-2 font-medium"
          >
            Webcam
          </Button>
          <Button
            variant={mode === 'video' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => switchMode('video')}
            icon={<Video className="w-3.5 h-3.5" />}
            className="px-4 py-2 font-medium"
          >
            Video
          </Button>
        </div>
      </SpotlightCard>

      {/* ── Main Grid: Ingestion Chassis (Left) + Result Panel (Right) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Left Column: Input Stream / Dropzone */}
        <div className="lg:col-span-7 space-y-6 sm:space-y-8">
          <SpotlightCard className="p-8 sm:p-10 lg:p-12 relative overflow-hidden min-h-[500px] flex flex-col justify-center items-center rounded-2xl shadow-2xl bg-gradient-to-b from-zinc-900/80 via-zinc-900/60 to-zinc-950/90 border border-white/[0.09]">
            {/* Mode: Image Upload Dropzone */}
            {mode === 'image' && (
              <div
                className="w-full flex-1 flex flex-col items-center justify-center p-12 sm:p-16 border-2 border-dashed border-white/[0.14] hover:border-teal-400/60 rounded-2xl transition-all cursor-pointer bg-gradient-to-b from-zinc-950/40 via-zinc-950/70 to-zinc-950/95 group text-center space-y-6 shadow-inner"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) processFile(file);
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileSelect}
                />

                {previewUrl ? (
                  <div className="space-y-4 w-full flex flex-col items-center">
                    <div className="relative rounded-xl overflow-hidden max-h-72 border border-white/[0.1] shadow-2xl">
                      <img src={previewUrl} alt="Vehicle Preview" className="max-h-72 object-contain" />
                      {loading && (
                        <div className="absolute inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
                          <CarLoader loading={loading} />
                        </div>
                      )}
                      {currentResult?.bounding_box && !loading && (
                        <div className="absolute top-2 left-2 px-2.5 py-1 rounded-md bg-zinc-950/90 border border-teal-500/50 text-[10px] font-mono text-teal-300 backdrop-blur-md shadow-lg flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
                          <span>YOLO ROI [{currentResult.bounding_box.xmin}, {currentResult.bounding_box.ymin}, {currentResult.bounding_box.xmax}, {currentResult.bounding_box.ymax}]</span>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400">
                      Click or drop another image to replace
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4 max-w-sm flex flex-col items-center">
                    <div className="w-16 h-16 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 group-hover:scale-105 transition-transform">
                      <Upload className="w-7 h-7" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-white mb-1">
                        Drop vehicle image here or browse
                      </h2>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Supports high-resolution JPEG, PNG, and WebP vehicle captures with automatic contrast equalization.
                      </p>
                    </div>
                    <RadialGlowButton variant="glass" size="sm" icon={<Upload className="w-3.5 h-3.5" />}>
                      Select Image File
                    </RadialGlowButton>
                  </div>
                )}
              </div>
            )}

            {/* Mode: Webcam Live Camera */}
            {mode === 'webcam' && (
              <div className="w-full flex flex-col items-center space-y-4">
                <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-white/[0.1] shadow-2xl">
                  <video
                    ref={videoRef}
                    className="w-full h-full object-cover"
                    autoPlay
                    playsInline
                    muted
                  />

                  {/* Viewfinder Reticle */}
                  {webcamActive && (
                    <div className="absolute inset-8 border border-white/20 rounded-xl pointer-events-none flex flex-col justify-between p-3">
                      <div className="flex justify-between">
                        <span className="w-4 h-4 border-t-2 border-l-2 border-teal-400" />
                        <span className="w-4 h-4 border-t-2 border-r-2 border-teal-400" />
                      </div>
                      <div className="flex justify-between">
                        <span className="w-4 h-4 border-b-2 border-l-2 border-teal-400" />
                        <span className="w-4 h-4 border-b-2 border-r-2 border-teal-400" />
                      </div>
                    </div>
                  )}

                  {/* Laser Scan Line */}
                  {autoScan && (
                    <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-teal-400 to-transparent shadow-[0_0_12px_rgba(45,212,191,0.8)] animate-scan-beam pointer-events-none" />
                  )}
                </div>

                {/* Webcam Controls */}
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {!webcamActive ? (
                    <RadialGlowButton variant="accent" size="sm" onClick={startWebcam} icon={<Camera className="w-4 h-4" />}>
                      Initialize Camera Stream
                    </RadialGlowButton>
                  ) : (
                    <>
                      <RadialGlowButton
                        variant="accent"
                        size="sm"
                        onClick={captureWebcamFrame}
                        disabled={loading}
                        icon={<Zap className="w-4 h-4 text-teal-300" />}
                      >
                        Capture &amp; Recognize
                      </RadialGlowButton>
                      <Button
                        variant={autoScan ? 'danger' : 'secondary'}
                        size="sm"
                        onClick={toggleAutoScan}
                        icon={<RefreshCw className={`w-3.5 h-3.5 ${autoScan ? 'animate-spin' : ''}`} />}
                      >
                        {autoScan ? 'Stop Auto-Scan' : 'Continuous Auto-Scan (2.5s)'}
                      </Button>
                      <Button variant="secondary" size="sm" onClick={stopWebcam}>
                        Stop Camera
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Mode: Video File */}
            {mode === 'video' && (
              <div className="w-full min-h-[320px] border-2 border-dashed border-white/[0.12] rounded-2xl p-8 flex flex-col items-center justify-center text-center bg-zinc-950/40">
                <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-4">
                  <Video className="w-7 h-7" />
                </div>
                <h2 className="text-base font-bold text-white mb-1">
                  Upload Traffic or Dashcam Video
                </h2>
                <p className="text-xs text-zinc-400 max-w-sm mb-5 leading-relaxed">
                  Extracts and tracks vehicle license plates across video frame intervals with temporal majority consensus.
                </p>
                <input
                  type="file"
                  accept="video/mp4,video/avi,video/mov,video/webm"
                  className="hidden"
                  id="videoInput"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      setLoading(true);
                      setError(null);
                      const res = await api.recognizeVideo(f, 15);
                      if (res.recognitions && res.recognitions.length > 0) {
                        onRecognitionComplete(res.recognitions[0]);
                      } else {
                        setError('Video analyzed, but no valid license plates were detected.');
                      }
                    } catch (err: any) {
                      setError(err.message || 'Video processing failed');
                    } finally {
                      setLoading(false);
                    }
                  }}
                />
                <RadialGlowButton
                  variant="accent"
                  size="sm"
                  disabled={loading}
                  onClick={() => document.getElementById('videoInput')?.click()}
                  icon={<Video className="w-3.5 h-3.5 text-teal-300" />}
                >
                  {loading ? 'Analyzing Video...' : 'Select Video File (.mp4, .avi)'}
                </RadialGlowButton>
              </div>
            )}
          </SpotlightCard>

          {/* Quick Benchmark Test Presets Bar */}
          <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center justify-between gap-4 p-6 sm:p-7 rounded-2xl bg-gradient-to-r from-zinc-900/80 via-zinc-900/50 to-zinc-950/90 border border-white/[0.08] shadow-2xl backdrop-blur-md">
            <span className="text-xs sm:text-sm font-semibold text-zinc-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-400" />
              Quick Test Dataset Presets:
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => loadDemoSample('MH')}
                disabled={loading}
                className="px-3 py-1.5 font-mono text-xs border border-white/[0.08] hover:border-teal-500/40 hover:bg-zinc-850 transition-all shadow-sm"
              >
                MH SUV
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => loadDemoSample('KL')}
                disabled={loading}
                className="px-3 py-1.5 font-mono text-xs border border-white/[0.08] hover:border-teal-500/40 hover:bg-zinc-850 transition-all shadow-sm"
              >
                KL Car
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => loadDemoSample('KA')}
                disabled={loading}
                className="px-3 py-1.5 font-mono text-xs border border-white/[0.08] hover:border-teal-500/40 hover:bg-zinc-850 transition-all shadow-sm"
              >
                KA Sedan
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => loadDemoSample('HR')}
                disabled={loading}
                className="px-3 py-1.5 font-mono text-xs border border-white/[0.08] hover:border-teal-500/40 hover:bg-zinc-850 transition-all shadow-sm"
              >
                HR Car
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => loadDemoSample('RJ')}
                disabled={loading}
                className="px-3 py-1.5 font-mono text-xs border border-white/[0.08] hover:border-teal-500/40 hover:bg-zinc-850 transition-all shadow-sm"
              >
                RJ Sedan
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => loadDemoSample('TN')}
                disabled={loading}
                className="px-3 py-1.5 font-mono text-xs border border-white/[0.08] hover:border-teal-500/40 hover:bg-zinc-850 transition-all shadow-sm"
              >
                TN Wagon
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => loadDemoSample('RANDOM')}
                disabled={loading}
                icon={<Shuffle className="w-3.5 h-3.5" />}
                className="px-3.5 py-1.5 text-xs font-semibold shadow-md"
              >
                Random Sample
              </Button>
            </div>
          </div>

          {error && (
            <div className="p-5 rounded-2xl bg-rose-950/40 border border-rose-500/30 text-xs sm:text-sm text-rose-300 flex items-center gap-3 shadow-xl">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Right Column: Real-Time Recognition Results Card (Vengeance UI) */}
        <div className="lg:col-span-5 space-y-6 sm:space-y-8">
          {currentResult ? (
            <GlowBorderCard glowColor="teal" interactive className="min-h-[500px] shadow-2xl">
              <div className="p-8 sm:p-10 h-full flex flex-col justify-between space-y-8">
                <div className="space-y-7 animate-fade-in">
                  {/* Result Header */}
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-5">
                    <div>
                      <span className="text-[10px] font-mono tracking-widest text-zinc-400 uppercase font-semibold">
                        INSPECTION RESULT
                      </span>
                      <div className="flex items-center gap-2.5 mt-1.5">
                        <Badge
                          variant={
                            currentResult.processing_status === 'SUCCESS'
                              ? 'success'
                              : currentResult.processing_status === 'LOW_CONFIDENCE'
                                ? 'warning'
                                : 'error'
                          }
                          dot
                        >
                          {currentResult.processing_status}
                        </Badge>
                        <span className="text-xs font-mono text-zinc-400 flex items-center gap-1.5 bg-zinc-900/80 px-2.5 py-1 rounded-lg border border-white/[0.06]">
                          <Clock className="w-3.5 h-3.5 text-teal-400" />
                          {currentResult.processing_duration_ms} ms
                        </span>
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onOpenPipeline(currentResult)}
                      icon={<Layers className="w-3.5 h-3.5" />}
                      className="text-xs px-3.5 py-1.5"
                    >
                      Inspect Stages ({currentResult.pipeline_stages?.length || 19})
                    </Button>
                  </div>

                  {/* Number Plate High-Visibility Realistic Badge */}
                  <div className="text-center py-6 px-6 bg-gradient-to-b from-zinc-950 via-zinc-950/90 to-black rounded-2xl border border-white/[0.1] shadow-2xl space-y-3">
                    <div className={`${(() => {
                      const morth = currentResult.morth_classification || currentResult.validation?.morth_classification;
                      if (!morth) return 'plate-badge';
                      switch (morth.vehicle_class) {
                        case 'COMMERCIAL': return 'plate-badge plate-badge-yellow';
                        case 'PRIVATE_EV': return 'plate-badge plate-badge-green';
                        case 'COMMERCIAL_EV': return 'plate-badge plate-badge-green-comm';
                        case 'RENTAL': return 'plate-badge plate-badge-black';
                        case 'MILITARY': return 'plate-badge plate-badge-military';
                        case 'DIPLOMATIC': return 'plate-badge plate-badge-diplomatic';
                        case 'TEMPORARY': return 'plate-badge plate-badge-temp';
                        default: return 'plate-badge';
                      }
                    })()} text-2xl sm:text-3xl shadow-2xl tracking-wider`}>
                      {currentResult.validation?.standard_formatted ||
                        (currentResult.plate_text_normalized && currentResult.plate_text_normalized !== 'None'
                          ? currentResult.plate_text_normalized
                          : (currentResult.plate_number && currentResult.plate_number !== 'None')
                            ? currentResult.plate_number
                            : 'NO PLATE DETECTED')}
                    </div>
                    {currentResult.plate_text_raw && currentResult.plate_text_raw !== 'None' && currentResult.plate_text_raw !== currentResult.plate_text_normalized && (
                      <p className="text-[11px] text-zinc-400 font-mono pt-1">
                        Raw OCR Read: <span className="text-white font-bold">{currentResult.plate_text_raw}</span> (Resolved via Confusion Matrix)
                      </p>
                    )}

                    {/* MoRTH Vehicle Classification & HSRP Badges */}
                    {(() => {
                      const morth = currentResult.morth_classification || currentResult.validation?.morth_classification;
                      if (!morth) return null;
                      return (
                        <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                          <span
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-sm"
                            style={{
                              backgroundColor: `${morth.bg_color_hex}15`,
                              borderColor: `${morth.bg_color_hex}40`,
                              color: morth.bg_color_hex === '#F8FAFC' || morth.bg_color_hex === '#FFFFFF' ? '#e2e8f0' : morth.bg_color_hex,
                            }}
                          >
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: morth.bg_color_hex }} />
                            <span>{morth.vehicle_class_name}</span>
                          </span>

                          {(morth.hsrp_detected || currentResult.is_hsrp) && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-950/60 border border-sky-500/40 text-sky-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                              HSRP Verified [IND]
                            </span>
                          )}

                          {morth.is_commercial && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-950/60 border border-amber-600/40 text-amber-400">
                              Commercial Tolling
                            </span>
                          )}

                          {morth.is_ev && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950/60 border border-emerald-600/40 text-emerald-400">
                              Zero Emissions (EV)
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Extracted Plate Crops (YOLOv8 ROI + CLAHE Enhanced) */}
                  {(currentResult.plate_crop_url || currentResult.enhanced_plate_url) && (
                    <div className="p-5 rounded-2xl bg-zinc-950/90 border border-white/[0.08] space-y-3.5 shadow-xl">
                      <div className="flex items-center justify-between text-xs font-semibold text-zinc-300">
                        <span className="flex items-center gap-2">
                          <Layers className="w-3.5 h-3.5 text-teal-400" />
                          <span>Extracted Plate Matrix (Visual Evidence)</span>
                        </span>
                        <Badge variant="accent">
                          {currentResult.detector_confidence ? `${Math.round(currentResult.detector_confidence * 100)}% Conf` : 'Detected'}
                        </Badge>
                      </div>

                      <div className={`grid ${currentResult.brand?.logo_crop_url ? 'grid-cols-3' : 'grid-cols-2'} gap-3 pt-1`}>
                        {currentResult.plate_crop_url && (
                          <div className="space-y-1.5 text-center">
                            <span className="text-[10px] font-mono text-zinc-400 block uppercase">
                              Rectified Crop
                            </span>
                            <div className="h-20 rounded-xl overflow-hidden bg-black/80 border border-white/[0.1] flex items-center justify-center p-1.5 shadow-inner">
                              <img
                                src={api.getImageUrl(currentResult.plate_crop_url)}
                                alt="Plate Crop"
                                className="max-h-full max-w-full object-contain"
                              />
                            </div>
                          </div>
                        )}
                        {currentResult.enhanced_plate_url && (
                          <div className="space-y-1.5 text-center">
                            <span className="text-[10px] font-mono text-zinc-400 block uppercase">
                              CLAHE Enhanced
                            </span>
                            <div className="h-20 rounded-xl overflow-hidden bg-black/80 border border-white/[0.1] flex items-center justify-center p-1.5 shadow-inner">
                              <img
                                src={api.getImageUrl(currentResult.enhanced_plate_url)}
                                alt="Enhanced Plate"
                                className="max-h-full max-w-full object-contain"
                              />
                            </div>
                          </div>
                        )}
                        {currentResult.brand?.logo_crop_url && (
                          <div className="space-y-1.5 text-center">
                            <span className="text-[10px] font-mono text-cyan-400 block uppercase flex items-center justify-center gap-1">
                              <Sparkles className="w-2.5 h-2.5" />
                              Emblem ROI
                            </span>
                            <div className="h-20 rounded-xl overflow-hidden bg-black/80 border border-cyan-500/20 flex items-center justify-center p-1.5 shadow-inner relative group">
                              <img
                                src={api.getImageUrl(currentResult.brand.logo_crop_url)}
                                alt="Emblem ROI"
                                className="max-h-full max-w-full object-contain"
                              />
                              <div className="absolute inset-0 bg-cyan-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] text-cyan-300 font-mono">
                                Grille Zone
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* AI Vehicle Body Classification & Dual-AI Parallel Telemetry */}
                  {(() => {
                    const vCls = currentResult.vehicle_classification || currentResult.extra_metadata?.vehicle_classification;
                    const pMetrics = currentResult.extra_metadata?.parallel_inference;
                    if (!vCls && !pMetrics) return null;

                    return (
                      <div className="p-5 rounded-2xl bg-zinc-950/90 border border-white/[0.08] space-y-4 shadow-xl">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-zinc-300 flex items-center gap-2">
                            {vCls?.class_name?.toLowerCase() === 'truck' ? (
                              <Truck className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <Car className="w-4 h-4 text-cyan-400" />
                            )}
                            <span>AI Vehicle Body Classification</span>
                          </span>
                          {vCls?.confidence && (
                            <Badge variant="accent">
                              {Math.round(vCls.confidence * 100)}% Match
                            </Badge>
                          )}
                        </div>

                        {/* Visual Brand & Emblem Recognition (Option 2) */}
                        {(() => {
                          const brand = currentResult.brand || currentResult.extra_metadata?.brand;
                          if (!brand) return null;

                          return (
                            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-between gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                                    Visual Brand Emblem
                                  </span>
                                  {brand.is_logo_detected ? (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950/60 border border-emerald-500/30 text-emerald-400">
                                      Verified Make
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-amber-950/60 border border-amber-500/30 text-amber-400">
                                      Logo Obscured
                                    </span>
                                  )}
                                </div>
                                <div className="text-sm font-bold text-white tracking-wide">
                                  {brand.brand_name}
                                </div>
                                {brand.notes && (
                                  <p className="text-[10px] text-zinc-400">
                                    {brand.notes}
                                  </p>
                                )}
                              </div>
                              {brand.brand_confidence > 0 && (
                                <div className="text-right shrink-0">
                                  <div className="text-xs font-mono font-bold text-teal-400">
                                    {Math.round(brand.brand_confidence * 100)}%
                                  </div>
                                  <div className="text-[9px] text-zinc-500 uppercase font-mono">Confidence</div>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {vCls && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                              <div>
                                <div className="text-sm font-bold text-white tracking-wide">
                                  {vCls.display_name || vCls.class_name}
                                </div>
                                <div className="text-[11px] text-zinc-400">
                                  Predicted Body: <span className="text-cyan-300 font-mono font-medium">{vCls.class_name}</span>
                                </div>
                              </div>
                              {vCls.inference_time_ms && (
                                <span className="text-[11px] font-mono text-zinc-400">
                                  {vCls.inference_time_ms} ms
                                </span>
                              )}
                            </div>

                            {/* Class Confidence Distribution Bar */}
                            {vCls.all_scores && Object.keys(vCls.all_scores).length > 0 && (
                              <div className="space-y-1.5 pt-1">
                                <div className="flex justify-between text-[10px] font-mono text-zinc-400">
                                  <span>Class Confidence Distribution</span>
                                  <span>YOLOv8 Nano Classifier</span>
                                </div>
                                <div className="grid grid-cols-4 gap-1.5">
                                  {Object.entries(vCls.all_scores).map(([label, score]) => {
                                    const isTop = label.toLowerCase() === vCls.class_name.toLowerCase();
                                    return (
                                      <div
                                        key={label}
                                        className={`p-2 rounded-lg text-center transition-all ${isTop
                                            ? 'bg-cyan-950/50 border border-cyan-500/40 text-cyan-200 shadow-sm'
                                            : 'bg-white/[0.02] border border-white/[0.05] text-zinc-400'
                                          }`}
                                      >
                                        <div className="text-[10px] font-medium truncate capitalize">{label}</div>
                                        <div className={`text-xs font-mono font-bold ${isTop ? 'text-cyan-400' : 'text-zinc-300'}`}>
                                          {Math.round((score as number) * 100)}%
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Dual-AI Parallel Telemetry Badge */}
                        {pMetrics && pMetrics.parallel_execution && (
                          <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-zinc-400">
                            <span className="flex items-center gap-1.5 text-teal-300 font-medium">
                              <Zap className="w-3.5 h-3.5 text-teal-400" />
                              Parallel Dual-Model (Plate + Body)
                            </span>
                            <div className="flex items-center gap-2">
                              {pMetrics.pytorch_threads && (
                                <span className="inline-flex items-center gap-1 text-[10px] text-zinc-400 bg-white/[0.03] px-1.5 py-0.5 rounded border border-white/[0.05]">
                                  <Cpu className="w-3 h-3 text-cyan-400" />
                                  {pMetrics.pytorch_threads}T {pMetrics.device?.toUpperCase() || 'CPU'}
                                </span>
                              )}
                              <span className="font-mono text-zinc-300 flex items-center gap-1.5">
                                <span>{pMetrics.wall_time_ms} ms</span>
                                {pMetrics.time_saved_ms > 0 && (
                                  <span className="text-emerald-400 text-[10px] px-1.5 py-0.5 rounded bg-emerald-950/50 border border-emerald-500/30">
                                    saved {pMetrics.time_saved_ms}ms
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Confidence Metrics Bar */}
                  <div className="p-6 sm:p-7 rounded-2xl bg-zinc-950/80 border border-white/[0.08] space-y-4 shadow-xl">
                    <ConfidenceMeter
                      confidence={currentResult.overall_confidence ?? currentResult.confidence ?? 0}
                      label="Overall System Confidence"
                      size="md"
                    />

                    <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/[0.06] text-xs">
                      <div className="p-3 rounded-xl bg-zinc-900/40 border border-white/[0.04]">
                        <span className="text-zinc-400 text-[11px] block mb-0.5">Detector Conf</span>
                        <p className="font-mono font-bold text-white text-sm">
                          {(((currentResult.detector_confidence ?? 0)) * 100).toFixed(1)}%
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-zinc-900/40 border border-white/[0.04]">
                        <span className="text-zinc-400 text-[11px] block mb-0.5">OCR Conf</span>
                        <p className="font-mono font-bold text-white text-sm">
                          {(((currentResult.ocr_confidence ?? 0)) * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Indian Registration Syntax Breakdown */}
                  {currentResult.validation && (
                    <div className="p-6 sm:p-7 rounded-2xl bg-zinc-950/80 border border-white/[0.08] space-y-4 shadow-xl">
                      <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-white">
                        <span className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-emerald-400" />
                          <span>MoRTH Registration Validation</span>
                        </span>
                        <span className="text-[11px] font-mono text-zinc-400 font-normal">
                          {currentResult.validation.format_type === 'BHARAT' ? 'Bharat (BH) Series' :
                            currentResult.validation.format_type === 'MILITARY' ? 'Armed Forces (MoD)' :
                              currentResult.validation.format_type === 'DIPLOMATIC' ? 'Diplomatic Corps' :
                                'Standard MoRTH 1989'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3.5 text-xs pt-1">
                        <div className="p-3 rounded-xl bg-zinc-900/40 border border-white/[0.04]">
                          <span className="text-[11px] text-zinc-400 block mb-0.5">State / Territory</span>
                          <p className="font-semibold text-white truncate">{currentResult.validation.state_name || 'Unidentified'}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-zinc-900/40 border border-white/[0.04]">
                          <span className="text-[11px] text-zinc-400 block mb-0.5">
                            {currentResult.validation.format_type === 'BHARAT' ? 'Registration Year' : 'RTO District Code'}
                          </span>
                          <p className="font-mono font-bold text-teal-400">{currentResult.validation.rto_code || 'N/A'}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-zinc-900/40 border border-white/[0.04]">
                          <span className="text-[11px] text-zinc-400 block mb-0.5">Vehicle Series</span>
                          <p className="font-mono font-bold text-white">{currentResult.validation.series || 'N/A'}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-zinc-900/40 border border-white/[0.04]">
                          <span className="text-[11px] text-zinc-400 block mb-0.5">Unique Number (4-Digit)</span>
                          <p className="font-mono font-bold text-white">
                            {currentResult.validation.padded_number || currentResult.validation.vehicle_number || 'N/A'}
                            {currentResult.validation.padded_number && currentResult.validation.vehicle_number && currentResult.validation.padded_number !== currentResult.validation.vehicle_number && (
                              <span className="text-[10px] text-teal-400 block font-normal">(MoRTH 4-Digit Padded)</span>
                            )}
                          </p>
                        </div>
                      </div>

                      {/* MoRTH Key Use Case & Tolling Notice */}
                      {(currentResult.morth_classification?.key_use_case || currentResult.validation.morth_classification?.key_use_case) && (
                        <div className="p-3 rounded-xl bg-teal-950/20 border border-teal-800/30 text-xs">
                          <span className="text-[10px] text-teal-400 font-mono uppercase block font-semibold mb-0.5">Statutory Use Case & Tolling Category</span>
                          <p className="text-zinc-300 text-xs">
                            {(currentResult.morth_classification || currentResult.validation.morth_classification)?.key_use_case}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-5 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
                  <span>Standard: Indian MoRTH 1989</span>
                  <span className="text-teal-400 font-mono font-semibold">19-Stage CV</span>
                </div>
              </div>
            </GlowBorderCard>
          ) : (
            <SpotlightCard className="p-8 sm:p-10 min-h-[500px] flex flex-col justify-between rounded-2xl shadow-2xl bg-gradient-to-b from-zinc-900/80 via-zinc-900/60 to-zinc-950/90 border border-white/[0.09]">
              <div className="flex-1 flex flex-col items-center justify-center text-center p-10 sm:p-14 space-y-6">
                <div className="w-18 h-18 rounded-3xl bg-zinc-900/90 border border-white/[0.08] flex items-center justify-center text-zinc-500 shadow-2xl">
                  <Car className="w-8 h-8 text-teal-400/80" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-lg font-bold text-white tracking-tight">
                    No Recognition Result Yet
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-400 max-w-sm leading-relaxed">
                    Upload a vehicle photo, start the camera feed, or click a quick demo sample above to view instant neural extraction.
                  </p>
                </div>
              </div>

              <div className="pt-5 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
                <span>Standard: Indian MoRTH 1989</span>
                <span className="text-teal-400 font-mono font-semibold">19-Stage CV</span>
              </div>
            </SpotlightCard>
          )}
        </div>
      </div>

      {/* ── 19-Stage Verification & Validation Suite ── */}
      <div className="pt-10 sm:pt-14 mt-10 sm:mt-14 border-t border-white/[0.08] space-y-8 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
              <span className="text-[11px] font-mono tracking-widest text-teal-400 uppercase font-semibold">
                In-Depth Telemetry &amp; Statutory Validation
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              19-Stage Computer Vision Verification Suite
            </h2>
          </div>
          <p className="text-xs text-zinc-400 max-w-md leading-relaxed">
            Examine the exact mathematical transformations applied to this frame, from Laplacian blur variance to 4-point homography and MoRTH 1989 regex auditing.
          </p>
        </div>

        <NineteenStageValidation
          recognition={currentResult}
          plateText={currentResult?.plate_text_normalized || currentResult?.plate_number || (previewUrl ? 'MH 12 DE 1433' : 'DL 01 AB 1234')}
          onOpenDetailedVisualizer={() => {
            if (currentResult) onOpenPipeline(currentResult);
          }}
        />
      </div>
    </div>
  );
};

export default ScannerView;
