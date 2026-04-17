import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { THEME } from '../../data/content';

// ============================================================
// SCENE LIGHTING — edit colors/intensity values here
// ============================================================
export function SceneLighting({ phase }) {
  const fillRef = useRef();
  const rimRef = useRef();
  const accentRef = useRef();

  const isLit = ['traces', 'board', 'reveal', 'name', 'subtitle', 'bootline', 'explore'].includes(phase);
  const fullyLit = phase === 'explore';

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    // Subtle fill light pulsing
    if (fillRef.current) {
      fillRef.current.intensity = isLit
        ? (fullyLit ? 0.4 : 0.2) + Math.sin(t * 0.5) * 0.05
        : 0.02;
    }
    if (rimRef.current) {
      rimRef.current.intensity = fullyLit ? 0.6 : isLit ? 0.3 : 0;
    }
    if (accentRef.current) {
      accentRef.current.intensity = isLit ? 0.8 + Math.sin(t * 1.5) * 0.1 : 0;
    }
  });

  return (
    <>
      {/* Ambient — very dark base */}
      <ambientLight intensity={isLit ? 0.08 : 0.01} color="#0a1a10" />

      {/* Main fill from above — cool key light */}
      <directionalLight
        ref={fillRef}
        position={[5, 18, 10]}
        color="#b0e8ff"
        intensity={0.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={50}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
      />

      {/* Rim / back light — warm contrast */}
      <directionalLight
        ref={rimRef}
        position={[-8, 10, -12]}
        color="#2244ff"
        intensity={0.6}
      />

      {/* PCB accent — green-cyan underfill */}
      <pointLight
        ref={accentRef}
        position={[0, -0.3, 0]}
        color={THEME.accent}
        intensity={0.8}
        distance={14}
        decay={2}
      />

      {/* Module accent lights */}
      <pointLight position={[7, 2, 0]}   color="#00ffaa" intensity={fullyLit ? 0.6 : 0} distance={5} decay={2} />
      <pointLight position={[-7, 2, 0]}  color="#00ccff" intensity={fullyLit ? 0.6 : 0} distance={5} decay={2} />
      <pointLight position={[0, 2, 7]}   color="#6644ff" intensity={fullyLit ? 0.5 : 0} distance={5} decay={2} />
      <pointLight position={[0, 2, -7]}  color="#00ffaa" intensity={fullyLit ? 0.5 : 0} distance={5} decay={2} />

      {/* Fog atmosphere */}
      <fog attach="fog" args={['#000810', 20, 55]} />
    </>
  );
}
