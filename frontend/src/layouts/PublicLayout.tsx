import { Outlet, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ScanLine, ArrowRight } from 'lucide-react';

export function PublicLayout() {
  const location = useLocation();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

  return (
    <div className="min-h-screen flex flex-col bg-bg-primary text-text-primary w-full max-w-full overflow-x-clip">
      {/* ── Top Navbar — Floating Glassmorphic Island ── */}
      <header className="sticky top-0 z-[var(--z-sticky)] py-3 px-4 sm:px-6 lg:px-8 w-full pointer-events-none">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 pointer-events-auto px-5 py-2.5 rounded-full border border-white/[0.1] bg-zinc-950/70 backdrop-blur-2xl shadow-2xl shadow-black/80 transition-all hover:border-white/[0.16]">
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-teal-400 via-teal-500 to-emerald-600 flex items-center justify-center text-white shadow-lg shadow-teal-500/25 group-hover:scale-105 transition-transform">
              <ScanLine className="w-4 h-4" strokeWidth={2.5} />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-extrabold tracking-tight text-white group-hover:text-teal-300 transition-colors">
                PlateVision
              </span>
              <span className="text-[9px] font-mono tracking-widest text-teal-400/90 font-bold uppercase -mt-0.5">
                Neural ANPR
              </span>
            </div>
          </Link>

          {!isAuthPage && (
            <nav className="hidden md:flex items-center gap-1.5 lg:gap-2">
              <Link
                to="/recognize"
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-all"
              >
                Scanner Terminal
              </Link>
              <Link
                to="/live"
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-all flex items-center gap-1.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Camera
              </Link>
              <Link
                to="/video"
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-all"
              >
                Video ANPR
              </Link>
              <Link
                to="/pipeline-visualizer"
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-all"
              >
                19-Stage CV
              </Link>
              <Link
                to="/analytics"
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/[0.06] transition-all"
              >
                Telemetry
              </Link>
            </nav>
          )}

          <div className="flex items-center gap-3 shrink-0">
            {!isAuthPage && (
              <>
                <Link
                  to="/login"
                  className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors px-2 py-1 hidden sm:inline"
                >
                  Sign In
                </Link>
                <Link to="/recognize">
                  <button className="relative group inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 hover:to-emerald-500 text-white text-xs font-bold shadow-lg shadow-teal-950/60 hover:shadow-teal-500/30 transition-all active:scale-95 cursor-pointer">
                    <span>Launch Scanner</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </Link>
              </>
            )}
            {isAuthPage && (
              <Link
                to="/"
                className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
              >
                ← Back to Home
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* ── Content — Animated transitions ── */}
      <main className="flex-1 w-full max-w-full overflow-x-clip">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ── Footer ── */}
      {!isAuthPage && (
        <footer className="border-t border-white/[0.06] py-6 bg-zinc-950/50 backdrop-blur-xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-disabled">
            <div className="flex items-center gap-2">
              <ScanLine className="w-3 h-3 text-teal-400" />
              <span className="font-semibold text-text-muted">PlateVision</span>
              <span>—</span>
              <span>Automated Number Plate Recognition</span>
            </div>
            <span className="font-mono text-[0.6875rem]">Computer Vision & Image Processing</span>
          </div>
        </footer>
      )}
    </div>
  );
}
