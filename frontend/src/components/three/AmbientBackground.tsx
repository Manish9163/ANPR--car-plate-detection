import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { ParticleField } from './ParticleField';


export function AmbientBackground() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none">
      <Canvas
        camera={{ position: [0, 0, 8], fov: 50 }}
        gl={{ antialias: false, alpha: true }}
        style={{ background: 'transparent' }}
        dpr={[1, 1]}
      >
        <Suspense fallback={null}>
          <ParticleField count={300} color="#0d9488" size={0.008} spread={25} speed={0.03} />
          <ParticleField count={100} color="#06b6d4" size={0.006} spread={20} speed={0.02} />
        </Suspense>
      </Canvas>
    </div>
  );
}
