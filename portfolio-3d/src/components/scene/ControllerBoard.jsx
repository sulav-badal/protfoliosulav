import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { Chip, Capacitor, LED, Resistor, CopperPad } from './CircuitBoard';
import { THEME } from '../../data/content';

// ─── ARDUINO UNO-STYLE CONTROLLER BOARD ──────────────────────
// This is the central "brain" — clicking opens the About panel
export function ControllerBoard({ active = false, onClick, hovered, onPointerOver, onPointerOut }) {
  const groupRef = useRef();
  const glowRef  = useRef();
  const ledLRef  = useRef();

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    // Subtle levitation
    groupRef.current.position.y = 0.16 + Math.sin(t * 0.7) * 0.05;
    // Under-glow pulse
    if (glowRef.current) {
      glowRef.current.material.emissiveIntensity = active
        ? 0.8 + Math.sin(t * 2.2) * 0.3
        : 0.2 + Math.sin(t * 0.8) * 0.05;
    }
    // L LED blink when active
    if (ledLRef.current) {
      const blink = active ? (Math.sin(t * 3) > 0 ? 1 : 0) : 0;
      ledLRef.current.material.emissiveIntensity = blink * 5;
    }
  });

  const boardColor = hovered ? '#163d4a' : '#0f2f3d';

  return (
    <group
      ref={groupRef}
      position={[0, 0.16, 0]}
      onClick={onClick}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
      style={{ cursor: 'pointer' }}
    >
      {/* ── Main PCB (Arduino Uno blue-teal) ── */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[3.6, 0.16, 2.6]} />
        <meshStandardMaterial color={boardColor} roughness={0.3} metalness={0.45} />
      </mesh>

      {/* Board edge copper */}
      <mesh position={[0, -0.08, 0]}>
        <boxGeometry args={[3.64, 0.02, 2.64]} />
        <meshStandardMaterial color="#d4a843" roughness={0.08} metalness={0.98} />
      </mesh>

      {/* Under-glow halo */}
      <mesh ref={glowRef} position={[0, -0.12, 0]} rotation-x={-Math.PI/2}>
        <planeGeometry args={[4.2, 3.2]} />
        <meshStandardMaterial
          color={THEME.accent}
          emissive={THEME.accent}
          emissiveIntensity={0.2}
          transparent opacity={0.25}
          toneMapped={false}
        />
      </mesh>

      {/* ── ATmega328P main CPU ── */}
      <Chip position={[0.1, 0.2, 0.1]} size={[1.15, 0.24, 1.0]} color="#0d0d0d" />

      {/* ── 16 MHz crystal oscillator ── */}
      <mesh position={[1.05, 0.2, -0.4]} castShadow>
        <boxGeometry args={[0.28, 0.2, 0.14]} />
        <meshStandardMaterial color="#c0c0c0" metalness={0.98} roughness={0.04} />
      </mesh>
      <mesh position={[1.05, 0.2, -0.5]}>
        <boxGeometry args={[0.08, 0.06, 0.06]} />
        <meshStandardMaterial color="#888" metalness={0.9} roughness={0.1} />
      </mesh>

      {/* ── Voltage regulator (TO-220 package) ── */}
      <group position={[-1.4, 0.22, -0.6]}>
        <mesh castShadow>
          <boxGeometry args={[0.3, 0.26, 0.22]} />
          <meshStandardMaterial color="#111" roughness={0.6} metalness={0.5} />
        </mesh>
        {/* Heat tab */}
        <mesh position={[0, 0.1, -0.12]}>
          <boxGeometry args={[0.28, 0.08, 0.04]} />
          <meshStandardMaterial color="#555" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Pins */}
        {[-0.08, 0, 0.08].map((x, i) => (
          <mesh key={i} position={[x, -0.16, 0]}>
            <boxGeometry args={[0.04, 0.14, 0.04]} />
            <meshStandardMaterial color="#d4a843" metalness={0.98} roughness={0.05} />
          </mesh>
        ))}
      </group>

      {/* ── USB Type-B connector ── */}
      <group position={[-1.77, 0.26, -0.15]}>
        <mesh castShadow>
          <boxGeometry args={[0.1, 0.35, 0.52]} />
          <meshStandardMaterial color="#444" roughness={0.3} metalness={0.8} />
        </mesh>
        <mesh position={[0.04, 0, 0]}>
          <boxGeometry args={[0.04, 0.28, 0.44]} />
          <meshStandardMaterial color="#666" metalness={0.9} roughness={0.1} />
        </mesh>
        {/* USB inner void */}
        <mesh position={[0.06, 0, 0]}>
          <boxGeometry args={[0.02, 0.2, 0.3]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      </group>

      {/* ── DC barrel power jack ── */}
      <group position={[-1.77, 0.26, 0.65]}>
        <mesh castShadow rotation-z={Math.PI/2}>
          <cylinderGeometry args={[0.19, 0.19, 0.14, 14]} />
          <meshStandardMaterial color="#222" roughness={0.5} metalness={0.6} />
        </mesh>
        <mesh rotation-z={Math.PI/2}>
          <cylinderGeometry args={[0.08, 0.08, 0.18, 14]} />
          <meshStandardMaterial color="#444" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh rotation-z={Math.PI/2}>
          <cylinderGeometry args={[0.035, 0.035, 0.22, 8]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      </group>

      {/* ── Digital pin headers (top row, 14 pins) ── */}
      <group position={[0, 0.28, -1.22]}>
        {Array.from({ length: 14 }).map((_, i) => (
          <mesh key={i} position={[(i - 6.5) * 0.22, 0, 0]}>
            <boxGeometry args={[0.095, 0.25, 0.095]} />
            <meshStandardMaterial color="#d4a843" metalness={0.98} roughness={0.05} />
          </mesh>
        ))}
        {/* Header housing */}
        <mesh position={[0, -0.05, 0]}>
          <boxGeometry args={[3.2, 0.12, 0.2]} />
          <meshStandardMaterial color="#111" roughness={0.8} />
        </mesh>
      </group>

      {/* ── Power pin header (top-right, 6 pins) ── */}
      <group position={[1.3, 0.28, -1.22]}>
        {Array.from({ length: 6 }).map((_, i) => (
          <mesh key={i} position={[(i - 2.5) * 0.22, 0, 0]}>
            <boxGeometry args={[0.095, 0.25, 0.095]} />
            <meshStandardMaterial color="#d4a843" metalness={0.98} roughness={0.05} />
          </mesh>
        ))}
      </group>

      {/* ── Analog pin headers (bottom row, 6 pins) ── */}
      <group position={[-0.6, 0.28, 1.22]}>
        {Array.from({ length: 6 }).map((_, i) => (
          <mesh key={i} position={[(i - 2.5) * 0.22, 0, 0]}>
            <boxGeometry args={[0.095, 0.25, 0.095]} />
            <meshStandardMaterial color="#d4a843" metalness={0.98} roughness={0.05} />
          </mesh>
        ))}
        <mesh position={[0, -0.05, 0]}>
          <boxGeometry args={[1.4, 0.12, 0.2]} />
          <meshStandardMaterial color="#111" roughness={0.8} />
        </mesh>
      </group>

      {/* ── ICSP header (6 pins, 2 rows) ── */}
      <group position={[0.85, 0.3, -1.0]}>
        {[[0,0,0],[0.22,0,0],[0,0,0.22],[0.22,0,0.22],[0,0,0.44],[0.22,0,0.44]].map(([x,,z], i) => (
          <mesh key={i} position={[x, 0, z]}>
            <boxGeometry args={[0.085, 0.24, 0.085]} />
            <meshStandardMaterial color="#d4a843" metalness={0.98} roughness={0.05} />
          </mesh>
        ))}
      </group>

      {/* ── RESET button ── */}
      <group position={[-0.35, 0.24, -1.1]}>
        <mesh>
          <cylinderGeometry args={[0.12, 0.12, 0.06, 10]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.08, 10]} />
          <meshStandardMaterial color={hovered ? '#ff4444' : '#cc2222'} roughness={0.5} />
        </mesh>
      </group>

      {/* ── Status LEDs ── */}
      {/* ON (green) */}
      <LED position={[-0.95, 0.24, -1.05]} color="#00ff22" on={active} blinkSpeed={0} size={0.06} />
      {/* L (orange, blinks) */}
      <mesh ref={ledLRef} position={[-0.7, 0.24, -1.05]}>
        <sphereGeometry args={[0.06, 10, 10]} />
        <meshStandardMaterial color="#ff8800" emissive="#ff8800" emissiveIntensity={0} toneMapped={false} />
      </mesh>
      {/* TX (blue) */}
      <LED position={[-0.45, 0.24, -1.05]} color={THEME.accentAlt} on={active} blinkSpeed={active ? 4 : 0} size={0.055} />
      {/* RX (blue) */}
      <LED position={[-0.2, 0.24, -1.05]} color={THEME.accentAlt} on={active} blinkSpeed={active ? 5 : 0} size={0.055} />

      {/* ── Decoupling capacitors ── */}
      <Capacitor position={[0.85, 0.24, 0.55]} height={0.5} radius={0.11} />
      <Capacitor position={[0.6, 0.24, 0.55]}  height={0.42} radius={0.10} />
      <Capacitor position={[-0.9, 0.24, 0.55]} height={0.38} radius={0.09} />
      <Capacitor position={[1.0, 0.24, 0.1]}   height={0.36} radius={0.09} />

      {/* ── Resistors ── */}
      <Resistor position={[-0.5, 0.24, 0.7]}  rotation={[0, 0.4, Math.PI/2]} />
      <Resistor position={[-0.2, 0.24, 0.85]} rotation={[0, 0, Math.PI/2]} />
      <Resistor position={[0.4, 0.24, 0.9]}   rotation={[0, -0.3, Math.PI/2]} />

      {/* ── Copper pads on board ── */}
      <CopperPad position={[-1.3, 0.09, 0.3]} size={[0.45, 0.016, 0.32]} />
      <CopperPad position={[1.2, 0.09, -0.7]} size={[0.5, 0.016, 0.28]} />
      <CopperPad position={[0.4, 0.09, -0.8]} size={[0.35, 0.016, 0.22]} />

      {/* ── Silkscreen outline around ATmega ── */}
      {[
        [[-0.48,0.09,0.62],  [1.18,0.01,0.01]],
        [[-0.48,0.09,-0.42], [1.18,0.01,0.01]],
        [[-1.05,0.09,0.1],   [0.01,0.01,1.06]],
        [[0.67,0.09,0.1],    [0.01,0.01,1.06]],
      ].map(([pos, s], i) => (
        <mesh key={i} position={pos}>
          <boxGeometry args={s} />
          <meshStandardMaterial color="#cccccc" opacity={0.5} transparent />
        </mesh>
      ))}

      {/* ── Hover label ── */}
      {hovered && (
        <Text
          position={[0, 0.75, 0]}
          fontSize={0.18}
          color={THEME.accent}
          anchorX="center"
          anchorY="middle"
        >
          ◈ ABOUT ME ◈
        </Text>
      )}
    </group>
  );
}
