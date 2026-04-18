import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { LED, Chip, Capacitor } from './CircuitBoard';
import { THEME } from '../../data/content';

// ─── LIVE OSCILLOSCOPE WAVEFORM ───────────────────────────────
function OscilloscopeScreen({ position }) {
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(42 * 3), 3));
    return g;
  }, []);
  const t = useRef(0);

  useFrame((_, dt) => {
    t.current += dt;
    const pos = geom.attributes.position;
    for (let i = 0; i <= 41; i++) {
      const x = (i / 41) * 0.96 - 0.48;
      const y = Math.sin((i / 41) * Math.PI * 5 + t.current * 3.5) * 0.14
              + Math.sin((i / 41) * Math.PI * 9 + t.current * 2.1) * 0.055;
      pos.setXYZ(i, x, y, 0);
    }
    pos.needsUpdate = true;
    geom.computeBoundingSphere();
  });

  return (
    <group position={position}>
      {/* Housing */}
      <mesh>
        <boxGeometry args={[1.1, 0.72, 0.07]} />
        <meshStandardMaterial color="#0a0a0a" roughness={0.85} metalness={0.5} />
      </mesh>
      {/* Screen glow */}
      <mesh position={[0, 0, 0.038]}>
        <planeGeometry args={[0.95, 0.58]} />
        <meshStandardMaterial color="#001e0a" emissive="#002a0e" emissiveIntensity={1.2} toneMapped={false} />
      </mesh>
      {/* Grid lines */}
      {[-0.18, 0, 0.18].map((y, i) => (
        <mesh key={i} position={[0, y, 0.039]}>
          <planeGeometry args={[0.93, 0.007]} />
          <meshStandardMaterial color="#003a18" transparent opacity={0.6} />
        </mesh>
      ))}
      {[-0.28, 0, 0.28].map((x, i) => (
        <mesh key={`v${i}`} position={[x, 0, 0.039]}>
          <planeGeometry args={[0.007, 0.56]} />
          <meshStandardMaterial color="#003a18" transparent opacity={0.6} />
        </mesh>
      ))}
      {/* Waveform */}
      <line geometry={geom} position={[0, 0, 0.042]}>
        <lineBasicMaterial color={THEME.accent} toneMapped={false} linewidth={2} />
      </line>
    </group>
  );
}

// ─── SPINNING SENSOR NODE ────────────────────────────────────
function SensorNode({ position, color = THEME.accent, speed = 0.8 }) {
  const ref = useRef();
  const off = useMemo(() => Math.random() * Math.PI * 2, []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.rotation.y = t * speed + off;
    ref.current.rotation.x = t * speed * 0.6;
    ref.current.material.emissiveIntensity = 1 + Math.sin(t * 2.5 + off) * 0.5;
  });
  return (
    <mesh ref={ref} position={position} castShadow>
      <octahedronGeometry args={[0.11, 0]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1} toneMapped={false} />
    </mesh>
  );
}

// ─── SKILLS MODULE — sensor cluster / chip array ─────────────
export function SensorModule({ position = [-8, 0, 0], onClick, hovered, onPointerOver, onPointerOut }) {
  const groupRef = useRef();
  useFrame(({ clock }) => {
    if (groupRef.current)
      groupRef.current.position.y = Math.sin(clock.getElapsedTime() * 0.55 + 1) * 0.04;
  });

  return (
    <group ref={groupRef} position={position} onClick={onClick} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
      {/* Platform */}
      <mesh position={[0, -0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 0.16, 2.1]} />
        <meshStandardMaterial color="#0a1a0a" roughness={0.4} metalness={0.55} />
      </mesh>
      <mesh position={[0, -0.31, 0]}>
        <boxGeometry args={[2.82, 0.02, 2.12]} />
        <meshStandardMaterial color="#d4a843" roughness={0.1} metalness={0.98} />
      </mesh>

      {/* Chip cluster */}
      <Chip position={[-0.55, -0.25, -0.4]} size={[0.95, 0.18, 0.72]} color="#0d1a0d" />
      <Chip position={[0.55, -0.25, 0.25]} size={[0.85, 0.16, 0.62]} color="#0d1a0d" />
      <Chip position={[-0.2, -0.25, 0.45]} size={[0.62, 0.14, 0.48]} color="#121a12" />

      {/* Oscilloscope screen */}
      <OscilloscopeScreen position={[0, 0.2, -0.68]} />

      {/* Sensor tower mast */}
      <mesh position={[0.95, 0.22, 0.6]} castShadow>
        <cylinderGeometry args={[0.045, 0.06, 1.2, 8]} />
        <meshStandardMaterial color="#2a3a2a" metalness={0.75} roughness={0.3} />
      </mesh>
      {/* Crossbar */}
      <mesh position={[0.95, 0.88, 0.6]}>
        <boxGeometry args={[0.5, 0.04, 0.04]} />
        <meshStandardMaterial color="#2a3a2a" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* Sensor nodes on tower */}
      <SensorNode position={[0.95, 1.0, 0.6]} color={THEME.accent}    speed={0.9} />
      <SensorNode position={[0.95, 0.72, 0.6]} color={THEME.accentAlt} speed={0.65} />
      <SensorNode position={[0.95, 0.44, 0.6]} color={THEME.warning}   speed={1.1} />

      {/* Ultrasonic sensor */}
      <group position={[-0.9, -0.1, 0.75]}>
        <mesh castShadow>
          <boxGeometry args={[0.72, 0.14, 0.22]} />
          <meshStandardMaterial color="#0d1a1a" roughness={0.5} metalness={0.5} />
        </mesh>
        {[-0.22, 0.22].map((x, i) => (
          <group key={i} position={[x, 0, 0.08]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.1, 0.1, 0.1, 14]} rotation-x={Math.PI/2} />
              <meshStandardMaterial color="#1a1a2a" metalness={0.5} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0, 0.05]}>
              <ringGeometry args={[0.06, 0.1, 14]} />
              <meshStandardMaterial
                color={hovered ? THEME.accent : '#334433'}
                emissive={THEME.accent}
                emissiveIntensity={hovered ? 3 : 0.4}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Capacitors */}
      <Capacitor position={[0.6, -0.22, -0.7]} height={0.44} radius={0.1} />
      <Capacitor position={[-0.6, -0.22, 0.65]} height={0.38} radius={0.09} />

      {/* LEDs */}
      <LED position={[-1.0, -0.3, 0.85]} color={THEME.accent}    on blinkSpeed={1.5} />
      <LED position={[-0.75,-0.3, 0.85]} color={THEME.accentAlt} on blinkSpeed={0.7} />
      <LED position={[-0.5, -0.3, 0.85]} color={THEME.warning}   on blinkSpeed={2.0} />

      {hovered && (
        <Text position={[0, 1.5, 0]} fontSize={0.18} color={THEME.accent} anchorX="center" anchorY="middle">
          ◈ SKILLS ◈
        </Text>
      )}
    </group>
  );
}

// ─── EDUCATION MODULE — power transformer ────────────────────
export function EducationModule({ position = [0, 0, 8], onClick, hovered, onPointerOver, onPointerOut }) {
  const coilRef = useRef();
  const ringRef = useRef();
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (coilRef.current) coilRef.current.rotation.y = t * 0.75;
    if (ringRef.current) ringRef.current.material.emissiveIntensity = 0.6 + Math.sin(t * 2) * 0.3;
  });

  return (
    <group position={position} onClick={onClick} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
      {/* Platform */}
      <mesh position={[0, -0.4, 0]} receiveShadow>
        <boxGeometry args={[2.4, 0.16, 2.4]} />
        <meshStandardMaterial color="#0a0a1a" roughness={0.5} metalness={0.55} />
      </mesh>
      <mesh position={[0, -0.31, 0]}>
        <boxGeometry args={[2.42, 0.02, 2.42]} />
        <meshStandardMaterial color="#d4a843" roughness={0.1} metalness={0.98} />
      </mesh>

      {/* Toroidal transformer core */}
      <mesh castShadow>
        <torusGeometry args={[0.62, 0.22, 12, 28]} />
        <meshStandardMaterial color="#1a1a1a" metalness={0.85} roughness={0.15} />
      </mesh>

      {/* Rotating coil windings */}
      <group ref={coilRef}>
        {Array.from({ length: 16 }).map((_, i) => {
          const angle = (i / 16) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * 0.62, 0, Math.sin(angle) * 0.62]}
            >
              <torusGeometry args={[0.14, 0.03, 6, 12]} />
              <meshStandardMaterial
                color={THEME.accentAlt}
                emissive={THEME.accentAlt}
                emissiveIntensity={hovered ? 2 : 0.7}
                metalness={0.9}
                roughness={0.08}
                toneMapped={false}
              />
            </mesh>
          );
        })}
      </group>

      {/* Glow ring */}
      <mesh ref={ringRef} position={[0, 0, 0]} rotation-x={-Math.PI/2}>
        <ringGeometry args={[0.5, 0.66, 28]} />
        <meshStandardMaterial
          color={THEME.accentAlt}
          emissive={THEME.accentAlt}
          emissiveIntensity={0.6}
          transparent opacity={0.5}
          toneMapped={false}
        />
      </mesh>

      {/* Power capacitors at corners */}
      {[[-0.8,-0.22,-0.8],[0.8,-0.22,-0.8],[-0.8,-0.22,0.8],[0.8,-0.22,0.8]].map(([x,y,z],i)=>(
        <mesh key={i} position={[x,y,z]} castShadow>
          <cylinderGeometry args={[0.13, 0.13, 0.62, 10]} />
          <meshStandardMaterial color="#1a2a3a" roughness={0.4} metalness={0.65} />
        </mesh>
      ))}

      <LED position={[0, 0.55, 0.7]} color={THEME.accentAlt} on blinkSpeed={1.0} />

      {hovered && (
        <Text position={[0, 1.3, 0]} fontSize={0.18} color={THEME.accent} anchorX="center" anchorY="middle">
          ◈ EDUCATION ◈
        </Text>
      )}
    </group>
  );
}

// ─── CONTACT TERMINAL — output monitor ───────────────────────
export function ContactTerminal({ position = [0, 0, -8], onClick, hovered, onPointerOver, onPointerOut }) {
  const cursorRef = useRef();
  const scanRef   = useRef();
  const t = useRef(0);

  useFrame((_, dt) => {
    t.current += dt;
    if (cursorRef.current) cursorRef.current.visible = Math.sin(t.current * 4) > 0;
    if (scanRef.current) {
      scanRef.current.position.y = 0.42 + 0.36 * Math.sin(t.current * 1.2);
      scanRef.current.material.emissiveIntensity = 0.6 + Math.sin(t.current * 2) * 0.3;
    }
  });

  return (
    <group position={position} onClick={onClick} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
      {/* Base */}
      <mesh position={[0, -0.4, 0]} receiveShadow>
        <boxGeometry args={[2.2, 0.14, 1.8]} />
        <meshStandardMaterial color="#0a0a0a" roughness={0.7} metalness={0.45} />
      </mesh>
      <mesh position={[0, -0.32, 0]}>
        <boxGeometry args={[2.22, 0.02, 1.82]} />
        <meshStandardMaterial color="#d4a843" roughness={0.1} metalness={0.98} />
      </mesh>

      {/* Monitor bezel */}
      <mesh position={[0, 0.42, -0.35]} castShadow>
        <boxGeometry args={[1.7, 1.1, 0.1]} />
        <meshStandardMaterial color="#0d0d0d" roughness={0.8} metalness={0.55} />
      </mesh>

      {/* Screen */}
      <mesh position={[0, 0.42, -0.29]}>
        <planeGeometry args={[1.5, 0.9]} />
        <meshStandardMaterial
          color="#001808"
          emissive="#002412"
          emissiveIntensity={hovered ? 1.8 : 1.0}
          toneMapped={false}
        />
      </mesh>

      {/* Terminal text lines */}
      {[0.26, 0.13, 0, -0.13, -0.26].map((y, i) => (
        <mesh key={i} position={[-0.3 + (i % 3) * 0.1, 0.42 + y, -0.285]}>
          <planeGeometry args={[0.52 + (i * 0.06 % 0.3), 0.05]} />
          <meshStandardMaterial
            color={THEME.accent}
            emissive={THEME.accent}
            emissiveIntensity={hovered ? 1.8 : 0.9}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Scan line */}
      <mesh ref={scanRef} position={[0, 0.42, -0.284]}>
        <planeGeometry args={[1.48, 0.025]} />
        <meshStandardMaterial color={THEME.accent} emissive={THEME.accent} emissiveIntensity={0.6} transparent opacity={0.45} toneMapped={false} />
      </mesh>

      {/* Blinking cursor */}
      <mesh ref={cursorRef} position={[0.18, 0.42 - 0.26, -0.284]}>
        <planeGeometry args={[0.07, 0.062]} />
        <meshStandardMaterial color={THEME.accent} emissive={THEME.accent} emissiveIntensity={2.5} toneMapped={false} />
      </mesh>

      {/* Stand */}
      <mesh position={[0, -0.08, -0.12]}>
        <boxGeometry args={[0.22, 0.9, 0.14]} />
        <meshStandardMaterial color="#111" roughness={0.8} metalness={0.45} />
      </mesh>
      {/* Stand foot */}
      <mesh position={[0, -0.34, -0.02]}>
        <boxGeometry args={[0.65, 0.07, 0.38]} />
        <meshStandardMaterial color="#111" roughness={0.8} metalness={0.5} />
      </mesh>

      {/* Keyboard */}
      <mesh position={[0, -0.27, 0.55]}>
        <boxGeometry args={[1.4, 0.07, 0.6]} />
        <meshStandardMaterial color="#0d0d0d" roughness={0.85} metalness={0.35} />
      </mesh>
      {/* Key bumps */}
      {Array.from({length: 5}).map((_,row) =>
        Array.from({length: 10}).map((_,col) => (
          <mesh key={`${row}-${col}`} position={[(col-4.5)*0.13, -0.228, 0.28+row*0.1]}>
            <boxGeometry args={[0.1, 0.02, 0.088]} />
            <meshStandardMaterial color="#151515" roughness={0.9} metalness={0.2} />
          </mesh>
        ))
      )}

      <LED position={[0.6, -0.25, 0.78]}  color={THEME.accent} on blinkSpeed={2.0} />
      <LED position={[-0.6, -0.25, 0.78]} color="#ff4444"      on blinkSpeed={0.6} />

      {hovered && (
        <Text position={[0, 1.2, 0]} fontSize={0.18} color={THEME.accent} anchorX="center" anchorY="middle">
          ◈ CONTACT ◈
        </Text>
      )}
    </group>
  );
}
