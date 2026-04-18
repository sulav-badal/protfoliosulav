import { Canvas } from '@react-three/fiber';
import { Suspense, useMemo } from 'react';
import { Stars, Environment } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';

import { PCBSubstrate, ViaHoles, CircuitTraces, Chip, Capacitor, LED, Resistor } from './CircuitBoard';
import { ControllerBoard } from './ControllerBoard';
import { RoboticArm } from './RoboticArm';
import { SensorModule, EducationModule, ContactTerminal } from './SensorModule';
import { CameraController } from './CameraController';
import { SceneLighting } from './Lighting';

// ─── SCATTER DECORATIVE COMPONENTS ACROSS PCB ────────────────
function PCBDecor() {
  return (
    <>
      {/* IC chips scattered */}
      <Chip position={[4, 0.08, 4]}   size={[0.7, 0.16, 0.52]} />
      <Chip position={[-4, 0.08, 4]}  size={[0.62, 0.14, 0.46]} />
      <Chip position={[4, 0.08, -4]}  size={[0.55, 0.14, 0.42]} />
      <Chip position={[-4, 0.08, -4]} size={[0.72, 0.16, 0.55]} />
      <Chip position={[2, 0.08, 5.5]} size={[0.44, 0.12, 0.33]} />
      <Chip position={[-2.5,0.08,-5]} size={[0.5,  0.12, 0.38]} />
      <Chip position={[5.5, 0.08, 2]} size={[0.42, 0.12, 0.32]} rotation={[0, 0.5, 0]} />
      <Chip position={[-5.5,0.08,-2]} size={[0.48, 0.12, 0.36]} rotation={[0, 1.1, 0]} />
      <Chip position={[3, 0.08, -6]}  size={[0.65, 0.14, 0.48]} />
      <Chip position={[-3, 0.08, 6]}  size={[0.58, 0.14, 0.44]} />
      <Chip position={[11, 0.08, 2]}  size={[0.8, 0.16, 0.6]} />
      <Chip position={[-11,0.08,-2]}  size={[0.75, 0.16, 0.55]} />

      {/* Capacitors */}
      <Capacitor position={[2.2, 0.02, 2.2]}   height={0.48} radius={0.11} />
      <Capacitor position={[-2.2,0.02,-2.2]}   height={0.42} radius={0.10} />
      <Capacitor position={[2, 0.02, -2.8]}    height={0.38} radius={0.09} />
      <Capacitor position={[-2.5,0.02, 2.5]}   height={0.44} radius={0.10} />
      <Capacitor position={[5, 0.02, -1.5]}    height={0.36} radius={0.09} />
      <Capacitor position={[-5, 0.02, 1.5]}    height={0.4} radius={0.10} />
      <Capacitor position={[1.5, 0.02, -5.5]}  height={0.35} radius={0.09} />
      <Capacitor position={[-1.5,0.02, 5.5]}   height={0.38} radius={0.09} />
      <Capacitor position={[9, 0.02, 3]}       height={0.5}  radius={0.12} />
      <Capacitor position={[-9, 0.02, -3]}     height={0.46} radius={0.11} />

      {/* Resistors */}
      <Resistor position={[3.5, 0.12, 1.5]}  rotation={[0, 0.4, Math.PI/2]} />
      <Resistor position={[-3.5,0.12,-1.5]}  rotation={[0, 0.4, Math.PI/2]} />
      <Resistor position={[1, 0.12, 4.5]}    rotation={[0, 1.2, Math.PI/2]} />
      <Resistor position={[-1, 0.12,-4.5]}   rotation={[0, 1.2, Math.PI/2]} />
      <Resistor position={[5, 0.12, 4]}      rotation={[0, 0, Math.PI/2]} />
      <Resistor position={[-5, 0.12,-4]}     rotation={[0, 0, Math.PI/2]} />
      <Resistor position={[7, 0.12, -3]}     rotation={[0, 0.8, Math.PI/2]} />
      <Resistor position={[-7, 0.12, 3]}     rotation={[0, 0.8, Math.PI/2]} />

      {/* LEDs scattered */}
      {[
        [[2.8,  0.12, 2.8],  '#00ff44', 1.2],
        [[-2.8, 0.12,-2.8],  '#ffaa00', 0.9],
        [[2.8,  0.12,-2.8],  '#00ccff', 1.5],
        [[-2.8, 0.12, 2.8],  '#ff4444', 0.6],
        [[5.5,  0.12, 0],    '#00ff44', 2.0],
        [[-5.5, 0.12, 0],    '#00ccff', 1.8],
        [[0,    0.12, 5.5],  '#ffaa00', 1.1],
        [[0,    0.12,-5.5],  '#00ff44', 0.8],
        [[4,    0.12, 6.5],  '#ff66ff', 1.4],
        [[-4,   0.12,-6.5],  '#00ccff', 1.6],
        [[11,   0.12,-1],    '#00ff44', 0.9],
        [[-11,  0.12, 1],    '#ffaa00', 1.3],
        [[1,    0.12, 9.5],  THEME.accent, 1.0],
        [[-1,   0.12,-9.5],  THEME.accent, 1.2],
      ].map(([pos, col, spd], i) => (
        <LED key={i} position={pos} color={col} on blinkSpeed={spd} size={0.065} />
      ))}
    </>
  );
}

// Required for THEME (imported inline to avoid circular)
import { THEME } from '../../data/content';

// ─── MAIN SCENE ───────────────────────────────────────────────
export function Scene({ phase, activeModule, onModuleClick, hoveredModule, onModuleHover }) {
  const exploring  = phase === 'explore';
  const showTraces = !['dark'].includes(phase);
  const showBoard  = ['board','reveal','name','subtitle','bootline','explore'].includes(phase);

  const click = (m) => { if (exploring) onModuleClick(m); };
  const hover = (m) => { if (exploring) onModuleHover(m); };

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [2.5, 1.8, 5], fov: 52 }}
      gl={{ antialias: true, alpha: false, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
      style={{ background: '#000810' }}
    >
      <Suspense fallback={null}>
        <SceneLighting phase={phase} />
        <CameraController activeModule={activeModule} isBooting={phase !== 'explore'} />

        {/* Stars */}
        <Stars radius={70} depth={40} count={1400} factor={3} saturation={0.2} fade speed={0.4} />

        {/* ── PCB WORLD ── */}
        <PCBSubstrate />
        <ViaHoles />
        <CircuitTraces active={showTraces} />
        <PCBDecor />

        {/* ── INTERACTIVE MODULES ── */}

        {/* Central Arduino — About */}
        <ControllerBoard
          active={showBoard}
          onClick={() => click('about')}
          hovered={hoveredModule === 'about'}
          onPointerOver={() => hover('about')}
          onPointerOut={() => hover(null)}
        />

        {/* Robotic Arm — Projects */}
        <RoboticArm
          position={[8, 0, 0]}
          onClick={() => click('projects')}
          hovered={hoveredModule === 'projects'}
          onPointerOver={() => hover('projects')}
          onPointerOut={() => hover(null)}
        />

        {/* Sensor Cluster — Skills */}
        <SensorModule
          position={[-8, 0, 0]}
          onClick={() => click('skills')}
          hovered={hoveredModule === 'skills'}
          onPointerOver={() => hover('skills')}
          onPointerOut={() => hover(null)}
        />

        {/* Power Module — Education */}
        <EducationModule
          position={[0, 0, 8]}
          onClick={() => click('education')}
          hovered={hoveredModule === 'education'}
          onPointerOver={() => hover('education')}
          onPointerOut={() => hover(null)}
        />

        {/* Contact Terminal */}
        <ContactTerminal
          position={[0, 0, -8]}
          onClick={() => click('contact')}
          hovered={hoveredModule === 'contact'}
          onPointerOver={() => hover('contact')}
          onPointerOut={() => hover(null)}
        />

        {/* ── POST-PROCESSING — BLOOM GLOW ── */}
        {/* Edit bloom intensity/threshold here */}
        <EffectComposer multisampling={4}>
          <Bloom
            intensity={1.8}
            luminanceThreshold={0.08}
            luminanceSmoothing={0.85}
            mipmapBlur
          />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
}
