import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { Chip, Capacitor, LED } from './CircuitBoard';
import { THEME } from '../../data/content';

// Central Arduino-like controller board — the "brain" of the site
export function ControllerBoard({ active = false, onClick, hovered, onPointerOver, onPointerOut }) {
  const groupRef = useRef();
  const glowRef = useRef();

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    // Subtle idle float
    groupRef.current.position.y = Math.sin(clock.getElapsedTime() * 0.6) * 0.04;
    if (glowRef.current) {
      glowRef.current.material.emissiveIntensity =
        active ? 0.6 + Math.sin(clock.getElapsedTime() * 2) * 0.2 : 0;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[0, 0.2, 0]}
      onClick={onClick}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      {/* Main board PCB substrate */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[3.2, 0.14, 2.2]} />
        <meshStandardMaterial
          color={hovered ? '#0d3d1f' : '#0a2a14'}
          roughness={0.35}
          metalness={0.4}
        />
      </mesh>

      {/* Board edge — gold trim */}
      <mesh position={[0, -0.07, 0]}>
        <boxGeometry args={[3.24, 0.02, 2.24]} />
        <meshStandardMaterial color="#b87333" metalness={0.9} roughness={0.1} />
      </mesh>

      {/* Glow plane under board when active */}
      <mesh ref={glowRef} position={[0, -0.1, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[3.5, 2.5]} />
        <meshStandardMaterial
          color={THEME.accent}
          emissive={THEME.accent}
          emissiveIntensity={0}
          transparent
          opacity={0.3}
          toneMapped={false}
        />
      </mesh>

      {/* ATmega/processor chip center */}
      <Chip position={[0, 0.16, 0]} size={[1.0, 0.22, 0.9]} color="#111111" />

      {/* Crystal oscillator */}
      <mesh position={[0.9, 0.18, -0.4]}>
        <boxGeometry args={[0.25, 0.18, 0.12]} />
        <meshStandardMaterial color="#c0c0c0" metalness={0.95} roughness={0.05} />
      </mesh>

      {/* USB port */}
      <mesh position={[-1.55, 0.22, 0]}>
        <boxGeometry args={[0.08, 0.22, 0.44]} />
        <meshStandardMaterial color="#555" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[-1.62, 0.22, 0]}>
        <boxGeometry args={[0.04, 0.18, 0.38]} />
        <meshStandardMaterial color="#888" metalness={0.9} roughness={0.1} />
      </mesh>

      {/* Power barrel jack */}
      <mesh position={[-1.55, 0.24, -0.7]}>
        <cylinderGeometry args={[0.14, 0.14, 0.25, 12]} rotation={[0, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#222" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Pin header rows */}
      {[-0.8, 0.8].map((z, zi) =>
        Array.from({ length: 14 }).map((_, i) => (
          <mesh key={`${zi}-${i}`} position={[(i - 6.5) * 0.2, 0.22, z]}>
            <boxGeometry args={[0.08, 0.2, 0.08]} />
            <meshStandardMaterial color="#b87333" metalness={0.9} roughness={0.1} />
          </mesh>
        ))
      )}

      {/* Analog pin row */}
      {Array.from({ length: 6 }).map((_, i) => (
        <mesh key={`a${i}`} position={[(i - 2.5) * 0.2, 0.22, 0.96]}>
          <boxGeometry args={[0.08, 0.2, 0.08]} />
          <meshStandardMaterial color="#b87333" metalness={0.9} roughness={0.1} />
        </mesh>
      ))}

      {/* Capacitors */}
      <Capacitor position={[-0.5, 0.18, 0.5]} height={0.4} radius={0.1} />
      <Capacitor position={[0.5, 0.18, 0.5]} height={0.35} radius={0.09} />
      <Capacitor position={[-0.8, 0.18, -0.6]} height={0.3} radius={0.08} />

      {/* Status LEDs */}
      <LED position={[-1.1, 0.22, 0.7]} color="#00ff44" on={active} blinkSpeed={active ? 1.5 : 0} />
      <LED position={[-1.3, 0.22, 0.7]} color="#ffaa00" on={active} blinkSpeed={active ? 0.8 : 0} />
      <LED position={[-1.5, 0.22, 0.7]} color="#ff4444" on={active} blinkSpeed={0} />
      <LED position={[1.0, 0.22, -0.7]} color={THEME.accent} on={active} blinkSpeed={active ? 2 : 0} />

      {/* Reset button */}
      <mesh position={[0.7, 0.2, -0.7]}>
        <cylinderGeometry args={[0.09, 0.09, 0.1, 10]} />
        <meshStandardMaterial color="#cc0000" roughness={0.6} />
      </mesh>

      {/* Label */}
      {active && (
        <Text
          position={[0, 0.38, -0.5]}
          fontSize={0.12}
          color={THEME.accent}
          anchorX="center"
          anchorY="middle"
          font={undefined}
        >
          ABOUT ME
        </Text>
      )}

      {/* Hover label */}
      {hovered && !active && (
        <Text
          position={[0, 0.55, 0]}
          fontSize={0.14}
          color={THEME.accent}
          anchorX="center"
          anchorY="middle"
        >
          [ ABOUT ME ]
        </Text>
      )}
    </group>
  );
}
