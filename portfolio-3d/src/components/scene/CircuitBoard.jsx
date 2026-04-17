import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { THEME } from '../../data/content';

// PCB substrate — the main floor board
export function PCBSubstrate() {
  return (
    <group position={[0, -0.5, 0]}>
      {/* Main board */}
      <mesh receiveShadow rotation-x={-Math.PI / 2}>
        <planeGeometry args={[28, 20]} />
        <meshStandardMaterial
          color={THEME.pcbGreen}
          roughness={0.4}
          metalness={0.3}
        />
      </mesh>
      {/* Board edge bevel */}
      <mesh position={[0, -0.08, 0]}>
        <boxGeometry args={[28.2, 0.12, 20.2]} />
        <meshStandardMaterial color="#0d1f12" roughness={0.6} metalness={0.5} />
      </mesh>
      {/* Copper layer underneath */}
      <mesh position={[0, -0.14, 0]}>
        <boxGeometry args={[28, 0.06, 20]} />
        <meshStandardMaterial color="#b87333" roughness={0.3} metalness={0.8} />
      </mesh>
    </group>
  );
}

// A single glowing PCB trace segment
function TraceSegment({ start, end, width = 0.04, active = true, delay = 0 }) {
  const meshRef = useRef();
  const dir = new THREE.Vector3().subVectors(
    new THREE.Vector3(...end),
    new THREE.Vector3(...start)
  );
  const length = dir.length();
  const center = new THREE.Vector3(...start).add(dir.clone().multiplyScalar(0.5));
  const angle = Math.atan2(dir.x, dir.z);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = (clock.getElapsedTime() + delay) % 3;
    const intensity = active ? (0.8 + Math.sin(t * 2) * 0.2) * 2.5 : 0;
    meshRef.current.material.emissiveIntensity = intensity;
  });

  return (
    <mesh
      ref={meshRef}
      position={[center.x, center.y, center.z]}
      rotation-y={angle}
    >
      <boxGeometry args={[width, 0.015, length]} />
      <meshStandardMaterial
        color={THEME.accent}
        emissive={THEME.accent}
        emissiveIntensity={active ? 2 : 0}
        roughness={0.1}
        metalness={0.9}
        toneMapped={false}
      />
    </mesh>
  );
}

// Energy pulse bead that travels along a path
function EnergyPulse({ path, speed = 1.2, color = THEME.accent, size = 0.06 }) {
  const meshRef = useRef();
  const progressRef = useRef(Math.random());

  const curve = useMemo(() => {
    const pts = path.map(p => new THREE.Vector3(...p));
    return new THREE.CatmullRomCurve3(pts);
  }, [path]);

  useFrame((_, delta) => {
    progressRef.current = (progressRef.current + delta * speed * 0.12) % 1;
    const pos = curve.getPoint(progressRef.current);
    if (meshRef.current) {
      meshRef.current.position.copy(pos);
    }
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[size, 8, 8]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={4}
        toneMapped={false}
      />
    </mesh>
  );
}

// Main circuit traces layout
export function CircuitTraces({ active = true }) {
  // Each trace: [start, end] in world coords at y=0
  const traces = useMemo(() => [
    // From center outward — N/S/E/W spines
    { start: [0, 0, 0],   end: [6, 0, 0],   delay: 0 },
    { start: [0, 0, 0],   end: [-6, 0, 0],  delay: 0.3 },
    { start: [0, 0, 0],   end: [0, 0, 6],   delay: 0.6 },
    { start: [0, 0, 0],   end: [0, 0, -6],  delay: 0.9 },
    // Secondary branches
    { start: [6, 0, 0],   end: [6, 0, 3],   delay: 1.0 },
    { start: [6, 0, 0],   end: [6, 0, -3],  delay: 1.1 },
    { start: [-6, 0, 0],  end: [-6, 0, 3],  delay: 1.2 },
    { start: [-6, 0, 0],  end: [-6, 0, -3], delay: 1.3 },
    { start: [0, 0, 6],   end: [3, 0, 6],   delay: 1.4 },
    { start: [0, 0, 6],   end: [-3, 0, 6],  delay: 1.5 },
    { start: [0, 0, -6],  end: [3, 0, -6],  delay: 1.6 },
    { start: [0, 0, -6],  end: [-3, 0, -6], delay: 1.7 },
    // Diagonal connectors
    { start: [3, 0, 3],   end: [6, 0, 3],   delay: 2.0 },
    { start: [-3, 0, 3],  end: [-6, 0, 3],  delay: 2.1 },
    { start: [3, 0, -3],  end: [6, 0, -3],  delay: 2.2 },
    { start: [-3, 0, -3], end: [-6, 0, -3], delay: 2.3 },
    // Module connection traces
    { start: [6, 0, 0],   end: [8, 0, 0],   delay: 2.5 },
    { start: [-6, 0, 0],  end: [-8, 0, 0],  delay: 2.6 },
    { start: [0, 0, 6],   end: [0, 0, 8],   delay: 2.7 },
    { start: [0, 0, -6],  end: [0, 0, -8],  delay: 2.8 },
  ], []);

  // Energy pulse paths
  const pulsePaths = useMemo(() => [
    [[0,0,0],[3,0,0],[6,0,0],[6,0,3],[8,0,3]],
    [[0,0,0],[-3,0,0],[-6,0,0],[-6,0,-3],[-8,0,-3]],
    [[0,0,0],[0,0,3],[0,0,6],[3,0,6],[3,0,8]],
    [[0,0,0],[0,0,-3],[0,0,-6],[-3,0,-6],[-3,0,-8]],
    [[0,0,0],[3,0,0],[6,0,0],[6,0,-3],[8,0,-3]],
  ], []);

  return (
    <group position={[0, -0.48, 0]}>
      {traces.map((t, i) => (
        <TraceSegment key={i} {...t} active={active} />
      ))}
      {active && pulsePaths.map((path, i) => (
        <EnergyPulse
          key={i}
          path={path.map(([x, y, z]) => [x, 0.02, z])}
          speed={0.8 + i * 0.15}
          color={i % 2 === 0 ? THEME.accent : THEME.accentAlt}
        />
      ))}
    </group>
  );
}

// Microchip block component
export function Chip({ position, size = [1, 0.18, 0.7], color = '#1a2a1a', label }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.7} />
      </mesh>
      {/* Pin rows */}
      {[-1, 1].map((side) =>
        Array.from({ length: 6 }).map((_, i) => (
          <mesh
            key={`${side}-${i}`}
            position={[
              (i - 2.5) * (size[0] / 6),
              -size[1] / 2,
              (side * size[2]) / 2 - side * 0.04,
            ]}
          >
            <boxGeometry args={[0.04, 0.06, 0.08]} />
            <meshStandardMaterial color="#b87333" metalness={0.9} roughness={0.1} />
          </mesh>
        ))
      )}
    </group>
  );
}

// Capacitor cylinder
export function Capacitor({ position, height = 0.5, radius = 0.12 }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[radius, radius, height, 12]} />
        <meshStandardMaterial color="#1a3a5a" roughness={0.4} metalness={0.6} />
      </mesh>
      {/* Top stripe */}
      <mesh position={[0, height / 2 - 0.04, 0]}>
        <cylinderGeometry args={[radius + 0.005, radius + 0.005, 0.08, 12]} />
        <meshStandardMaterial color="#aaaaaa" roughness={0.2} metalness={0.8} />
      </mesh>
    </group>
  );
}

// LED indicator dot
export function LED({ position, color = '#00ff44', on = true, blinkSpeed = 0 }) {
  const meshRef = useRef();
  const offset = useMemo(() => Math.random() * Math.PI * 2, []);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();
    const blink = blinkSpeed > 0 ? (Math.sin(t * blinkSpeed + offset) > 0 ? 1 : 0.1) : 1;
    meshRef.current.material.emissiveIntensity = on ? blink * 3 : 0;
  });

  return (
    <mesh ref={meshRef} position={position}>
      <sphereGeometry args={[0.06, 8, 8]} />
      <meshStandardMaterial
        color={on ? color : '#333'}
        emissive={color}
        emissiveIntensity={on ? 3 : 0}
        toneMapped={false}
      />
    </mesh>
  );
}
