import React, { useMemo, useEffect } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

const STAR_COUNT = 6000;
const DUST_COUNT = 3000;
const MAX_RADIUS = 5;
const SPIRAL_ARMS = 3;
const ARM_SPREAD = 0.4;
const DISK_THICKNESS = 0.25;
const ROTATION_SPEED = 0.004;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const CAMERA_START_DISTANCE = 6;
const CAMERA_END_DISTANCE = 10;
const CAMERA_TILT_SPEED = 0.002;

function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateGalaxyStars(): {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
} {
  const positions = new Float32Array(STAR_COUNT * 3);
  const colors = new Float32Array(STAR_COUNT * 3);
  const sizes = new Float32Array(STAR_COUNT);
  const rng = mulberry32(777);

  const innerColor = new THREE.Color(1.0, 0.95, 0.8);
  const outerColor = new THREE.Color(0.3, 0.2, 0.8);
  const armColors = [
    new THREE.Color(0.6, 0.4, 0.9),
    new THREE.Color(0.3, 0.5, 1.0),
    new THREE.Color(0.8, 0.3, 0.6),
  ];
  const mixColor = new THREE.Color();

  for (let i = 0; i < STAR_COUNT; i++) {
    const normalizedIndex = i / STAR_COUNT;
    const radius = Math.sqrt(normalizedIndex) * MAX_RADIUS;

    const armIndex = i % SPIRAL_ARMS;
    const armOffset = (armIndex / SPIRAL_ARMS) * Math.PI * 2;
    const spiralAngle = i * GOLDEN_ANGLE + armOffset;

    const randomOffset = (rng() - 0.5) * ARM_SPREAD * (1 + radius * 0.3);
    const angle = spiralAngle + randomOffset;

    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = (rng() - 0.5) * DISK_THICKNESS * (1 - normalizedIndex * 0.5);

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const t = Math.min(radius / MAX_RADIUS, 1);
    mixColor.copy(innerColor).lerp(outerColor, t);
    const armTint = armColors[armIndex];
    mixColor.lerp(armTint, 0.3 * t);

    const brightnessJitter = 0.7 + rng() * 0.3;
    colors[i * 3] = mixColor.r * brightnessJitter;
    colors[i * 3 + 1] = mixColor.g * brightnessJitter;
    colors[i * 3 + 2] = mixColor.b * brightnessJitter;

    sizes[i] = (1 - t * 0.6) * (0.04 + rng() * 0.04);
  }

  return { positions, colors, sizes };
}

function generateDust(): { positions: Float32Array; colors: Float32Array } {
  const positions = new Float32Array(DUST_COUNT * 3);
  const colors = new Float32Array(DUST_COUNT * 3);
  const rng = mulberry32(999);

  for (let i = 0; i < DUST_COUNT; i++) {
    const normalizedIndex = i / DUST_COUNT;
    const radius = Math.sqrt(normalizedIndex) * MAX_RADIUS * 1.1;

    const armIndex = i % SPIRAL_ARMS;
    const armOffset = (armIndex / SPIRAL_ARMS) * Math.PI * 2;
    const spiralAngle = i * GOLDEN_ANGLE * 1.1 + armOffset;
    const randomOffset = (rng() - 0.5) * ARM_SPREAD * 2;
    const angle = spiralAngle + randomOffset;

    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = (rng() - 0.5) * DISK_THICKNESS * 0.8;
    positions[i * 3 + 2] = Math.sin(angle) * radius;

    const dim = 0.15 + rng() * 0.15;
    colors[i * 3] = dim * 0.6;
    colors[i * 3 + 1] = dim * 0.5;
    colors[i * 3 + 2] = dim;
  }

  return { positions, colors };
}

function generateBackgroundStars(): Float32Array {
  const count = 800;
  const positions = new Float32Array(count * 3);
  const rng = mulberry32(555);

  for (let i = 0; i < count; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const radius = 15 + rng() * 20;

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = radius * Math.cos(phi);
  }

  return positions;
}

const GalaxyStars: React.FC<{ frame: number }> = ({ frame }) => {
  const { geometry, material } = useMemo(() => {
    const data = generateGalaxyStars();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.05,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return { geometry: geo, material: mat };
  }, []);

  const rotation = frame * ROTATION_SPEED;

  return (
    <points geometry={geometry} material={material} rotation={[0, rotation, 0]} />
  );
};

const DustLayer: React.FC<{ frame: number }> = ({ frame }) => {
  const { geometry, material } = useMemo(() => {
    const data = generateDust();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.02,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return { geometry: geo, material: mat };
  }, []);

  const rotation = frame * ROTATION_SPEED * 0.8;

  return (
    <points geometry={geometry} material={material} rotation={[0, rotation, 0]} />
  );
};

const BackgroundStars: React.FC = () => {
  const { geometry, material } = useMemo(() => {
    const positions = generateBackgroundStars();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.08,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    return { geometry: geo, material: mat };
  }, []);

  return <points geometry={geometry} material={material} />;
};

const CameraController: React.FC<{ frame: number }> = ({ frame }) => {
  const { camera } = useThree();

  useEffect(() => {
    const pullbackT = Math.min(frame / 600, 1);
    const distance =
      CAMERA_START_DISTANCE + (CAMERA_END_DISTANCE - CAMERA_START_DISTANCE) * pullbackT;

    const tiltAngle = Math.PI * 0.25 + Math.sin(frame * CAMERA_TILT_SPEED) * 0.15;
    const orbitAngle = frame * 0.002;

    camera.position.set(
      Math.cos(orbitAngle) * distance * Math.cos(tiltAngle),
      distance * Math.sin(tiltAngle),
      Math.sin(orbitAngle) * distance * Math.cos(tiltAngle),
    );
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, frame]);

  return null;
};

const SceneContent: React.FC<{ frame: number }> = ({ frame }) => {
  return (
    <>
      <color attach="background" args={[0x02 / 255, 0x02 / 255, 0x08 / 255]} />
      <CameraController frame={frame} />

      <ambientLight intensity={0.1} color={0x222244} />
      <pointLight position={[0, 0, 0]} intensity={1.2} color={0xffeedd} distance={8} />

      <GalaxyStars frame={frame} />
      <DustLayer frame={frame} />
      <BackgroundStars />
    </>
  );
};

export const ParticleGalaxy: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  return (
    <ThreeCanvas width={width} height={height}>
      <SceneContent frame={frame} />
    </ThreeCanvas>
  );
};
