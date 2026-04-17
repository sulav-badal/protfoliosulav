import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { Stars, Environment } from '@react-three/drei';
import { PCBSubstrate, CircuitTraces, Chip, Capacitor, LED } from './CircuitBoard';
import { ControllerBoard } from './ControllerBoard';
import { RoboticArm } from './RoboticArm';
import { SensorModule, EducationModule, ContactTerminal } from './SensorModule';
import { CameraController } from './CameraController';
import { SceneLighting } from './Lighting';

// Scattered decorative chips on the PCB
function DecorativeChips() {
  const chips = [
    { pos: [3.5, -0.3, 3.5],   size: [0.6, 0.14, 0.45] },
    { pos: [-3.5, -0.3, 3.5],  size: [0.55, 0.14, 0.4] },
    { pos: [3.5, -0.3, -3.5],  size: [0.5, 0.12, 0.38] },
    { pos: [-3.5, -0.3, -3.5], size: [0.65, 0.16, 0.48] },
    { pos: [1.5, -0.3, 4.5],   size: [0.4, 0.12, 0.3] },
    { pos: [-1.5, -0.3, -4.5], size: [0.45, 0.12, 0.35] },
    { pos: [4.5, -0.3, 1.5],   size: [0.35, 0.1, 0.28] },
    { pos: [-4.5, -0.3, -1.5], size: [0.4, 0.1, 0.3] },
  ];
  return (
    <>
      {chips.map((c, i) => (
        <Chip key={i} position={c.pos} size={c.size} color="#0d1a0d" />
      ))}
    </>
  );
}

// Scattered capacitors on PCB
function DecorativeCaps() {
  const caps = [
    [2, -0.28, 1.5],
    [-2, -0.28, -1.5],
    [1.5, -0.28, -2],
    [-1.5, -0.28, 2],
    [4, -0.28, -2],
    [-4, -0.28, 2],
  ];
  return (
    <>
      {caps.map((pos, i) => (
        <Capacitor key={i} position={pos} height={0.3 + (i % 3) * 0.1} radius={0.09} />
      ))}
    </>
  );
}

// Scattered LEDs on PCB
function DecorativeLEDs({ phase }) {
  const leds = [
    { pos: [2.5, -0.38, 2.5],  color: '#00ff44', blink: 1.2 },
    { pos: [-2.5, -0.38, 2.5], color: '#ffaa00', blink: 0.9 },
    { pos: [2.5, -0.38, -2.5], color: '#00ccff', blink: 1.5 },
    { pos: [-2.5,-0.38, -2.5], color: '#ff4444', blink: 0.6 },
    { pos: [5, -0.38, 0],      color: '#00ff44', blink: 2.0 },
    { pos: [-5, -0.38, 0],     color: '#00ccff', blink: 1.8 },
    { pos: [0, -0.38, 5],      color: '#ffaa00', blink: 1.1 },
    { pos: [0, -0.38, -5],     color: '#00ff44', blink: 0.8 },
  ];
  const on = ['leds','traces','board','reveal','name','subtitle','bootline','explore'].includes(phase);
  return (
    <>
      {leds.map((led, i) => (
        <LED key={i} position={led.pos} color={led.color} on={on} blinkSpeed={led.blink} />
      ))}
    </>
  );
}

// Full 3D scene — contains all modules
export function Scene({ phase, activeModule, onModuleClick, hoveredModule, onModuleHover }) {
  const isExploring = phase === 'explore';
  const showTraces = ['traces','board','reveal','name','subtitle','bootline','explore'].includes(phase);
  const showBoard = ['board','reveal','name','subtitle','bootline','explore'].includes(phase);

  const handleClick = (module) => {
    if (!isExploring) return;
    onModuleClick(module);
  };

  const handleHover = (module) => {
    if (!isExploring) return;
    onModuleHover(module);
  };

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0, 22, 30], fov: 55 }}
      gl={{ antialias: true, alpha: false }}
      style={{ background: '#000810' }}
    >
      <Suspense fallback={null}>
        <SceneLighting phase={phase} />

        <CameraController activeModule={activeModule} isBooting={phase !== 'explore'} />

        {/* Starfield background */}
        <Stars radius={60} depth={40} count={1200} factor={3} saturation={0.3} fade speed={0.5} />

        {/* PCB base environment */}
        <PCBSubstrate />
        <CircuitTraces active={showTraces} />
        <DecorativeChips />
        <DecorativeCaps />
        <DecorativeLEDs phase={phase} />

        {/* === INTERACTIVE MODULES === */}

        {/* Central Arduino — About */}
        <ControllerBoard
          active={showBoard}
          onClick={() => handleClick('about')}
          hovered={hoveredModule === 'about'}
          onPointerOver={() => handleHover('about')}
          onPointerOut={() => handleHover(null)}
        />

        {/* Robotic Arm — Projects */}
        <RoboticArm
          position={[7, 0, 0]}
          onClick={() => handleClick('projects')}
          hovered={hoveredModule === 'projects'}
          onPointerOver={() => handleHover('projects')}
          onPointerOut={() => handleHover(null)}
        />

        {/* Sensor Cluster — Skills */}
        <SensorModule
          position={[-7, 0, 0]}
          onClick={() => handleClick('skills')}
          hovered={hoveredModule === 'skills'}
          onPointerOver={() => handleHover('skills')}
          onPointerOut={() => handleHover(null)}
        />

        {/* Education — Power module */}
        <EducationModule
          position={[0, 0, 7]}
          onClick={() => handleClick('education')}
          hovered={hoveredModule === 'education'}
          onPointerOver={() => handleHover('education')}
          onPointerOut={() => handleHover(null)}
        />

        {/* Contact terminal */}
        <ContactTerminal
          position={[0, 0, -7]}
          onClick={() => handleClick('contact')}
          hovered={hoveredModule === 'contact'}
          onPointerOver={() => handleHover('contact')}
          onPointerOut={() => handleHover(null)}
        />
      </Suspense>
    </Canvas>
  );
}
