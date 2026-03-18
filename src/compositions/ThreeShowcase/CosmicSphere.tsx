import React, { useMemo, useRef, useEffect } from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SimplexNoise } from '../../utils/noise';

const SPHERE_DETAIL = 64;
const NOISE_SCALE = 1.8;
const DISPLACEMENT_STRENGTH = 0.35;
const ORBIT_SPEED = 0.008;
const PULSE_SPEED = 0.04;
const PULSE_AMPLITUDE = 0.08;
const COLOR_SHIFT_SPEED = 0.003;
const STAR_COUNT = 1200;
const STAR_SPREAD = 12;

const COLOR_STOPS: [number, number, number][] = [
  [0.3, 0.0, 0.5],
  [0.1, 0.2, 0.8],
  [0.0, 0.6, 0.8],
  [0.2, 0.0, 0.6],
];

function lerpColor3(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function getShiftedColor(frame: number): THREE.Color {
  const t = (frame * COLOR_SHIFT_SPEED) % 1;
  const segments = COLOR_STOPS.length;
  const segIndex = Math.floor(t * segments) % segments;
  const nextIndex = (segIndex + 1) % segments;
  const localT = (t * segments) % 1;
  const [r, g, b] = lerpColor3(COLOR_STOPS[segIndex], COLOR_STOPS[nextIndex], localT);
  return new THREE.Color(r, g, b);
}

const noise = new SimplexNoise(42);

function displaceSphere(
  geometry: THREE.IcosahedronGeometry,
  frame: number,
): void {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const count = position.count;
  const time = frame * 0.015;

  for (let i = 0; i < count; i++) {
    const nx = normal.getX(i);
    const ny = normal.getY(i);
    const nz = normal.getZ(i);

    const noiseVal =
      noise.fbm(nx * NOISE_SCALE + time, ny * NOISE_SCALE + time * 0.7, 4, 2, 0.5) *
      DISPLACEMENT_STRENGTH;

    const baseRadius = 1;
    const r = baseRadius + noiseVal;

    position.setXYZ(i, nx * r, ny * r, nz * r);
  }

  position.needsUpdate = true;
  geometry.computeVertexNormals();
}

const StarField: React.FC = () => {
  const points = useMemo(() => {
    const positions = new Float32Array(STAR_COUNT * 3);
    const sizes = new Float32Array(STAR_COUNT);
    const rng = mulberry32(123);

    for (let i = 0; i < STAR_COUNT; i++) {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const radius = 3 + rng() * STAR_SPREAD;

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      sizes[i] = 0.02 + rng() * 0.06;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    return geometry;
  }, []);

  const material = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.04,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  );

  return <points geometry={points} material={material} />;
};

const DisplacedSphere: React.FC<{ frame: number }> = ({ frame }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  const baseGeometry = useMemo(() => {
    return new THREE.IcosahedronGeometry(1, SPHERE_DETAIL);
  }, []);

  const geometry = useMemo(() => {
    const geo = baseGeometry.clone();
    displaceSphere(geo, frame);
    return geo;
  }, [baseGeometry, frame]);

  const color = useMemo(() => getShiftedColor(frame), [frame]);
  const pulseScale = 1 + Math.sin(frame * PULSE_SPEED) * PULSE_AMPLITUDE;

  useEffect(() => {
    if (meshRef.current) {
      meshRef.current.scale.setScalar(pulseScale);
    }
  }, [pulseScale]);

  return (
    <mesh ref={meshRef} geometry={geometry}>
      <meshPhysicalMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.6}
        metalness={0.3}
        roughness={0.4}
        clearcoat={0.5}
        clearcoatRoughness={0.2}
        toneMapped={false}
      />
    </mesh>
  );
};

const CameraController: React.FC<{ frame: number }> = ({ frame }) => {
  const { camera } = useThree();

  useEffect(() => {
    const angle = frame * ORBIT_SPEED;
    const radius = 3.5;
    const elevation = Math.sin(frame * 0.005) * 0.5;

    camera.position.set(
      Math.cos(angle) * radius,
      elevation,
      Math.sin(angle) * radius,
    );
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, frame]);

  return null;
};

const SceneContent: React.FC<{ frame: number }> = ({ frame }) => {
  return (
    <>
      <color attach="background" args={[0, 0, 0]} />
      <CameraController frame={frame} />

      <ambientLight intensity={0.15} color={0x404060} />
      <directionalLight position={[5, 3, 2]} intensity={1.8} color={0xffaa44} />
      <directionalLight position={[-4, -2, -3]} intensity={0.6} color={0x4488ff} />
      <pointLight position={[0, 0, 0]} intensity={0.5} color={0xffffff} distance={6} />

      <DisplacedSphere frame={frame} />
      <StarField />
    </>
  );
};

export const CosmicSphere: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  return (
    <ThreeCanvas width={width} height={height}>
      <SceneContent frame={frame} />
    </ThreeCanvas>
  );
};

function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
