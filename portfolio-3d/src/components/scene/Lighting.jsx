import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { THEME } from '../../data/content';

// ─── SCENE LIGHTING ───────────────────────────────────────────
// Edit light colors and intensity values here
export function SceneLighting({ phase }) {
  const fillRef   = useRef();
  const pcbRef    = useRef();
  const arm1Ref   = useRef();
  const arm2Ref   = useRef();
  const sensor1Ref = useRef();
  const sensor2Ref = useRef();

  const isLit    = !['dark'].includes(phase);
  const fullyLit = phase === 'explore';

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (fillRef.current)    fillRef.current.intensity   = isLit ? 0.5 + Math.sin(t * 0.4) * 0.05 : 0.02;
    if (pcbRef.current)     pcbRef.current.intensity    = isLit ? 1.2 + Math.sin(t * 1.8) * 0.2  : 0;
    if (arm1Ref.current)    arm1Ref.current.intensity   = fullyLit ? 0.9 + Math.sin(t * 2.1) * 0.15 : 0;
    if (arm2Ref.current)    arm2Ref.current.intensity   = fullyLit ? 0.9 + Math.sin(t * 1.6) * 0.12 : 0;
    if (sensor1Ref.current) sensor1Ref.current.intensity = fullyLit ? 0.8 + Math.sin(t*2.4)*0.1 : 0;
    if (sensor2Ref.current) sensor2Ref.current.intensity = fullyLit ? 0.7 + Math.sin(t*1.9)*0.12 : 0;
  });

  return (
    <>
      {/* Near-black ambient */}
      <ambientLight intensity={isLit ? 0.06 : 0.01} color="#071409" />

      {/* Key fill — cool blue-white overhead */}
      <directionalLight
        ref={fillRef}
        position={[6, 20, 12]}
        color="#c8e8ff"
        intensity={0.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={60}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />

      {/* Rim light — blue-purple from back */}
      <directionalLight
        position={[-10, 12, -16]}
        color="#2233ff"
        intensity={fullyLit ? 0.5 : 0.1}
      />

      {/* PCB board under-glow — cyan point light */}
      <pointLight
        ref={pcbRef}
        position={[0, -0.5, 0]}
        color={THEME.accent}
        intensity={1.2}
        distance={18}
        decay={2}
      />

      {/* Robotic arm accent */}
      <pointLight ref={arm1Ref}    position={[8,  3,  1]}  color="#00ffaa" intensity={0.9} distance={7} decay={2} />
      {/* Sensor module accent */}
      <pointLight ref={arm2Ref}    position={[-8, 3,  1]}  color="#00ccff" intensity={0.9} distance={7} decay={2} />
      {/* Education accent */}
      <pointLight ref={sensor1Ref} position={[0,  3,  8]}  color="#6644ff" intensity={0.8} distance={7} decay={2} />
      {/* Contact accent */}
      <pointLight ref={sensor2Ref} position={[0,  3, -8]}  color="#00ffaa" intensity={0.7} distance={7} decay={2} />

      {/* Warm orange for depth/drama */}
      <pointLight position={[12, 4, -10]} color="#ff6600" intensity={fullyLit ? 0.3 : 0} distance={14} decay={2} />

      {/* Dark atmospheric fog */}
      <fog attach="fog" args={['#000810', 22, 60]} />
    </>
  );
}
