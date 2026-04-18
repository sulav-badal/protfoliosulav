import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { LED } from './CircuitBoard';
import { THEME } from '../../data/content';

// Industrial-style robotic arm — PROJECTS module
export function RoboticArm({ position = [8, 0, 0], onClick, hovered, onPointerOver, onPointerOut }) {
  const baseRotRef  = useRef();
  const shoulder1Ref = useRef();
  const shoulder2Ref = useRef();
  const elbowRef    = useRef();
  const wristRef    = useRef();
  const clawLRef    = useRef();
  const clawRRef    = useRef();
  const glowRef     = useRef();

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (baseRotRef.current)   baseRotRef.current.rotation.y  = Math.sin(t * 0.28) * 0.55;
    if (shoulder1Ref.current) shoulder1Ref.current.rotation.z = Math.sin(t * 0.55) * 0.28 - 0.1;
    if (shoulder2Ref.current) shoulder2Ref.current.rotation.z = Math.sin(t * 0.7 + 0.8) * 0.32;
    if (elbowRef.current)     elbowRef.current.rotation.z    = Math.sin(t * 0.9 + 1.5) * 0.38;
    if (wristRef.current)     wristRef.current.rotation.y    = t * 0.6;
    // Claw open/close
    const claw = 0.08 + Math.abs(Math.sin(t * 0.8)) * 0.12;
    if (clawLRef.current) clawLRef.current.position.x = -claw;
    if (clawRRef.current) clawRRef.current.position.x =  claw;
    if (glowRef.current)  glowRef.current.material.emissiveIntensity = hovered ? 2 + Math.sin(t*3)*0.5 : 0.4 + Math.sin(t*1.5)*0.2;
  });

  const accent = hovered ? THEME.accent : '#00cc88';

  return (
    <group
      position={position}
      onClick={onClick}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      {/* ── Heavy base plate ── */}
      <mesh position={[0, -0.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.88, 1.0, 0.3, 20]} />
        <meshStandardMaterial color="#111a22" roughness={0.4} metalness={0.75} />
      </mesh>
      <mesh position={[0, -0.28, 0]}>
        <cylinderGeometry args={[0.7, 0.7, 0.06, 20]} />
        <meshStandardMaterial color="#1e3040" roughness={0.2} metalness={0.9} />
      </mesh>

      {/* Glow ring at base */}
      <mesh ref={glowRef} position={[0, -0.26, 0]} rotation-x={-Math.PI/2}>
        <ringGeometry args={[0.65, 0.75, 24]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.4} toneMapped={false} transparent opacity={0.8} />
      </mesh>

      {/* ── Rotating turret ── */}
      <group ref={baseRotRef} position={[0, -0.2, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.38, 0.42, 0.44, 16]} />
          <meshStandardMaterial color="#253545" roughness={0.3} metalness={0.8} />
        </mesh>
        {/* Turret detail rings */}
        {[0.1, -0.1].map((y, i) => (
          <mesh key={i} position={[0, y, 0]}>
            <torusGeometry args={[0.4, 0.025, 6, 20]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.8} toneMapped={false} />
          </mesh>
        ))}

        {/* ── Shoulder pivot ── */}
        <group position={[0, 0.32, 0]}>
          <mesh>
            <sphereGeometry args={[0.3, 14, 14]} />
            <meshStandardMaterial color="#1e3040" roughness={0.25} metalness={0.85} />
          </mesh>

          {/* Shoulder arm 1 */}
          <group ref={shoulder1Ref}>
            {/* Upper arm */}
            <mesh position={[0, 0.65, 0]} castShadow>
              <boxGeometry args={[0.2, 1.1, 0.18]} />
              <meshStandardMaterial color="#1a2e3e" roughness={0.3} metalness={0.8} />
            </mesh>
            {/* Arm detail stripe */}
            <mesh position={[0.1, 0.65, 0]}>
              <boxGeometry args={[0.02, 1.0, 0.16]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.6} toneMapped={false} />
            </mesh>

            {/* ── Elbow joint ── */}
            <group position={[0, 1.25, 0]}>
              <mesh>
                <sphereGeometry args={[0.22, 12, 12]} />
                <meshStandardMaterial color="#253545" roughness={0.2} metalness={0.88} />
              </mesh>

              {/* Shoulder arm 2 */}
              <group ref={shoulder2Ref}>
                <mesh position={[0, 0.5, 0]} castShadow>
                  <boxGeometry args={[0.16, 0.85, 0.14]} />
                  <meshStandardMaterial color="#1a2e3e" roughness={0.3} metalness={0.78} />
                </mesh>

                {/* ── Elbow 2 ── */}
                <group ref={elbowRef} position={[0, 0.95, 0]}>
                  <mesh>
                    <sphereGeometry args={[0.18, 12, 12]} />
                    <meshStandardMaterial color="#253545" roughness={0.2} metalness={0.88} />
                  </mesh>

                  {/* Forearm */}
                  <mesh position={[0, 0.38, 0]} castShadow>
                    <boxGeometry args={[0.12, 0.6, 0.12]} />
                    <meshStandardMaterial color="#1a2e3e" roughness={0.3} metalness={0.8} />
                  </mesh>

                  {/* ── Wrist + tool head ── */}
                  <group ref={wristRef} position={[0, 0.72, 0]}>
                    <mesh>
                      <cylinderGeometry args={[0.12, 0.14, 0.18, 10]} />
                      <meshStandardMaterial color="#0d1e2c" roughness={0.2} metalness={0.9} />
                    </mesh>

                    {/* Glow wrist ring */}
                    <mesh>
                      <torusGeometry args={[0.13, 0.018, 6, 16]} />
                      <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={hovered ? 3 : 1} toneMapped={false} />
                    </mesh>

                    {/* ── Gripper claws ── */}
                    <group ref={clawLRef} position={[-0.08, 0.15, 0]}>
                      <mesh castShadow>
                        <boxGeometry args={[0.06, 0.28, 0.06]} />
                        <meshStandardMaterial color="#2a4050" roughness={0.3} metalness={0.8} />
                      </mesh>
                      <mesh position={[0, -0.16, 0.04]}>
                        <boxGeometry args={[0.055, 0.06, 0.1]} />
                        <meshStandardMaterial color="#1e3040" roughness={0.2} metalness={0.9} />
                      </mesh>
                    </group>
                    <group ref={clawRRef} position={[0.08, 0.15, 0]}>
                      <mesh castShadow>
                        <boxGeometry args={[0.06, 0.28, 0.06]} />
                        <meshStandardMaterial color="#2a4050" roughness={0.3} metalness={0.8} />
                      </mesh>
                      <mesh position={[0, -0.16, 0.04]}>
                        <boxGeometry args={[0.055, 0.06, 0.1]} />
                        <meshStandardMaterial color="#1e3040" roughness={0.2} metalness={0.9} />
                      </mesh>
                    </group>

                    {/* Tool tip glow */}
                    <mesh position={[0, 0.3, 0]}>
                      <sphereGeometry args={[0.055, 8, 8]} />
                      <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={hovered ? 5 : 2} toneMapped={false} />
                    </mesh>
                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>

      {/* Base LEDs */}
      <LED position={[0.6, -0.38, 0.4]}  color="#00ff44" on blinkSpeed={1.2} />
      <LED position={[-0.6, -0.38, 0.4]} color="#ffaa00" on blinkSpeed={0.7} />
      <LED position={[0, -0.38, 0.7]}    color={accent}  on blinkSpeed={hovered ? 4 : 0.3} />

      {hovered && (
        <Text position={[0, 2.5, 0]} fontSize={0.18} color={THEME.accent} anchorX="center" anchorY="middle">
          ◈ PROJECTS ◈
        </Text>
      )}
    </group>
  );
}
