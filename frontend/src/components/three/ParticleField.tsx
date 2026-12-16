import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface ParticleFieldProps {
  count?: number;
  color?: string;
  size?: number;
  spread?: number;
  speed?: number;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function ParticleField({
  count = 800,
  color = '#0d9488',
  size = 0.015,
  spread = 20,
  speed = 0.08,
}: ParticleFieldProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null!);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const rand = seededRandom(count * 31 + Math.round(spread * 17));
    const temp: { position: THREE.Vector3; velocity: THREE.Vector3; phase: number }[] = [];
    for (let i = 0; i < count; i++) {
      temp.push({
        position: new THREE.Vector3(
          (rand() - 0.5) * spread,
          (rand() - 0.5) * spread,
          (rand() - 0.5) * spread * 0.5
        ),
        velocity: new THREE.Vector3(
          (rand() - 0.5) * 0.002,
          (rand() - 0.5) * 0.002,
          (rand() - 0.5) * 0.001
        ),
        phase: rand() * Math.PI * 2,
      });
    }
    return temp;
  }, [count, spread]);

  useFrame((state) => {
    if (!meshRef.current) return;
    const time = state.clock.elapsedTime * speed;

    particles.forEach((particle, i) => {
      particle.position.add(particle.velocity);

      const floatY = Math.sin(time + particle.phase) * 0.005;
      const floatX = Math.cos(time * 0.7 + particle.phase) * 0.003;
      particle.position.y += floatY;
      particle.position.x += floatX;

      if (Math.abs(particle.position.x) > spread / 2) particle.position.x *= -0.98;
      if (Math.abs(particle.position.y) > spread / 2) particle.position.y *= -0.98;
      if (Math.abs(particle.position.z) > spread * 0.25) particle.position.z *= -0.98;

      dummy.position.copy(particle.position);
      const pulse = 0.6 + Math.sin(time * 2 + particle.phase) * 0.4;
      dummy.scale.setScalar(pulse);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[size, 6, 6]} />
      <meshBasicMaterial color={color} transparent opacity={0.6} />
    </instancedMesh>
  );
}
