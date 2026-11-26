import { useRef, useMemo, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';


export function HoloGrid() {
  const gridRef = useRef<THREE.Group>(null!);
  const scanLineRef = useRef<THREE.Mesh>(null!);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (gridRef.current) {
      gridRef.current.rotation.x = -Math.PI / 2 + Math.sin(t * 0.15) * 0.02;
    }
    if (scanLineRef.current) {
      scanLineRef.current.position.z = Math.sin(t * 0.5) * 4;
      (scanLineRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.4 + Math.sin(t * 2) * 0.2;
    }
  });

  const gridLines = useMemo(() => {
    const lines: ReactNode[] = [];
    const gridSize = 10;
    const divisions = 20;
    const step = gridSize / divisions;

    for (let i = -divisions / 2; i <= divisions / 2; i++) {
      const pos = i * step;
      const opacity = 1 - Math.abs(i / (divisions / 2)) * 0.7;

      lines.push(
        <mesh key={`x-${i}`} position={[0, 0, pos]}>
          <boxGeometry args={[gridSize, 0.005, 0.005]} />
          <meshBasicMaterial color="#0d9488" transparent opacity={opacity * 0.25} />
        </mesh>
      );
      lines.push(
        <mesh key={`z-${i}`} position={[pos, 0, 0]}>
          <boxGeometry args={[0.005, 0.005, gridSize]} />
          <meshBasicMaterial color="#0d9488" transparent opacity={opacity * 0.25} />
        </mesh>
      );
    }
    return lines;
  }, []);

  return (
    <group ref={gridRef} position={[0, -2.5, 0]}>
      {gridLines}
      <mesh ref={scanLineRef} position={[0, 0.01, 0]}>
        <boxGeometry args={[10, 0.01, 0.08]} />
        <meshBasicMaterial color="#14b8a6" transparent opacity={0.5} />
      </mesh>
    </group>
  );
}
