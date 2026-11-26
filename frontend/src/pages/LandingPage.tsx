import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Camera,
  Zap,
  Shield,
  CheckCircle2,
  Sparkles,
  Cpu,
  Layers,
  Activity,
  Check,
  ChevronRight,
  Car,
  FileCheck,
  Eye,
  FileText,
  Play,
  Pause,
  Volume2,
  VolumeX,
} from 'lucide-react';

/* ─────────────────────────────────────────────────────────────
   Spotlight Card Component
   ───────────────────────────────────────────────────────────── */
interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  glowColor?: string;
}

function SpotlightCard({
  children,
  className = '',
  glowColor = 'rgba(13, 148, 136, 0.16)',
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative overflow-hidden rounded-2xl border border-white/[0.08] bg-zinc-900/40 backdrop-blur-xl p-6 md:p-8 transition-all duration-300 hover:border-white/[0.15] hover:bg-zinc-900/60 ${className}`}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-500 ease-out"
        style={{
          opacity: isHovered ? 1 : 0,
          background: `radial-gradient(450px circle at ${mousePos.x}px ${mousePos.y}px, ${glowColor}, transparent 65%)`,
        }}
      />
      <div className="relative z-10 h-full flex flex-col">{children}</div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Interactive Simulation Presets
   ───────────────────────────────────────────────────────────── */
interface VehiclePreset {
  id: string;
  name: string;
  category: string;
  plateNumber: string;
  plateType: 'normal' | 'yellow' | 'green';
  state: string;
  rto: string;
  confidence: number;
  latencyMs: number;
  vehicleType: string;
  compliance: string;
}

const VEHICLE_PRESETS: VehiclePreset[] = [
  {
    id: 'sedan',
    name: 'Private Car',
    category: 'Sedan · White Plate',
    plateNumber: 'KA 03 MN 7821',
    plateType: 'normal',
    state: 'Karnataka',
    rto: 'KA-03 (Indiranagar / East Bangalore)',
    confidence: 99.4,
    latencyMs: 114,
    vehicleType: 'Non-Transport (Light Motor Vehicle)',
    compliance: 'Standard MoRTH 1989 Compliant',
  },
  {
    id: 'taxi',
    name: 'Commercial Taxi',
    category: 'Cab · Yellow Plate',
    plateNumber: 'MH 01 AB 9042',
    plateType: 'yellow',
    state: 'Maharashtra',
    rto: 'MH-01 (Mumbai South Tardeo)',
    confidence: 98.9,
    latencyMs: 128,
    vehicleType: 'Commercial Transport (Public Service)',
    compliance: 'Commercial Permit Verified',
  },
  {
    id: 'ev',
    name: 'Electric Vehicle',
    category: 'EV · Green Plate',
    plateNumber: 'DL 1C EV 5519',
    plateType: 'green',
    state: 'Delhi (NCT)',
    rto: 'DL-01 (Mall Road North Delhi)',
    confidence: 99.2,
    latencyMs: 108,
    vehicleType: 'Zero-Emission Electric Vehicle',
    compliance: 'Green Mobility HSRP Compliant',
  },
  {
    id: 'bike',
    name: 'Two-Wheeler',
    category: 'Motorcycle · Compact Plate',
    plateNumber: 'TS 09 ED 3410',
    plateType: 'normal',
    state: 'Telangana',
    rto: 'TS-09 (Hyderabad Central / Khairatabad)',
    confidence: 98.6,
    latencyMs: 122,
    vehicleType: 'Motorcycle / Scooter (Two-Wheeler)',
    compliance: 'Standard MoRTH 1989 Compliant',
  },
];

const SAMPLE_STATES = [
  { code: 'DL', name: 'Delhi' },
  { code: 'MH', name: 'Maharashtra' },
  { code: 'KA', name: 'Karnataka' },
  { code: 'TN', name: 'Tamil Nadu' },
  { code: 'UP', name: 'Uttar Pradesh' },
  { code: 'TS', name: 'Telangana' },
  { code: 'GJ', name: 'Gujarat' },
  { code: 'WB', name: 'West Bengal' },
  { code: 'RJ', name: 'Rajasthan' },
  { code: 'KL', name: 'Kerala' },
  { code: 'HR', name: 'Haryana' },
  { code: 'PB', name: 'Punjab' },
];

import type { Variants } from 'framer-motion';

/* ─────────────────────────────────────────────────────────────
   Stagger animation variants
   ───────────────────────────────────────────────────────────── */
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.7, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

const staggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.12, delayChildren: 0.15 },
  },
};

/* ═════════════════════════════════════════════════════════════
   Landing Page Component — Immersive 3D Edition
   ═════════════════════════════════════════════════════════════ */
export function LandingPage() {
  const navigate = useNavigate();
  const [activePreset, setActivePreset] = useState<VehiclePreset>(VEHICLE_PRESETS[0]);
  const [isSimulating, setIsSimulating] = useState(false);

  // Hero background video state & controls
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(true);
  const [isVideoMuted, setIsVideoMuted] = useState(true);

  const toggleVideoPlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsVideoPlaying(true);
    } else {
      videoRef.current.pause();
      setIsVideoPlaying(false);
    }
  };

  const toggleVideoMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsVideoMuted(videoRef.current.muted);
  };

  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.defaultMuted = true;
      videoRef.current.muted = true;
      videoRef.current.play().catch(() => {});
    }
  }, []);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.5], [1, 0.95]);

  const handleSelectPreset = (preset: VehiclePreset) => {
    if (preset.id === activePreset.id) return;
    setIsSimulating(true);
    setTimeout(() => {
      setActivePreset(preset);
      setIsSimulating(false);
    }, 250);
  };

  return (
    <div className="relative w-full max-w-full overflow-x-clip bg-bg-primary text-text-primary selection:bg-teal-500/30 selection:text-teal-200">

      {/* ═══════════════════════════════════════════════════════
         1. HERO SECTION — Immersive 3D Scene + Video Background
         ═══════════════════════════════════════════════════════ */}
      <motion.section
        ref={heroRef}
        style={{ opacity: heroOpacity, scale: heroScale }}
        className="relative z-10 min-h-screen flex flex-col items-center justify-center w-full overflow-hidden pt-12 pb-24"
      >
        {/* Background Video Stream Layer */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <video
            ref={videoRef}
            src="/hero-video.mp4"
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover opacity-60 scale-105 filter brightness-[1.08] contrast-[1.18]"
          />

          {/* Vignette & cinematic contrast gradients */}
          <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/70 via-zinc-950/35 to-zinc-950" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(13,148,136,0.18)_0%,transparent_65%)]" />
        </div>

        {/* Floating HUD Video Control Badge */}
        <div className="absolute bottom-6 right-6 z-20 hidden sm:flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-zinc-950/80 border border-white/10 backdrop-blur-md text-xs text-zinc-300 shadow-2xl">
          <span className="relative flex h-2 w-2">
            <span className={`absolute inline-flex h-full w-full rounded-full ${isVideoPlaying ? 'bg-emerald-400 animate-ping opacity-75' : 'bg-zinc-500'}`} />
            <span className={`relative inline-flex rounded-full h-2 w-2 ${isVideoPlaying ? 'bg-emerald-500' : 'bg-zinc-400'}`} />
          </span>
          <span className="font-mono text-[10px] tracking-wider text-teal-300 uppercase font-semibold">
            ANPR Stream Active · HWY-09
          </span>
          <div className="h-3 w-px bg-white/10 mx-0.5" />
          <button
            onClick={toggleVideoPlay}
            className="p-1 rounded-md hover:bg-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
            title={isVideoPlaying ? 'Pause background video' : 'Play background video'}
          >
            {isVideoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={toggleVideoMute}
            className="p-1 rounded-md hover:bg-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
            title={isVideoMuted ? 'Unmute audio' : 'Mute audio'}
          >
            {isVideoMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Content Container */}
        <div className="relative z-10 text-center px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto flex flex-col items-center">
          {/* Pill Badge */}
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-teal-500/30 bg-teal-500/10 backdrop-blur-xl mb-6 hover:border-teal-400/50 transition-all cursor-default shadow-lg shadow-teal-950/40"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-400" />
            </span>
            <span className="text-xs font-mono font-bold tracking-wider text-teal-300 uppercase">
              YOLOv8 + EasyOCR · Sub-150ms MoRTH Validation
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-teal-400" />
          </motion.div>

          {/* Master Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="text-4xl sm:text-6xl lg:text-7xl xl:text-8xl font-black tracking-tight leading-[1.04] text-white"
          >
            Automated Number Plate{' '}
            <br className="hidden sm:block" />
            <span className="bg-gradient-to-r from-teal-300 via-emerald-300 to-cyan-300 bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(45,212,191,0.3)]">
              Neural Intelligence.
            </span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.7 }}
            className="mt-5 sm:mt-6 text-sm sm:text-base lg:text-lg text-zinc-300 max-w-2xl mx-auto font-normal leading-relaxed"
          >
            Transform raw vehicle imagery, 4K traffic video, and live RTSP camera feeds into
            structured Indian registration records with 19-stage mathematical pipeline validation.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65, duration: 0.7 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-4"
          >
            <button
              onClick={() => navigate('/recognize')}
              className="group relative inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-gradient-to-r from-teal-500 via-teal-600 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-white font-bold text-sm shadow-xl shadow-teal-950/60 hover:shadow-teal-500/30 transition-all duration-300 cursor-pointer active:scale-95"
            >
              <span>Launch Vision Scanner</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-teal-400/30 to-emerald-400/30 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 -z-10" />
            </button>

            <button
              onClick={() => navigate('/live')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-zinc-900/80 hover:bg-zinc-800/90 border border-white/[0.12] hover:border-teal-500/40 text-zinc-200 hover:text-white font-semibold text-sm backdrop-blur-md transition-all duration-300 cursor-pointer active:scale-95 shadow-lg"
            >
              <Camera className="w-4 h-4 text-teal-400" />
              <span>Connect Live Feed</span>
            </button>

            <button
              onClick={() => navigate('/pipeline-visualizer')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-white/[0.15] text-zinc-300 hover:text-white font-semibold text-sm backdrop-blur-md transition-all duration-300 cursor-pointer active:scale-95"
            >
              <Layers className="w-4 h-4 text-emerald-400" />
              <span>19-Stage CV</span>
            </button>
          </motion.div>
        </div>
      </motion.section>

      {/* ═══════════════════════════════════════════════════════
         2. STATS STRIP
         ═══════════════════════════════════════════════════════ */}
      <section className="relative z-10 w-full border-y border-white/[0.06] bg-zinc-950/60 backdrop-blur-xl">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.5 }}
          className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 md:grid-cols-4 gap-8"
        >
          {[
            { value: '138', unit: 'ms', label: 'Average Ingestion Latency', color: 'text-white' },
            { value: '99.2', unit: '%', label: 'Character Recognition Accuracy', color: 'text-teal-400' },
            { value: '36', unit: '', label: 'Indian States & UTs Supported', color: 'text-white' },
            { value: '3', unit: ' Modes', label: 'Photo · Video MP4 · Live RTSP', color: 'text-emerald-400' },
          ].map((stat, i) => (
            <motion.div key={stat.label} variants={fadeUp} custom={i} className="text-center md:text-left">
              <div className={`text-3xl sm:text-4xl lg:text-5xl font-extrabold font-mono tracking-tight ${stat.color}`}>
                {stat.value}
                <span className={`text-xl sm:text-2xl font-sans ${stat.color === 'text-white' ? 'text-teal-400' : 'text-white'}`}>
                  {stat.unit}
                </span>
              </div>
              <div className="text-xs text-zinc-400 mt-1.5 font-medium">{stat.label}</div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ═══════════════════════════════════════════════════════
         3. INTERACTIVE PLAYGROUND
         ═══════════════════════════════════════════════════════ */}
      <section className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          variants={staggerContainer}
          className="text-center max-w-3xl mx-auto mb-14"
        >
          <motion.div variants={fadeUp} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 text-xs font-semibold mb-4 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Interactive Demonstration
          </motion.div>
          <motion.h2 variants={fadeUp} custom={1} className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            See instant plate recognition
          </motion.h2>
          <motion.p variants={fadeUp} custom={2} className="mt-4 text-base text-zinc-400 max-w-xl mx-auto">
            Select a vehicle category to see how PlateVision analyzes Indian license plates and extracts structured data in real time.
          </motion.p>
        </motion.div>

        {/* Preset Tabs */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
          {VEHICLE_PRESETS.map((preset) => {
            const isSelected = preset.id === activePreset.id;
            return (
              <button
                key={preset.id}
                onClick={() => handleSelectPreset(preset)}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-medium transition-all duration-300 cursor-pointer ${isSelected
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40 shadow-lg shadow-teal-950/50'
                  : 'bg-white/[0.03] text-zinc-400 border border-white/[0.06] hover:bg-white/[0.06] hover:text-zinc-200'
                  }`}
              >
                <Car className={`w-4 h-4 ${isSelected ? 'text-teal-400' : 'text-zinc-500'}`} />
                <span>{preset.name}</span>
              </button>
            );
          })}
        </div>

        {/* Simulation Display Card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="max-w-4xl mx-auto rounded-3xl border border-white/[0.1] bg-gradient-to-b from-zinc-900/50 to-zinc-950/70 p-6 sm:p-10 backdrop-blur-2xl shadow-2xl shadow-black/50 relative overflow-hidden"
        >
          {/* Loading flare */}
          {isSimulating && (
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-20 flex items-center justify-center transition-opacity">
              <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-900 border border-white/10 text-teal-300 text-xs font-mono animate-pulse">
                <Activity className="w-4 h-4 animate-spin" />
                <span>Running YOLOv8 + OCR Pipeline...</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left: Plate */}
            <div className="lg:col-span-6 flex flex-col items-center justify-center p-6 sm:p-8 rounded-2xl bg-zinc-950/60 border border-white/[0.06] text-center">
              <span className="text-xs uppercase tracking-widest text-zinc-400 mb-4 font-mono font-medium">
                Detected Plate Standard
              </span>
              <div className="py-3">
                <div
                  className={`plate-badge text-xl sm:text-2xl ${activePreset.plateType === 'yellow'
                    ? 'plate-badge-yellow'
                    : activePreset.plateType === 'green'
                      ? 'plate-badge-green'
                      : ''
                    }`}
                >
                  {activePreset.plateNumber}
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-zinc-400">
                <CheckCircle2 className="w-4 h-4 text-teal-400" />
                <span>{activePreset.compliance}</span>
              </div>
            </div>

            {/* Right: Data */}
            <div className="lg:col-span-6 space-y-4">
              {[
                { label: 'State / Territory', value: activePreset.state },
                { label: 'RTO Jurisdiction', value: activePreset.rto },
                { label: 'Classification', value: activePreset.vehicleType },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                  <span className="text-xs font-medium text-zinc-400">{item.label}</span>
                  <span className="text-xs sm:text-sm font-medium text-zinc-200 text-right max-w-[60%]">
                    {item.value}
                  </span>
                </div>
              ))}

              <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                <span className="text-xs font-medium text-zinc-400">Confidence Score</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all duration-500 rounded-full"
                      style={{ width: `${activePreset.confidence}%` }}
                    />
                  </div>
                  <span className="text-xs font-mono font-bold text-teal-400">{activePreset.confidence}%</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-medium text-zinc-400">Processing Latency</span>
                <span className="text-xs font-mono text-emerald-400 font-bold bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40">
                  {activePreset.latencyMs} ms
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="text-xs text-zinc-400">
              Want to run this on your own vehicle images or live CCTV?
            </span>
            <button
              onClick={() => navigate('/recognize')}
              className="inline-flex items-center gap-2 text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors cursor-pointer"
            >
              <span>Test With Your Own File</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      </section>

      {/* ═══════════════════════════════════════════════════════
         4. BENTO GRID — KEY ADVANTAGES
         ═══════════════════════════════════════════════════════ */}
      <section className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          variants={staggerContainer}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <motion.div variants={fadeUp} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 text-xs font-semibold mb-4 uppercase tracking-wider">
            <Zap className="w-3.5 h-3.5" />
            Key Advantages
          </motion.div>
          <motion.h2 variants={fadeUp} custom={1} className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            Engineered for real-world execution
          </motion.h2>
          <motion.p variants={fadeUp} custom={2} className="mt-4 text-base text-zinc-400 max-w-xl mx-auto">
            No convoluted setup or proprietary hardware locks. Designed specifically for
            Indian vehicle density, varied plates, and real-time demands.
          </motion.p>
        </motion.div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          className="grid grid-cols-1 md:grid-cols-12 gap-5"
        >
          {/* Card 1: Sub-150ms Speed */}
          <motion.div variants={fadeUp} className="md:col-span-8">
            <SpotlightCard className="h-full flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 mb-5">
                  <Zap className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Sub-150ms Real-Time Inference</h3>
                <p className="text-sm text-zinc-400 leading-relaxed max-w-xl">
                  Capable of processing high-resolution video streams frame-by-frame with zero backlog.
                  Vehicles at 120 km/h are detected, straightened, and read before leaving the camera frame.
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-white/[0.08] space-y-3">
                <div className="text-xs font-medium text-zinc-400">Latency Benchmark Comparison</div>
                <div className="space-y-2.5">
                  {[
                    { label: 'Manual Guard Verification', time: '~8,000 ms', width: '100%', color: 'bg-zinc-600' },
                    { label: 'Legacy OCR Engine', time: '~1,800 ms', width: '45%', color: 'bg-amber-500/80' },
                    { label: 'PlateVision Deep Pipeline', time: '138 ms (Instant)', width: '8%', color: 'bg-gradient-to-r from-teal-400 to-emerald-400', bold: true },
                  ].map((bar) => (
                    <div key={bar.label}>
                      <div className={`flex justify-between text-[11px] mb-1 ${bar.bold ? 'font-semibold text-teal-400' : 'text-zinc-400'}`}>
                        <span>{bar.label}</span>
                        <span>{bar.time}</span>
                      </div>
                      <div className={`w-full ${bar.bold ? 'h-2' : 'h-1.5'} rounded-full bg-zinc-800 overflow-hidden`}>
                        <div className={`h-full ${bar.color} rounded-full ${bar.bold ? 'animate-pulse' : ''}`} style={{ width: bar.width }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </SpotlightCard>
          </motion.div>

          {/* Card 2: 36 States */}
          <motion.div variants={fadeUp} custom={1} className="md:col-span-4">
            <SpotlightCard className="h-full flex flex-col justify-between" glowColor="rgba(6, 182, 212, 0.14)">
              <div>
                <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-5">
                  <Shield className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">All 36 States & UTs</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Native dictionary mapping covers every state code from Jammu to Kerala,
                  including Central Military and Diplomatic series.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-1.5">
                {SAMPLE_STATES.map((st) => (
                  <span key={st.code} className="px-2 py-1 rounded bg-zinc-800/60 border border-white/[0.06] text-[11px] font-mono text-zinc-300">
                    {st.code}
                  </span>
                ))}
                <span className="px-2 py-1 rounded bg-teal-950/40 border border-teal-800/30 text-[11px] font-mono text-teal-300">
                  +24 more
                </span>
              </div>
            </SpotlightCard>
          </motion.div>

          {/* Card 3: All-Weather */}
          <motion.div variants={fadeUp} custom={2} className="md:col-span-4">
            <SpotlightCard className="h-full flex flex-col justify-between" glowColor="rgba(16, 185, 129, 0.14)">
              <div>
                <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-5">
                  <Eye className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">All-Weather & High Glare</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Perspective transforms correct severe angular distortion up to 45°, while
                  adaptive filtering cuts through night headlights, rain, and dirty plates.
                </p>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-2 pt-4 border-t border-white/[0.08] text-xs text-zinc-300">
                {['Rain & Mist Filter', 'Low-Light HDR', '45° Skew Rectification', 'HSRP Hologram Check'].map((feat) => (
                  <div key={feat} className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </motion.div>

          {/* Card 4: REST API */}
          <motion.div variants={fadeUp} custom={3} className="md:col-span-8">
            <SpotlightCard className="h-full flex flex-col justify-between" glowColor="rgba(59, 130, 246, 0.14)">
              <div>
                <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-5">
                  <Cpu className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Instant Barrier, Toll & Parking Integration</h3>
                <p className="text-sm text-zinc-400 leading-relaxed max-w-xl">
                  Deploy PlateVision as a standalone microservice or integrate with existing
                  smart boom barriers, security turnstiles, or billing databases via REST endpoints.
                </p>
              </div>
              <div className="mt-6 p-4 rounded-xl bg-black/50 border border-white/[0.08] font-mono text-xs text-zinc-300 overflow-x-auto">
                <div className="text-zinc-500 mb-1.5">// JSON REST Response Payload</div>
                <div className="text-teal-400">{'{'}</div>
                <div className="pl-4">
                  <span className="text-zinc-400">"plate":</span> <span className="text-emerald-300">"KA03MN7821"</span>,
                </div>
                <div className="pl-4">
                  <span className="text-zinc-400">"state":</span> <span className="text-emerald-300">"Karnataka"</span>,
                </div>
                <div className="pl-4">
                  <span className="text-zinc-400">"confidence":</span> <span className="text-cyan-300">0.994</span>,
                </div>
                <div className="pl-4">
                  <span className="text-zinc-400">"access_granted":</span> <span className="text-teal-400">true</span>,
                </div>
                <div className="pl-4">
                  <span className="text-zinc-400">"latency_ms":</span> <span className="text-cyan-300">114</span>
                </div>
                <div className="text-teal-400">{'}'}</div>
              </div>
            </SpotlightCard>
          </motion.div>
        </motion.div>
      </section>

      {/* ═══════════════════════════════════════════════════════
         5. HOW IT WORKS — 3 Steps
         ═══════════════════════════════════════════════════════ */}
      <section className="relative z-10 w-full border-y border-white/[0.06] bg-zinc-950/40 py-24 lg:py-32">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="text-center max-w-2xl mx-auto mb-16"
          >
            <motion.h2 variants={fadeUp} className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
              How PlateVision works
            </motion.h2>
            <motion.p variants={fadeUp} custom={1} className="mt-4 text-base text-zinc-400">
              Three streamlined steps from raw camera stream to verified vehicle insight.
            </motion.p>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {[
              { step: '01', icon: Camera, color: 'teal', title: 'Ingest & Stream', desc: 'Upload vehicle snapshots, drop recorded dashcam MP4 videos, or connect direct RTSP / WebRTC camera streams.' },
              { step: '02', icon: Layers, color: 'cyan', title: 'Locate & Rectify', desc: 'Deep neural networks isolate the license plate polygon and apply homography transforms to straighten tilted perspectives.' },
              { step: '03', icon: FileCheck, color: 'emerald', title: 'Read & Verify', desc: 'High-precision character OCR extracts the registration string, cross-checks against state RTO schemas, and stores queryable history.' },
            ].map((item, i) => (
              <motion.div
                key={item.step}
                variants={fadeUp}
                custom={i}
                className="group relative rounded-2xl border border-white/[0.08] bg-zinc-900/30 backdrop-blur-md p-8 hover:border-white/[0.15] hover:bg-zinc-900/50 transition-all duration-300"
              >
                <div className="text-5xl font-extrabold font-mono text-zinc-800 group-hover:text-zinc-700 select-none mb-4 transition-colors">
                  {item.step}
                </div>
                <div className={`w-11 h-11 rounded-xl bg-${item.color}-500/10 border border-${item.color}-500/20 flex items-center justify-center text-${item.color}-400 mb-5`}>
                  <item.icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{item.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════
         6. CLOSING CTA BANNER
         ═══════════════════════════════════════════════════════ */}
      <section className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="relative rounded-3xl border border-white/[0.12] bg-gradient-to-b from-zinc-900 via-zinc-900/90 to-zinc-950 p-10 sm:p-16 text-center overflow-hidden shadow-2xl"
        >
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{ contain: 'paint' }}
          >
            <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-teal-500/15 blur-3xl rounded-full" />
          </div>

          <div className="relative z-10 max-w-2xl mx-auto space-y-6">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Ready to scan your first plate?
            </h2>
            <p className="text-base text-zinc-400 leading-relaxed">
              Upload any vehicle photo or video file and view extracted plate numbers,
              state classification, and confidence ratings in milliseconds.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
              <button
                onClick={() => navigate('/recognize')}
                className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-semibold text-sm shadow-2xl shadow-teal-900/40 transition-all cursor-pointer"
              >
                <span>Start Free Recognition</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-zinc-800/80 hover:bg-zinc-700/80 border border-white/[0.1] text-zinc-200 font-medium text-sm transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4 text-teal-400" />
                <span>Explore Dashboard</span>
              </button>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
