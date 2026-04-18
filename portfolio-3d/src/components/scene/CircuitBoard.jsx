import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import * as THREE from 'three';
import { THEME } from '../../data/content';

// ─── PCB SUBSTRATE ───────────────────────────────────────────
export function PCBSubstrate() {
  return (
    <group position={[0, 0, 0]}>
      {/* Main FR4 board */}
      <mesh receiveShadow rotation-x={-Math.PI / 2} position={[0, 0, 0]}>
        <planeGeometry args={[34, 26]} />
        <meshStandardMaterial color="#0b2214" roughness={0.55} metalness={0.15} />
      </mesh>
      {/* Board thickness */}
      <mesh position={[0, -0.09, 0]}>
        <boxGeometry args={[34, 0.16, 26]} />
        <meshStandardMaterial color="#091c10" roughness={0.6} metalness={0.2} />
      </mesh>
      {/* Copper bottom */}
      <mesh position={[0, -0.18, 0]}>
        <boxGeometry args={[34, 0.04, 26]} />
        <meshStandardMaterial color="#b07020" roughness={0.25} metalness={0.95} />
      </mesh>
      {/* Gold edge plating */}
      {[
        [17, -0.09, 0,  0.06, 0.2, 26],
        [-17, -0.09, 0, 0.06, 0.2, 26],
        [0, -0.09, 13,  34, 0.2, 0.06],
        [0, -0.09, -13, 34, 0.2, 0.06],
      ].map(([x,y,z,w,h,d], i) => (
        <mesh key={i} position={[x, y, z]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#c8941a" roughness={0.1} metalness={0.98} />
        </mesh>
      ))}
      {/* Mounting holes */}
      {[[-15.5,-0.09,-11.5],[15.5,-0.09,-11.5],[-15.5,-0.09,11.5],[15.5,-0.09,11.5]].map(([x,y,z],i)=>(
        <group key={i} position={[x, y, z]}>
          <mesh>
            <cylinderGeometry args={[0.22, 0.22, 0.22, 12]} />
            <meshStandardMaterial color="#c8941a" roughness={0.1} metalness={0.98} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.1, 0.1, 0.25, 12]} />
            <meshStandardMaterial color="#0a0a0a" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ─── VIA HOLES GRID ──────────────────────────────────────────
export function ViaHoles() {
  const positions = useMemo(() => {
    const pts = [];
    for (let x = -14; x <= 14; x += 2.5) {
      for (let z = -10; z <= 10; z += 2.5) {
        if (Math.abs(x) < 4 && Math.abs(z) < 3.5) continue; // skip Arduino area
        pts.push([x, 0.02, z]);
      }
    }
    return pts;
  }, []);

  return (
    <>
      {positions.map(([x, y, z], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh>
            <cylinderGeometry args={[0.12, 0.12, 0.06, 8]} />
            <meshStandardMaterial color="#c8941a" roughness={0.1} metalness={0.95} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.08, 8]} />
            <meshStandardMaterial color="#050d08" />
          </mesh>
        </group>
      ))}
    </>
  );
}

// ─── COPPER PAD ──────────────────────────────────────────────
export function CopperPad({ position, size = [0.4, 0.015, 0.28] }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color="#c8941a" roughness={0.1} metalness={0.95} />
    </mesh>
  );
}

// ─── ANIMATED TRACE SEGMENT ──────────────────────────────────
function TraceSegment({ start, end, width = 0.045, color = THEME.accent, delay = 0, dimmed = false }) {
  const ref = useRef();
  const s = new THREE.Vector3(...start);
  const e = new THREE.Vector3(...end);
  const dir = new THREE.Vector3().subVectors(e, s);
  const len = dir.length();
  const mid = s.clone().add(dir.clone().multiplyScalar(0.5));
  const angle = Math.atan2(dir.x, dir.z);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.material.emissiveIntensity = dimmed
      ? 0.5 + Math.sin(t * 1.2 + delay) * 0.2
      : 2.5 + Math.sin(t * 2.5 + delay) * 0.8;
  });

  return (
    <mesh ref={ref} position={[mid.x, mid.y, mid.z]} rotation-y={angle}>
      <boxGeometry args={[width, 0.018, len]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={2.5}
        roughness={0.1}
        metalness={0.9}
        toneMapped={false}
      />
    </mesh>
  );
}

// ─── ENERGY PULSE BEAD ───────────────────────────────────────
function Pulse({ path, speed = 1, color = THEME.accent, size = 0.07 }) {
  const ref = useRef();
  const t = useRef(Math.random());
  const curve = useMemo(() => new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p))), [path]);

  useFrame((_, dt) => {
    t.current = (t.current + dt * speed * 0.1) % 1;
    const p = curve.getPoint(t.current);
    if (ref.current) ref.current.position.copy(p);
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[size, 8, 8]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={6} toneMapped={false} />
    </mesh>
  );
}

// ─── FULL CIRCUIT TRACE NETWORK ──────────────────────────────
export function CircuitTraces({ active = true }) {
  const Y = 0.02; // trace height above PCB

  // [start, end, color, width, delay]
  const traces = [
    // === MAIN POWER BUSES (red/orange) ===
    [[-16,Y,0],[16,Y,0], '#ff4400', 0.07, 0],
    [[-16,Y,2],[16,Y,2], '#ff4400', 0.05, 0.2],
    [[0,Y,-12],[0,Y,12], '#ff4400', 0.07, 0.1],

    // === GROUND BUSES (blue) ===
    [[-16,Y,-1],[16,Y,-1], '#0044ff', 0.055, 0.3],
    [[-16,Y,1],[16,Y,1],   '#0044ff', 0.04,  0.4],

    // === SIGNAL TRACES — main cyan ===
    // From center Arduino out
    [[0,Y,0],[8,Y,0],   THEME.accent, 0.05, 0],
    [[0,Y,0],[-8,Y,0],  THEME.accent, 0.05, 0.2],
    [[0,Y,0],[0,Y,6],   THEME.accent, 0.05, 0.4],
    [[0,Y,0],[0,Y,-6],  THEME.accent, 0.05, 0.6],
    // North/south branches
    [[8,Y,0],[8,Y,4],   THEME.accent, 0.04, 0.5],
    [[8,Y,0],[8,Y,-4],  THEME.accent, 0.04, 0.6],
    [[-8,Y,0],[-8,Y,4], THEME.accent, 0.04, 0.7],
    [[-8,Y,0],[-8,Y,-4],THEME.accent, 0.04, 0.8],
    // East/west branches
    [[0,Y,6],[4,Y,6],   THEME.accent, 0.04, 0.9],
    [[0,Y,6],[-4,Y,6],  THEME.accent, 0.04, 1.0],
    [[0,Y,-6],[4,Y,-6], THEME.accent, 0.04, 1.1],
    [[0,Y,-6],[-4,Y,-6],THEME.accent, 0.04, 1.2],
    // Module connections
    [[8,Y,4],[10,Y,4],  THEME.accent, 0.04, 1.3],
    [[-8,Y,4],[-10,Y,4],THEME.accent, 0.04, 1.4],
    [[4,Y,6],[4,Y,8],   THEME.accent, 0.04, 1.5],
    [[0,Y,-6],[0,Y,-9], THEME.accent, 0.04, 1.6],
    // Cross-connects
    [[8,Y,4],[8,Y,8],   THEME.accent, 0.035, 1.7],
    [[-8,Y,4],[-8,Y,8], THEME.accent, 0.035, 1.8],
    [[4,Y,6],[8,Y,6],   THEME.accent, 0.035, 1.9],
    [[-4,Y,6],[-8,Y,6], THEME.accent, 0.035, 2.0],
    // Diagonals (45-degree PCB routing)
    [[3,Y,0],[5,Y,2],   THEME.accent, 0.03, 2.1],
    [[-3,Y,0],[-5,Y,2], THEME.accent, 0.03, 2.2],
    [[3,Y,0],[5,Y,-2],  THEME.accent, 0.03, 2.3],
    [[-3,Y,0],[-5,Y,-2],THEME.accent, 0.03, 2.4],
    // Far field traces (dimmed)
    [[10,Y,0],[14,Y,0],  THEME.accent, 0.03, 2.5],
    [[-10,Y,0],[-14,Y,0],THEME.accent, 0.03, 2.6],
    [[0,Y,8],[0,Y,11],   THEME.accent, 0.03, 2.7],
    [[0,Y,-9],[0,Y,-11], THEME.accent, 0.03, 2.8],
    // Alt color traces (blue accent)
    [[5,Y,0],[5,Y,-4],   THEME.accentAlt, 0.035, 0.5],
    [[-5,Y,0],[-5,Y,-4], THEME.accentAlt, 0.035, 0.7],
    [[5,Y,-4],[8,Y,-4],  THEME.accentAlt, 0.035, 0.9],
    [[-5,Y,-4],[-8,Y,-4],THEME.accentAlt, 0.035, 1.1],
    // Peripheral small traces
    [[10,Y,4],[14,Y,4],  '#00aaff', 0.03, 3.0],
    [[-10,Y,4],[-14,Y,4],'#00aaff', 0.03, 3.1],
    [[4,Y,8],[4,Y,11],   '#00aaff', 0.03, 3.2],
    [[-4,Y,8],[-4,Y,11], '#00aaff', 0.03, 3.3],
  ];

  // Energy pulse paths
  const pulses = [
    { path:[[0,0.03,0],[4,0.03,0],[8,0.03,0],[8,0.03,4],[10,0.03,4]], color: THEME.accent,    speed: 1.4 },
    { path:[[0,0.03,0],[-4,0.03,0],[-8,0.03,0],[-8,0.03,4],[-10,0.03,4]], color: THEME.accent, speed: 1.1 },
    { path:[[0,0.03,0],[0,0.03,3],[0,0.03,6],[3,0.03,6],[4,0.03,8]], color: THEME.accentAlt,  speed: 1.3 },
    { path:[[0,0.03,0],[0,0.03,-3],[0,0.03,-6],[0,0.03,-9]], color: THEME.accent,             speed: 1.6 },
    { path:[[0,0.03,0],[3,0.03,0],[5,0.03,2],[5,0.03,-4],[8,0.03,-4]], color: '#00aaff',      speed: 0.9 },
    { path:[[0,0.03,0],[-3,0.03,0],[-5,0.03,2],[-5,0.03,-4],[-8,0.03,-4]], color: '#00aaff', speed: 1.0 },
    { path:[[0,0.03,0],[4,0.03,0],[8,0.03,0],[8,0.03,-4],[8,0.03,-8]], color: THEME.warning,  speed: 0.8 },
    { path:[[0,0.03,0],[-4,0.03,0],[-8,0.03,0],[-8,0.03,4],[-8,0.03,8]], color: THEME.warning, speed: 1.2 },
  ];

  return (
    <group>
      {traces.map((t, i) => (
        <TraceSegment
          key={i}
          start={t[0]} end={t[1]}
          color={t[2]} width={t[3]} delay={t[4]}
          dimmed={t[4] > 2.4}
          active={active}
        />
      ))}
      {active && pulses.map((p, i) => (
        <Pulse key={i} path={p.path} color={p.color} speed={p.speed} />
      ))}
    </group>
  );
}

// ─── MICROCHIP ────────────────────────────────────────────────
export function Chip({ position, rotation = [0,0,0], size = [1, 0.18, 0.7], color = '#111a11', label }) {
  const pinCount = Math.floor(size[0] / 0.18);
  return (
    <group position={position} rotation={rotation}>
      {/* Body */}
      <mesh castShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} roughness={0.25} metalness={0.8} />
      </mesh>
      {/* Pin mark dot */}
      <mesh position={[-size[0]/2 + 0.18, size[1]/2 + 0.001, -size[2]/2 + 0.18]}>
        <circleGeometry args={[0.07, 8]} />
        <meshStandardMaterial color="#888" />
      </mesh>
      {/* Pins — both sides */}
      {[-1,1].map(side => Array.from({length: pinCount}).map((_, i) => (
        <mesh
          key={`${side}-${i}`}
          position={[
            (i - (pinCount-1)/2) * (size[0] / pinCount),
            -size[1]/2 + 0.02,
            side * (size[2]/2 + 0.04),
          ]}
        >
          <boxGeometry args={[0.055, 0.06, 0.1]} />
          <meshStandardMaterial color="#d4a843" metalness={0.98} roughness={0.05} />
        </mesh>
      )))}
    </group>
  );
}

// ─── CAPACITOR ───────────────────────────────────────────────
export function Capacitor({ position, height = 0.5, radius = 0.12 }) {
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[radius, radius, height, 12]} />
        <meshStandardMaterial color="#1a3a5a" roughness={0.35} metalness={0.7} />
      </mesh>
      <mesh position={[0, height/2 - 0.05, 0]}>
        <cylinderGeometry args={[radius+0.004, radius+0.004, 0.1, 12]} />
        <meshStandardMaterial color="#aaa" roughness={0.15} metalness={0.9} />
      </mesh>
      {/* Polarity stripe */}
      <mesh position={[-radius+0.01, 0, 0]} rotation-z={Math.PI/2}>
        <planeGeometry args={[height*0.7, 0.06]} />
        <meshStandardMaterial color="#dddddd" />
      </mesh>
    </group>
  );
}

// ─── RESISTOR ────────────────────────────────────────────────
export function Resistor({ position, rotation = [0, 0, 0] }) {
  const bands = ['#ff6600','#000000','#ff0000','#ffd700'];
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <cylinderGeometry args={[0.06, 0.06, 0.35, 8]} rotation-z={Math.PI/2} />
        <meshStandardMaterial color="#d4c49a" roughness={0.8} />
      </mesh>
      {bands.map((c, i) => (
        <mesh key={i} position={[(i - 1.5) * 0.065, 0, 0]} rotation-z={Math.PI/2}>
          <cylinderGeometry args={[0.063, 0.063, 0.04, 8]} />
          <meshStandardMaterial color={c} roughness={0.6} />
        </mesh>
      ))}
      {/* Leads */}
      {[-1,1].map(s => (
        <mesh key={s} position={[s * 0.22, 0, 0]} rotation-z={Math.PI/2}>
          <cylinderGeometry args={[0.015, 0.015, 0.1, 6]} />
          <meshStandardMaterial color="#d4a843" metalness={0.98} roughness={0.05} />
        </mesh>
      ))}
    </group>
  );
}

// ─── LED ─────────────────────────────────────────────────────
export function LED({ position, color = '#00ff44', on = true, blinkSpeed = 0, size = 0.07 }) {
  const ref = useRef();
  const offset = useMemo(() => Math.random() * Math.PI * 2, []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    const blink = blinkSpeed > 0 ? (Math.sin(t * blinkSpeed + offset) > 0 ? 1 : 0.05) : 1;
    ref.current.material.emissiveIntensity = on ? blink * 5 : 0;
  });

  return (
    <mesh ref={ref} position={position}>
      <sphereGeometry args={[size, 10, 10]} />
      <meshStandardMaterial
        color={on ? color : '#222'}
        emissive={color}
        emissiveIntensity={on ? 5 : 0}
        toneMapped={false}
      />
    </mesh>
  );
}
