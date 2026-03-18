import React, { useMemo } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

const CRYSTAL_COUNT = 20;
const EMERGE_DURATION = 100; // frames for crystals to rise

/**
 * Deterministic pseudo-random number from a seed.
 * Returns a value in [0, 1).
 */
function seededRandom(seed: number): number {
  return ((Math.sin(seed * 12.9898) * 43758.5453) % 1 + 1) % 1;
}

/** Pre-computed crystal data kept stable across frames. */
interface CrystalData {
  x: number;
  z: number;
  height: number;
  radiusTop: number;
  radiusBottom: number;
  tiltX: number;
  tiltZ: number;
  hue: number;
  swayPhase: number;
  swayAmplitude: number;
}

function generateCrystals(count: number): CrystalData[] {
  const crystals: CrystalData[] = [];
  for (let i = 0; i < count; i++) {
    const r0 = seededRandom(i * 7 + 1);
    const r1 = seededRandom(i * 7 + 2);
    const r2 = seededRandom(i * 7 + 3);
    const r3 = seededRandom(i * 7 + 4);
    const r4 = seededRandom(i * 7 + 5);
    const r5 = seededRandom(i * 7 + 6);
    const r6 = seededRandom(i * 7 + 7);

    // Cluster: 60% near center, 40% spread wider
    const spread = r0 < 0.6 ? 2.5 : 5.5;
    const angle = r1 * Math.PI * 2;
    const dist = r2 * spread;

    crystals.push({
      x: Math.cos(angle) * dist,
      z: Math.sin(angle) * dist,
      height: 2 + r3 * 6, // 2–8 units
      radiusTop: 0.02 + r4 * 0.1, // narrow tip
      radiusBottom: 0.2 + r4 * 0.6, // 0.2–0.8
      tiltX: (r5 - 0.5) * 0.25,
      tiltZ: (r6 - 0.5) * 0.25,
      hue: [0.78, 0.52, 0.92, 0.85, 0.55][i % 5]!, // purples, cyans, pinks
      swayPhase: r1 * Math.PI * 2,
      swayAmplitude: 0.01 + r3 * 0.015,
    });
  }
  return crystals;
}

/**
 * A single crystal formation with emerge and sway animation.
 */
const Crystal: React.FC<{
  data: CrystalData;
  frame: number;
  index: number;
}> = ({ data, frame, index }) => {
  // Stagger emergence: each crystal starts a few frames apart
  const emergeOffset = index * 2;
  const emergeProgress = Math.min(1, Math.max(0, (frame - emergeOffset) / EMERGE_DURATION));
  const easeOut = 1 - Math.pow(1 - emergeProgress, 3); // cubic ease-out

  const scaleY = easeOut;
  const scaleXZ = 0.6 + easeOut * 0.4;

  // Gentle sway after emerged
  const swayX = data.tiltX + Math.sin(frame * 0.015 + data.swayPhase) * data.swayAmplitude;
  const swayZ = data.tiltZ + Math.cos(frame * 0.012 + data.swayPhase) * data.swayAmplitude;

  const geometry = useMemo(
    () => new THREE.CylinderGeometry(data.radiusTop, data.radiusBottom, data.height, 6, 1),
    [data.radiusTop, data.radiusBottom, data.height],
  );

  const color = useMemo(() => new THREE.Color().setHSL(data.hue, 0.6, 0.45), [data.hue]);
  const emissiveColor = useMemo(() => new THREE.Color().setHSL(data.hue, 0.8, 0.25), [data.hue]);

  // Position the crystal so its base sits on y=0
  const yPos = (data.height * scaleY) / 2;

  return (
    <mesh
      geometry={geometry}
      position={[data.x, yPos, data.z]}
      rotation={[swayX, 0, swayZ]}
      scale={[scaleXZ, scaleY, scaleXZ]}
    >
      <meshPhysicalMaterial
        color={color}
        emissive={emissiveColor}
        emissiveIntensity={0.3}
        transmission={0.6}
        roughness={0.1}
        metalness={0.3}
        thickness={1.5}
        transparent
        opacity={0.85}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};

/**
 * Dark ground plane beneath the crystals.
 */
const GroundPlane: React.FC = () => {
  const geometry = useMemo(() => new THREE.PlaneGeometry(30, 30), []);

  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
      <meshStandardMaterial color="#0d0d14" roughness={0.9} metalness={0.1} />
    </mesh>
  );
};

/**
 * Lighting rig with pulsing colored point lights at crystal bases.
 */
const CrystalLighting: React.FC<{ frame: number }> = ({ frame }) => {
  const purplePulse = 0.6 + Math.sin(frame * 0.04) * 0.4;
  const cyanPulse = 0.6 + Math.sin(frame * 0.05 + 1.5) * 0.4;

  return (
    <>
      {/* Main overhead light — warm white */}
      <pointLight color="#fff0dd" intensity={2.0} position={[0, 12, 0]} distance={30} />
      {/* Purple accent from one side */}
      <pointLight
        color="#9944ff"
        intensity={purplePulse * 1.5}
        position={[-3, 0.5, -2]}
        distance={15}
      />
      {/* Cyan accent from the other side */}
      <pointLight
        color="#00ccff"
        intensity={cyanPulse * 1.5}
        position={[3, 0.5, 2]}
        distance={15}
      />
      {/* Subtle ambient */}
      <ambientLight intensity={0.08} />
    </>
  );
};

/**
 * Slow push-in camera from slightly above, looking down at crystals.
 */
const PushInCamera: React.FC<{ frame: number }> = ({ frame }) => {
  const { camera } = useThree();

  const startZ = 14;
  const endZ = 7;
  const progress = Math.min(1, frame / 300);
  const eased = progress * (2 - progress); // ease-out quadratic
  const camZ = startZ - (startZ - endZ) * eased;

  const camY = 6 - eased * 1.5;

  camera.position.set(0, camY, camZ);
  camera.lookAt(0, 1.5, 0);

  return null;
};

/**
 * All scene contents rendered inside ThreeCanvas.
 */
const SceneContent: React.FC<{ frame: number }> = ({ frame }) => {
  const crystals = useMemo(() => generateCrystals(CRYSTAL_COUNT), []);

  return (
    <>
      <color attach="background" args={['#050510']} />

      <PushInCamera frame={frame} />
      <CrystalLighting frame={frame} />
      <GroundPlane />

      {crystals.map((crystal, i) => (
        <Crystal key={i} data={crystal} frame={frame} index={i} />
      ))}
    </>
  );
};

export const CrystalLandscape: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  return (
    <ThreeCanvas width={width} height={height}>
      <SceneContent frame={frame} />
    </ThreeCanvas>
  );
};
