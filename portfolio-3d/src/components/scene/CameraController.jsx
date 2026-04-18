import { useRef, useEffect } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

// ─── CAMERA POSITIONS ────────────────────────────────────────
// Edit position/target per section here
export const CAM_POSITIONS = {
  // Boot: very close, almost on the PCB surface — cinematic reveal
  boot: {
    position: new THREE.Vector3(2.5, 1.8, 5),
    target:   new THREE.Vector3(0, 0, 0),
  },
  // Full lab overview — pulled back and up
  overview: {
    position: new THREE.Vector3(0, 13, 20),
    target:   new THREE.Vector3(0, -0.5, 0),
  },
  about: {
    position: new THREE.Vector3(0, 5, 9),
    target:   new THREE.Vector3(0, 0.2, 0),
  },
  projects: {
    position: new THREE.Vector3(12, 6, 5),
    target:   new THREE.Vector3(8, 0.5, 0),
  },
  skills: {
    position: new THREE.Vector3(-12, 6, 5),
    target:   new THREE.Vector3(-8, 0, 0),
  },
  education: {
    position: new THREE.Vector3(2, 7, 15),
    target:   new THREE.Vector3(0, 0, 7),
  },
  contact: {
    position: new THREE.Vector3(2, 7, -14),
    target:   new THREE.Vector3(0, 0, -8),
  },
};

// Lower = smoother/slower lerp; higher = snappier
const LERP_SPEED = 0.038;

export function CameraController({ activeModule, isBooting }) {
  const { camera } = useThree();
  const orbitRef   = useRef();
  const targetPos  = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const curPos     = useRef(new THREE.Vector3());
  const curLook    = useRef(new THREE.Vector3());
  const ready      = useRef(false);

  // Place camera at boot position on first render
  useEffect(() => {
    if (!ready.current) {
      camera.position.copy(CAM_POSITIONS.boot.position);
      curPos.current.copy(CAM_POSITIONS.boot.position);
      curLook.current.copy(CAM_POSITIONS.boot.target);
      targetPos.current.copy(CAM_POSITIONS.boot.position);
      targetLook.current.copy(CAM_POSITIONS.boot.target);
      ready.current = true;
    }
  }, [camera]);

  // Update target whenever module or boot phase changes
  useEffect(() => {
    const key = isBooting
      ? 'boot'
      : (activeModule ? activeModule : 'overview');
    const cam = CAM_POSITIONS[key] ?? CAM_POSITIONS.overview;
    targetPos.current.copy(cam.position);
    targetLook.current.copy(cam.target);
  }, [activeModule, isBooting]);

  // Every frame: smooth lerp camera → target
  useFrame(() => {
    curPos.current.lerp(targetPos.current, LERP_SPEED);
    curLook.current.lerp(targetLook.current, LERP_SPEED);
    camera.position.copy(curPos.current);
    if (orbitRef.current) {
      orbitRef.current.target.copy(curLook.current);
      orbitRef.current.update();
    }
  });

  return (
    <OrbitControls
      ref={orbitRef}
      enablePan={false}
      enableZoom={true}
      enableRotate={!isBooting}
      minPolarAngle={Math.PI / 10}
      maxPolarAngle={Math.PI / 2.1}
      minDistance={4}
      maxDistance={32}
      rotateSpeed={0.35}
      zoomSpeed={0.7}
      // Slow auto-rotate in overview
      autoRotate={!activeModule && !isBooting}
      autoRotateSpeed={0.2}
      makeDefault
    />
  );
}
