import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { LED, Chip } from './CircuitBoard';
import { THEME } from '../../data/content';

// Animated waveform oscilloscope display
function WaveformDisplay({ position }) {
  const lineRef = useRef();
  const timeRef = useRef(0);

  const points = useMemo(() => {
    const arr = [];
    for (let i = 0; i <= 40; i++) {
      arr.push(new THREE.Vector3((i / 40) * 0.9 - 0.45, 0, 0));
    }
    return arr;
  }, []);

  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const positions = new Float32Array(41 * 3);
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, []);

  useFrame((_, delta) => {
    timeRef.current += delta;
    const t = timeRef.current;
    const pos = geom.attributes.position;
    for (let i = 0; i <= 40; i++) {
      const x = (i / 40) * 0.9 - 0.45;
      const y = Math.sin((i / 40) * Math.PI * 4 + t * 3) * 0.12
               + Math.sin((i / 40) * Math.PI * 8 + t * 2) * 0.05;
      pos.setXYZ(i, x, y, 0);
    }
    pos.needsUpdate = true;
    geom.computeBoundingSphere();
  });

  return (
    <group position={position}>
      {/* Screen housing */}
      <mesh>
        <boxGeometry args={[1.0, 0.65, 0.06]} />
        <meshStandardMaterial color="#111" roughness={0.8} metalness={0.4} />
      </mesh>
      {/* Screen glow */}
      <mesh position={[0, 0, 0.034]}>
        <planeGeometry args={[0.88, 0.53]} />
        <meshStandardMaterial
          color="#001a08"
          emissive="#002210"
          emissiveIntensity={1}
          toneMapped={false}
        />
      </mesh>
      {/* Animated waveform */}
      <line ref={lineRef} geometry={geom} position={[0, 0, 0.04]}>
        <lineBasicMaterial color={THEME.accent} toneMapped={false} />
      </line>
      {/* Grid lines */}
      {[-0.18, 0, 0.18].map((y, i) => (
        <mesh key={i} position={[0, y, 0.035]}>
          <planeGeometry args={[0.86, 0.006]} />
          <meshStandardMaterial color="#003320" transparent opacity={0.5} />
        </mesh>
      ))}
    </group>
  );
}

// Spinning sensor octahedron node
function SensorNode({ position, color = THEME.accent }) {
  const meshRef = useRef();
  const offset = useMemo(() => Math.random() * Math.PI * 2, []);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.y = clock.getElapsedTime() * 0.5 + offset;
    meshRef.current.rotation.x = clock.getElapsedTime() * 0.3;
    meshRef.current.material.emissiveIntensity = 0.8 + Math.sin(clock.getElapsedTime() * 2 + offset) * 0.4;
  });

  return (
    <mesh ref={meshRef} position={position} castShadow>
      <octahedronGeometry args={[0.1, 0]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1} toneMapped={false} />
    </mesh>
  );
}

// ============================================================
// Sensor Cluster Module — represents SKILLS section
// ============================================================
export function SensorModule({ position = [-7, 0, 0], onClick, hovered, onPointerOver, onPointerOut }) {
  const groupRef = useRef();

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.position.y = Math.sin(clock.getElapsedTime() * 0.5 + 1) * 0.03;
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={onClick}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      {/* Base platform */}
      <mesh position={[0, -0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 0.14, 1.8]} />
        <meshStandardMaterial color="#0a1a0a" roughness={0.4} metalness={0.5} />
      </mesh>

      <Chip position={[-0.5, -0.12, -0.3]} size={[0.8, 0.16, 0.6]} color="#0d1a0d" />
      <Chip position={[0.5, -0.12, 0.2]}  size={[0.7, 0.14, 0.5]} color="#0d1a0d" />
      <Chip position={[-0.2, -0.12, 0.4]} size={[0.5, 0.12, 0.4]} color="#111a11" />

      <WaveformDisplay position={[0, 0.25, -0.55]} />

      {/* Sensor tower mast */}
      <mesh position={[0.8, 0.3, 0.5]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 1.0, 8]} />
        <meshStandardMaterial color="#2a3a2a" metalness={0.7} roughness={0.3} />
      </mesh>

      <SensorNode position={[0.8, 0.84, 0.5]} color={THEME.accent} />
      <SensorNode position={[0.8, 0.64, 0.5]} color={THEME.accentAlt} />
      <SensorNode position={[0.8, 0.44, 0.5]} color={THEME.warning} />

      {/* Ultrasonic sensor "eyes" */}
      <group position={[-0.8, 0.1, 0.65]}>
        {[-0.18, 0.18].map((x, i) => (
          <mesh key={i} position={[x, 0, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.09, 0.08, 12]} />
            <meshStandardMaterial color="#1a1a2a" metalness={0.5} roughness={0.5} />
          </mesh>
        ))}
        {[-0.18, 0.18].map((x, i) => (
          <mesh key={`r${i}`} position={[x, 0, 0.04]}>
            <ringGeometry args={[0.05, 0.09, 12]} />
            <meshStandardMaterial
              color={hovered ? THEME.accent : '#334433'}
              emissive={THEME.accent}
              emissiveIntensity={hovered ? 2 : 0.3}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      <LED position={[-0.9, -0.18, 0.7]} color={THEME.accent} on blinkSpeed={1.5} />
      <LED position={[-0.7, -0.18, 0.7]} color={THEME.accentAlt} on blinkSpeed={0.7} />
      <LED position={[-0.5, -0.18, 0.7]} color={THEME.warning} on blinkSpeed={2.0} />

      {hovered && (
        <Text position={[0, 1.3, 0]} fontSize={0.14} color={THEME.accent} anchorX="center" anchorY="middle">
          [ SKILLS ]
        </Text>
      )}
    </group>
  );
}

// ============================================================
// Education Module — power transformer / inductor coil
// ============================================================
export function EducationModule({ position = [0, 0, 7], onClick, hovered, onPointerOver, onPointerOut }) {
  const coilRef = useRef();

  useFrame(({ clock }) => {
    if (coilRef.current) coilRef.current.rotation.y = clock.getElapsedTime() * 0.8;
  });

  return (
    <group position={position} onClick={onClick} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
      <mesh position={[0, -0.3, 0]} receiveShadow>
        <boxGeometry args={[2.2, 0.14, 2.2]} />
        <meshStandardMaterial color="#0a0a1a" roughness={0.5} metalness={0.5} />
      </mesh>

      <mesh castShadow>
        <torusGeometry args={[0.55, 0.18, 10, 24]} />
        <meshStandardMaterial color="#1a1a1a" metalness={0.8} roughness={0.2} />
      </mesh>

      <group ref={coilRef}>
        {Array.from({ length: 12 }).map((_, i) => (
          <mesh
            key={i}
            position={[
              Math.cos((i / 12) * Math.PI * 2) * 0.55,
              0,
              Math.sin((i / 12) * Math.PI * 2) * 0.55,
            ]}
          >
            <torusGeometry args={[0.11, 0.025, 6, 12]} />
            <meshStandardMaterial
              color={THEME.accentAlt}
              emissive={THEME.accentAlt}
              emissiveIntensity={hovered ? 1.5 : 0.5}
              metalness={0.9}
              roughness={0.1}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      {[[-0.7, 0, -0.7], [0.7, 0, -0.7], [-0.7, 0, 0.7], [0.7, 0, 0.7]].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y + 0.14, z]} castShadow>
          <cylinderGeometry args={[0.12, 0.12, 0.55, 10]} />
          <meshStandardMaterial color="#1a2a3a" roughness={0.4} metalness={0.6} />
        </mesh>
      ))}

      <LED position={[0, 0.5, 0.6]} color={THEME.accentAlt} on blinkSpeed={1.0} />

      {hovered && (
        <Text position={[0, 1.2, 0]} fontSize={0.14} color={THEME.accent} anchorX="center" anchorY="middle">
          [ EDUCATION ]
        </Text>
      )}
    </group>
  );
}

// ============================================================
// Contact Terminal — output port / monitor station
// ============================================================
export function ContactTerminal({ position = [0, 0, -7], onClick, hovered, onPointerOver, onPointerOut }) {
  const cursorRef = useRef();

  useFrame(({ clock }) => {
    if (cursorRef.current) {
      cursorRef.current.visible = Math.sin(clock.getElapsedTime() * 4) > 0;
    }
  });

  return (
    <group position={position} onClick={onClick} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
      <mesh position={[0, -0.3, 0]} receiveShadow>
        <boxGeometry args={[2.0, 0.12, 1.6]} />
        <meshStandardMaterial color="#0a0a0a" roughness={0.6} metalness={0.4} />
      </mesh>

      {/* Monitor housing */}
      <mesh position={[0, 0.42, -0.3]} castShadow>
        <boxGeometry args={[1.5, 0.9, 0.08]} />
        <meshStandardMaterial color="#0f0f0f" roughness={0.7} metalness={0.5} />
      </mesh>

      {/* Screen */}
      <mesh position={[0, 0.42, -0.255]}>
        <planeGeometry args={[1.35, 0.78]} />
        <meshStandardMaterial
          color="#001508"
          emissive="#002210"
          emissiveIntensity={hovered ? 1.5 : 0.8}
          toneMapped={false}
        />
      </mesh>

      {/* Simulated terminal text lines */}
      {[0.22, 0.08, -0.06, -0.2].map((y, i) => (
        <mesh key={i} position={[-0.3 + (i % 2) * 0.15, 0.42 + y, -0.25]}>
          <planeGeometry args={[0.45 + (i * 0.07), 0.04]} />
          <meshStandardMaterial
            color={THEME.accent}
            emissive={THEME.accent}
            emissiveIntensity={1}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Blinking cursor */}
      <mesh ref={cursorRef} position={[0.1, 0.42 - 0.2, -0.25]}>
        <planeGeometry args={[0.06, 0.055]} />
        <meshStandardMaterial
          color={THEME.accent}
          emissive={THEME.accent}
          emissiveIntensity={2}
          toneMapped={false}
        />
      </mesh>

      {/* Monitor stand */}
      <mesh position={[0, -0.02, -0.1]}>
        <boxGeometry args={[0.18, 0.84, 0.12]} />
        <meshStandardMaterial color="#111" roughness={0.8} metalness={0.4} />
      </mesh>

      {/* Keyboard */}
      <mesh position={[0, -0.18, 0.4]}>
        <boxGeometry args={[1.3, 0.06, 0.5]} />
        <meshStandardMaterial color="#0d0d0d" roughness={0.8} metalness={0.3} />
      </mesh>

      <LED position={[0.55, -0.14, 0.55]} color={THEME.accent} on blinkSpeed={2} />

      {hovered && (
        <Text position={[0, 1.1, 0]} fontSize={0.14} color={THEME.accent} anchorX="center" anchorY="middle">
          [ CONTACT ]
        </Text>
      )}
    </group>
  );
}
