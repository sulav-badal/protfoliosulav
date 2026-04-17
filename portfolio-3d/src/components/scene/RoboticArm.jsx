import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { LED } from './CircuitBoard';
import { THEME } from '../../data/content';

// Servo joint component
function ServoJoint({ position, size = [0.22, 0.14, 0.14] }) {
  return (
    <mesh position={position} castShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color="#2a3a4a" metalness={0.7} roughness={0.3} />
    </mesh>
  );
}

// Robotic Arm Station — represents Projects section
export function RoboticArm({ position = [7, 0, 0], onClick, hovered, onPointerOver, onPointerOut }) {
  const baseRef = useRef();
  const arm1Ref = useRef();
  const arm2Ref = useRef();
  const clawRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    // Continuous subtle movement
    if (arm1Ref.current) arm1Ref.current.rotation.z = Math.sin(t * 0.7) * 0.25;
    if (arm2Ref.current) arm2Ref.current.rotation.z = Math.sin(t * 0.9 + 1) * 0.3;
    if (clawRef.current) {
      clawRef.current.rotation.y = t * 0.4;
      clawRef.current.rotation.z = Math.sin(t * 1.2) * 0.15;
    }
    if (baseRef.current) baseRef.current.rotation.y = Math.sin(t * 0.3) * 0.4;
  });

  const accentColor = hovered ? THEME.accent : '#00cc88';

  return (
    <group
      position={position}
      onClick={onClick}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      {/* Platform base */}
      <mesh position={[0, -0.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.7, 0.85, 0.22, 16]} />
        <meshStandardMaterial color="#1a2a1a" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Base plate */}
      <mesh position={[0, -0.18, 0]}>
        <cylinderGeometry args={[0.55, 0.55, 0.06, 16]} />
        <meshStandardMaterial color={THEME.metallic} metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Rotating base */}
      <group ref={baseRef} position={[0, -0.12, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.28, 0.3, 0.28, 12]} />
          <meshStandardMaterial color="#253545" metalness={0.75} roughness={0.25} />
        </mesh>

        {/* First arm segment */}
        <group ref={arm1Ref} position={[0, 0.24, 0]}>
          <ServoJoint position={[0, 0, 0]} size={[0.28, 0.18, 0.18]} />
          {/* Arm link */}
          <mesh position={[0, 0.42, 0]} castShadow>
            <boxGeometry args={[0.12, 0.72, 0.1]} />
            <meshStandardMaterial color="#1e3040" metalness={0.6} roughness={0.35} />
          </mesh>
          {/* Elbow joint */}
          <mesh position={[0, 0.78, 0]}>
            <sphereGeometry args={[0.13, 10, 10]} />
            <meshStandardMaterial color={THEME.metallic} metalness={0.8} roughness={0.2} />
          </mesh>

          {/* Second arm segment */}
          <group ref={arm2Ref} position={[0, 0.9, 0]}>
            <ServoJoint position={[0, 0, 0]} size={[0.22, 0.16, 0.16]} />
            <mesh position={[0, 0.35, 0]} castShadow>
              <boxGeometry args={[0.09, 0.6, 0.09]} />
              <meshStandardMaterial color="#1a2a38" metalness={0.65} roughness={0.3} />
            </mesh>

            {/* Wrist joint */}
            <mesh position={[0, 0.65, 0]}>
              <sphereGeometry args={[0.1, 10, 10]} />
              <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={hovered ? 1.5 : 0.4} toneMapped={false} />
            </mesh>

            {/* Claw / end effector */}
            <group ref={clawRef} position={[0, 0.75, 0]}>
              {[-0.09, 0.09].map((x, i) => (
                <mesh key={i} position={[x, 0.08, 0]} rotation-z={x > 0 ? 0.3 : -0.3} castShadow>
                  <boxGeometry args={[0.05, 0.22, 0.05]} />
                  <meshStandardMaterial color="#2a4a3a" metalness={0.7} roughness={0.3} />
                </mesh>
              ))}
              <mesh position={[0, 0.02, 0]}>
                <sphereGeometry args={[0.07, 8, 8]} />
                <meshStandardMaterial
                  color={accentColor}
                  emissive={accentColor}
                  emissiveIntensity={hovered ? 3 : 1}
                  toneMapped={false}
                />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* Base LEDs */}
      <LED position={[0.45, -0.26, 0.3]} color="#00ff44" on blinkSpeed={1.2} />
      <LED position={[-0.45, -0.26, 0.3]} color="#ffaa00" on blinkSpeed={0.8} />

      {/* Hover label */}
      {hovered && (
        <Text position={[0, 1.8, 0]} fontSize={0.14} color={THEME.accent} anchorX="center" anchorY="middle">
          [ PROJECTS ]
        </Text>
      )}
    </group>
  );
}
