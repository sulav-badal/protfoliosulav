import { useRef, useEffect } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

// ============================================================
// CAMERA POSITIONS — edit target positions per module here
// ============================================================
export const CAM_POSITIONS = {
  overview: {
    position: new THREE.Vector3(0, 14, 18),
    target:   new THREE.Vector3(0, 0, 0),
  },
  boot: {
    position: new THREE.Vector3(0, 22, 30),
    target:   new THREE.Vector3(0, 0, 0),
  },
  about: {
    position: new THREE.Vector3(0, 5, 8),
    target:   new THREE.Vector3(0, 0, 0),
  },
  projects: {
    position: new THREE.Vector3(10, 6, 6),
    target:   new THREE.Vector3(7, 0, 0),
  },
  skills: {
    position: new THREE.Vector3(-10, 6, 6),
    target:   new THREE.Vector3(-7, 0, 0),
  },
  education: {
    position: new THREE.Vector3(0, 6, 14),
    target:   new THREE.Vector3(0, 0, 7),
  },
  contact: {
    position: new THREE.Vector3(0, 6, -14),
    target:   new THREE.Vector3(0, 0, -7),
  },
};

// Smooth lerp speed — lower = slower/smoother, higher = snappier
const LERP_SPEED = 0.045;

export function CameraController({ activeModule, isBooting }) {
  const { camera } = useThree();
  const orbitRef = useRef();
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const currentPos = useRef(new THREE.Vector3());
  const currentLook = useRef(new THREE.Vector3());
  const initialized = useRef(false);

  // Set initial camera for boot sequence
  useEffect(() => {
    if (!initialized.current) {
      camera.position.copy(CAM_POSITIONS.boot.position);
      currentPos.current.copy(CAM_POSITIONS.boot.position);
      currentLook.current.copy(CAM_POSITIONS.boot.target);
      initialized.current = true;
    }
  }, [camera]);

  // Update target when module changes
  useEffect(() => {
    const key = isBooting ? 'boot' : (activeModule || 'overview');
    const cam = CAM_POSITIONS[key] || CAM_POSITIONS.overview;
    targetPos.current.copy(cam.position);
    targetLook.current.copy(cam.target);
  }, [activeModule, isBooting]);

  useFrame(() => {
    // Lerp camera position
    currentPos.current.lerp(targetPos.current, LERP_SPEED);
    currentLook.current.lerp(targetLook.current, LERP_SPEED);

    camera.position.copy(currentPos.current);

    if (orbitRef.current) {
      orbitRef.current.target.copy(currentLook.current);
      orbitRef.current.update();
    }
  });

  return (
    <OrbitControls
      ref={orbitRef}
      // ---- Orbit limits — adjust for UX comfort ----
      enablePan={false}
      enableZoom={true}
      enableRotate={!isBooting}
      minPolarAngle={Math.PI / 8}
      maxPolarAngle={Math.PI / 2.2}
      minDistance={5}
      maxDistance={30}
      rotateSpeed={0.4}
      zoomSpeed={0.6}
      autoRotate={!activeModule && !isBooting}
      autoRotateSpeed={0.25}
      makeDefault
    />
  );
}
