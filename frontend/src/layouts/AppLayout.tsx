import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  ScanLine,
  Video,
  Webcam,
  Clock,
  BarChart3,
  Users,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Shield,
} from 'lucide-react';

import { Badge } from '@/components/ui';
import { AmbientBackground } from '@/components/three/AmbientBackground';
import { api } from '@/services/api';
import type { User } from '@/types';

const NAV_ITEMS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
  { to: '/recognize', icon: ScanLine, label: 'Recognize' },
  { to: '/live', icon: Webcam, label: 'Live' },
  { to: '/video', icon: Video, label: 'Video' },
  { to: '/history', icon: Clock, label: 'History' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
];

const ADMIN_ITEMS = [
  { to: '/admin/users', icon: Users, label: 'Users' },
];

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<User | null>(api.getSavedUser());
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (api.getSavedUser()) {
      api.getMe().then((u) => {
        setUser(u);
        api.setSavedUser(u);
      }).catch(() => {
        api.removeToken();
        setUser(null);
      });
    }
  }, []);

  const handleLogout = () => {
    api.removeToken();
    setUser(null);
    navigate('/');
  };

  const isAdmin = user?.role === 'ADMIN';

  return (
    <div className="flex h-screen overflow-hidden bg-zinc-950 text-zinc-100 selection:bg-teal-500/30 selection:text-teal-200">
      {/* Ambient 3D particle background // change soon*/}
      <AmbientBackground />

      {/* ── Desktop Sidebar — Glassmorphic ── */}
      <aside
        className={`
          hidden lg:flex flex-col border-r border-white/[0.06] 
          bg-zinc-950/60 backdrop-blur-2xl
          transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] shrink-0
          relative z-10
          ${collapsed ? 'w-[72px]' : 'w-[240px]'}
        `}
      >
        {/* Brand Header */}
        <div className={`h-16 flex items-center border-b border-white/[0.06] px-4 ${collapsed ? 'justify-center' : 'gap-3'}`}>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shrink-0 shadow-lg shadow-teal-900/40 border border-teal-400/20">
            <ScanLine className="w-4.5 h-4.5 text-white" strokeWidth={2.5} />
          </div>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex flex-col"
            >
              <span className="text-sm font-extrabold text-white tracking-tight leading-none">
                PlateVision
              </span>
              <span className="text-[10px] font-mono text-teal-400 mt-0.5 tracking-wider uppercase font-semibold">
                Neural Platform
              </span>
            </motion.div>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 py-4 px-2.5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `
                group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold
                transition-all duration-300 relative overflow-hidden
                ${isActive
                  ? 'bg-teal-500/15 text-teal-300 border border-teal-500/25 shadow-md shadow-teal-950/40'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                }
                ${collapsed ? 'justify-center px-0' : ''}
              `}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}

          {isAdmin && (
            <>
              <div className={`pt-4 pb-1.5 ${collapsed ? 'px-0' : 'px-3.5'}`}>
                {!collapsed && (
                  <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-widest">
                    Administration
                  </span>
                )}
                {collapsed && <div className="border-t border-white/[0.06]" />}
              </div>
              {ADMIN_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `
                    flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold
                    transition-all duration-300
                    ${isActive
                      ? 'bg-teal-500/15 text-teal-300 border border-teal-500/25 shadow-md shadow-teal-950/40'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                    }
                    ${collapsed ? 'justify-center px-0' : ''}
                  `}
                  title={collapsed ? item.label : undefined}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              ))}
            </>
          )}
        </nav>

        {/* Bottom Section */}
        <div className="border-t border-white/[0.06] p-3 space-y-1.5">
          {user && !collapsed && (
            <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500/30 to-emerald-500/30 border border-teal-500/30 flex items-center justify-center shrink-0">
                  <Shield className="w-3.5 h-3.5 text-teal-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-white truncate">{user.username}</p>
                  <p className="text-[10px] font-mono text-zinc-400">{user.role}</p>
                </div>
              </div>
            </div>
          )}

          <button
            onClick={() => navigate('/settings')}
            className={`flex items-center gap-3 w-full px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/[0.04] transition-all duration-200 cursor-pointer ${collapsed ? 'justify-center px-0' : ''}`}
            title="Settings"
          >
            <Settings className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Settings</span>}
          </button>

          {user && (
            <button
              onClick={handleLogout}
              className={`flex items-center gap-3 w-full px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all duration-200 cursor-pointer ${collapsed ? 'justify-center px-0' : ''}`}
              title="Sign out"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Sign out</span>}
            </button>
          )}

          {/* Collapse Toggle */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="flex items-center justify-center w-full py-1.5 text-zinc-600 hover:text-zinc-400 transition-colors cursor-pointer"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </aside>

      {/* ── Mobile Bottom Navigation ── */}
      <div className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-zinc-950/90 backdrop-blur-2xl border-t border-white/[0.06]">
        <nav className="flex items-center justify-around py-2 px-3">
          {NAV_ITEMS.slice(0, 5).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `
                flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl text-[10px] font-medium
                transition-colors
                ${isActive ? 'text-teal-300 bg-teal-500/10' : 'text-zinc-400'}
              `}
            >
              <item.icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          ))}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex flex-col items-center gap-1 py-1 px-2.5 text-[10px] font-medium text-zinc-400 cursor-pointer"
          >
            <Menu className="w-4 h-4" />
            <span>More</span>
          </button>
        </nav>
      </div>

      {/* ── Mobile Drawer ── */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="absolute right-0 top-0 bottom-0 w-72 bg-zinc-950/95 backdrop-blur-2xl border-l border-white/[0.06] p-5 space-y-3"
            >
              <div className="flex items-center justify-between mb-4 border-b border-white/[0.06] pb-3">
                <span className="text-sm font-bold text-white">Navigation</span>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {[...NAV_ITEMS, ...(isAdmin ? ADMIN_ITEMS : [])].map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) => `
                    flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold
                    transition-colors
                    ${isActive ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30' : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'}
                  `}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              ))}

              {user && (
                <div className="pt-4 mt-4 border-t border-white/[0.06]">
                  <div className="flex items-center gap-2 px-3 py-2">
                    <Shield className="w-4 h-4 text-teal-400" />
                    <span className="text-xs font-semibold text-white">{user.username}</span>
                    <Badge variant="accent">{user.role}</Badge>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 w-full px-3.5 py-2.5 rounded-xl text-xs font-medium text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer mt-2"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ── Main Content Area ── */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative z-10">
        {/* Top Header Bar */}
        <header className="h-14 shrink-0 border-b border-white/[0.06] bg-zinc-950/50 backdrop-blur-2xl px-6 lg:px-10 flex items-center justify-between z-20">
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-mono text-zinc-600 uppercase tracking-widest hidden sm:inline">
              PLATEVISION OS
            </span>
            <span className="text-zinc-800 hidden sm:inline">/</span>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[10px] font-mono font-bold text-teal-400/80 tracking-wider">
                CORE PIPELINE ONLINE
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs font-mono text-zinc-400">
              <span className="text-zinc-500">Standard:</span>
              <span className="text-zinc-300 font-semibold">MoRTH 1989</span>
              <span className="w-1 h-1 rounded-full bg-zinc-700" />
              <span className="text-teal-400 font-bold">19-Stage CV</span>
            </div>

            {user && (
              <div className="flex items-center gap-2.5 px-3 py-1 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-teal-500/40 to-emerald-500/40 border border-teal-500/40 flex items-center justify-center text-teal-300 text-xs font-bold font-mono">
                  {user.username.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-semibold text-zinc-200 hidden sm:inline">
                  {user.username}
                </span>
                <Badge variant="accent" className="text-[10px] py-0 px-1.5">{user.role}</Badge>
              </div>
            )}
          </div>
        </header>

        {/* Viewport */}
        <main className="flex-1 overflow-y-auto pb-28 lg:pb-16 pt-6 sm:pt-8 lg:pt-10 px-6 sm:px-8 lg:px-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <Outlet context={{ user, setUser }} />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
