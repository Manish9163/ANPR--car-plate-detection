import { useState, Suspense } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Canvas } from '@react-three/fiber';
import { ScanLine, Mail, Lock, Zap } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ParticleField } from '@/components/three/ParticleField';
import { api } from '@/services/api';

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('username', email);
      formData.append('password', password);
      const data = await api.login(formData);
      api.setSavedUser(data.user);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role: 'admin' | 'operator') => {
    if (role === 'admin') {
      setEmail('admin@platevision.ai');
      setPassword('AdminPassword@123');
    } else {
      setEmail('operator@platevision.ai');
      setPassword('OperatorPassword@123');
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex relative overflow-hidden">
      {/* ── Left: Brand Panel with 3D particles ── */}
      <div className="hidden lg:flex flex-col justify-between w-[45%] bg-bg-surface/50 border-r border-white/[0.06] p-10 relative overflow-hidden">
        {/* 3D Particle Background */}
        <div className="absolute inset-0 z-0">
          <Canvas camera={{ position: [0, 0, 6], fov: 50 }} gl={{ alpha: true }} dpr={[1, 1]}>
            <Suspense fallback={null}>
              <ParticleField count={200} color="#0d9488" size={0.01} spread={15} speed={0.04} />
              <ParticleField count={80} color="#06b6d4" size={0.008} spread={12} speed={0.03} />
            </Suspense>
          </Canvas>
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-2.5 mb-16">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-teal-900/30">
              <ScanLine className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-base font-bold text-text-primary tracking-tight">PlateVision</span>
          </div>

          <h1 className="text-3xl font-bold text-text-primary leading-tight mb-4">
            Intelligent plate
            <br />recognition system
          </h1>
          <p className="text-sm text-text-secondary max-w-md leading-relaxed">
            Computer vision pipeline with YOLOv8 detection, multi-tier OCR,
            and Indian registration validation. Authenticate to access the full platform.
          </p>
        </div>

        {/* Status card */}
        <div className="relative z-10 mt-12 p-6 border border-white/[0.08] rounded-2xl bg-zinc-950/60 backdrop-blur-xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-2 h-2 rounded-full bg-success animate-pulse-dot" />
            <span className="text-xs font-mono text-text-muted">System online</span>
          </div>
          <div className="space-y-2.5">
            {[
              { label: 'Detection model', value: 'YOLOv8 + Contour' },
              { label: 'OCR engine', value: 'EasyOCR + Classical' },
              { label: 'Authentication', value: 'Argon2id + JWT' },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between text-xs">
                <span className="text-text-muted">{row.label}</span>
                <span className="font-mono text-text-secondary">{row.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right: Login Form ── */}
      <div className="flex-1 flex items-center justify-center p-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-sm"
        >
          {/* Mobile logo */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-teal-900/30">
              <ScanLine className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-base font-bold text-text-primary tracking-tight">PlateVision</span>
          </div>

          <h2 className="text-2xl font-bold text-text-primary mb-1">Sign in</h2>
          <p className="text-sm text-text-muted mb-6">
            Enter your credentials to access the platform.
          </p>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-3 rounded-xl bg-error-muted border border-error/20 text-sm text-error"
            >
              {error}
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email"
              type="email"
              required
              placeholder="user@platevision.ai"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              icon={<Mail className="w-4 h-4" />}
            />
            <Input
              label="Password"
              type="password"
              required
              placeholder="••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              icon={<Lock className="w-4 h-4" />}
            />

            <Button type="submit" className="w-full" loading={loading}>
              {loading ? 'Authenticating...' : 'Sign in'}
            </Button>
          </form>

          <p className="text-sm text-text-muted text-center mt-5">
            Don't have an account?{' '}
            <Link to="/register" className="text-accent hover:text-accent-hover transition-colors">
              Create one
            </Link>
          </p>

          {/* Demo credentials */}
          <div className="mt-8 pt-6 border-t border-white/[0.06]">
            <div className="flex items-center gap-1.5 text-xs text-text-muted mb-3">
              <Zap className="w-3 h-3 text-warning" />
              <span className="font-medium">Quick demo access</span>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" className="flex-1" onClick={() => fillDemo('admin')}>
                Admin
              </Button>
              <Button variant="ghost" size="sm" className="flex-1" onClick={() => fillDemo('operator')}>
                Operator
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
