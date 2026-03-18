import React, { useMemo, useRef } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

const BACKGROUND_COLOR = '#0a0a1a';

interface SceneContentProps {
  frame: number;
}

/**
 * Computes a hue-shifting color based on frame and an offset.
 */
function shiftedColor(frame: number, offset: number): THREE.Color {
  const hue = ((frame * 0.003 + offset) % 1 + 1) % 1;
  return new THREE.Color().setHSL(hue, 0.7, 0.5);
}

/**
 * A single geometric object with a wireframe overlay, rotation, float, and pulse.
 */
const GeometricObject: React.FC<{
  frame: number;
  geometry: THREE.BufferGeometry;
  position: [number, number, number];
  colorOffset: number;
  wireframeColorOffset: number;
  floatPhase: number;
  pulseRate: number;
}> = ({ frame, geometry, position, colorOffset, wireframeColorOffset, floatPhase, pulseRate }) => {
  const solidRef = useRef<THREE.Mesh>(null);
  const wireRef = useRef<THREE.Mesh>(null);

  const rotX = frame * 0.01;
  const rotY = frame * 0.015;
  const rotZ = frame * 0.005;

  const floatY = Math.sin(frame * 0.03 + floatPhase) * 0.3;
  const pulse = 1 + Math.sin(frame * pulseRate) * 0.08;

  const solidColor = useMemo(() => shiftedColor(frame, colorOffset), [frame, colorOffset]);
  const wireColor = useMemo(
    () => shiftedColor(frame, wireframeColorOffset),
    [frame, wireframeColorOffset],
  );

  const pos: [number, number, number] = [position[0], position[1] + floatY, position[2]];

  return (
    <group position={pos} rotation={[rotX, rotY, rotZ]} scale={[pulse, pulse, pulse]}>
      <mesh ref={solidRef} geometry={geometry}>
        <meshPhysicalMaterial
          color={solidColor}
          metalness={0.8}
          roughness={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={wireRef} geometry={geometry} scale={[1.01, 1.01, 1.01]}>
        <meshBasicMaterial color={wireColor} wireframe transparent opacity={0.4} />
      </mesh>
    </group>
  );
};

/**
 * Manages a camera that orbits on the Y axis around the origin.
 */
const OrbitCamera: React.FC<{ frame: number }> = ({ frame }) => {
  const { camera } = useThree();

  const angle = frame * 0.005;
  const radius = 8;
  const camX = Math.sin(angle) * radius;
  const camZ = Math.cos(angle) * radius;
  const camY = 2 + Math.sin(frame * 0.008) * 0.5;

  camera.position.set(camX, camY, camZ);
  camera.lookAt(0, 0, 0);

  return null;
};

/**
 * Three-point lighting setup: key (warm white), fill (cool blue), rim (magenta).
 */
const Lighting: React.FC = () => (
  <>
    {/* Key light — warm white from upper-right */}
    <directionalLight color="#fff5e6" intensity={1.5} position={[5, 5, 3]} />
    {/* Fill light — cool blue from left */}
    <directionalLight color="#4488ff" intensity={0.6} position={[-5, 2, 0]} />
    {/* Rim light — magenta from behind */}
    <pointLight color="#ff44ff" intensity={1.0} position={[0, 3, -6]} />
    {/* Subtle ambient so nothing is pitch black */}
    <ambientLight intensity={0.15} />
  </>
);

/**
 * All scene contents rendered inside ThreeCanvas.
 */
const SceneContent: React.FC<SceneContentProps> = ({ frame }) => {
  const torusKnotGeom = useMemo(() => new THREE.TorusKnotGeometry(1, 0.35, 128, 32), []);
  const icosahedronGeom = useMemo(() => new THREE.IcosahedronGeometry(1.2, 1), []);
  const octahedronGeom = useMemo(() => new THREE.OctahedronGeometry(1.2, 0), []);

  return (
    <>
      <color attach="background" args={[BACKGROUND_COLOR]} />

      <OrbitCamera frame={frame} />
      <Lighting />

      {/* Left — TorusKnot */}
      <GeometricObject
        frame={frame}
        geometry={torusKnotGeom}
        position={[-3.5, 0, 0]}
        colorOffset={0}
        wireframeColorOffset={0.33}
        floatPhase={0}
        pulseRate={0.04}
      />

      {/* Center — Icosahedron */}
      <GeometricObject
        frame={frame}
        geometry={icosahedronGeom}
        position={[0, 0, 0]}
        colorOffset={0.33}
        wireframeColorOffset={0.66}
        floatPhase={Math.PI * 0.66}
        pulseRate={0.05}
      />

      {/* Right — Octahedron */}
      <GeometricObject
        frame={frame}
        geometry={octahedronGeom}
        position={[3.5, 0, 0]}
        colorOffset={0.66}
        wireframeColorOffset={0}
        floatPhase={Math.PI * 1.33}
        pulseRate={0.06}
      />
    </>
  );
};

export const GeometricMorphing: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  return (
    <ThreeCanvas width={width} height={height}>
      <SceneContent frame={frame} />
    </ThreeCanvas>
  );
};
