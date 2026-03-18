import React, { useMemo, useRef } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';

const HELIX_RUNGS = 40;
const HELIX_TWIST = 0.35;
const BASE_RADIUS = 2;
const RUNG_SPACING = 0.45;
const SPHERE_RADIUS = 0.15;
const RUNG_CYLINDER_RADIUS = 0.03;
const TOTAL_HEIGHT = HELIX_RUNGS * RUNG_SPACING;

interface HelixSphere {
  position: [number, number, number];
  strand: 1 | 2;
  index: number;
}

interface HelixRung {
  start: [number, number, number];
  end: [number, number, number];
  midpoint: [number, number, number];
  length: number;
  rotation: [number, number, number];
}

function buildHelixGeometry(helixRadius: number): {
  spheres: HelixSphere[];
  rungs: HelixRung[];
} {
  const spheres: HelixSphere[] = [];
  const rungs: HelixRung[] = [];

  for (let i = 0; i < HELIX_RUNGS; i++) {
    const y = i * RUNG_SPACING - TOTAL_HEIGHT / 2;
    const angle1 = i * HELIX_TWIST;
    const angle2 = angle1 + Math.PI;

    const x1 = Math.cos(angle1) * helixRadius;
    const z1 = Math.sin(angle1) * helixRadius;
    const x2 = Math.cos(angle2) * helixRadius;
    const z2 = Math.sin(angle2) * helixRadius;

    spheres.push({ position: [x1, y, z1], strand: 1, index: i });
    spheres.push({ position: [x2, y, z2], strand: 2, index: i });

    const dx = x2 - x1;
    const dz = z2 - z1;
    const length = Math.sqrt(dx * dx + dz * dz);
    const midX = (x1 + x2) / 2;
    const midZ = (z1 + z2) / 2;
    const rotY = Math.atan2(dz, dx);

    rungs.push({
      start: [x1, y, z1],
      end: [x2, y, z2],
      midpoint: [midX, y, midZ],
      length,
      rotation: [0, 0, Math.PI / 2],
    });
  }

  return { spheres, rungs };
}

const HelixSphereInstance: React.FC<{
  position: [number, number, number];
  strand: 1 | 2;
  index: number;
  frame: number;
}> = ({ position, strand, index, frame }) => {
  const emissiveIntensity = useMemo(() => {
    const wave = Math.sin(frame * 0.06 + index * 0.4);
    return 0.4 + wave * 0.3;
  }, [frame, index]);

  const color = strand === 1 ? '#00ffff' : '#ff00ff';

  return (
    <mesh position={position}>
      <sphereGeometry args={[SPHERE_RADIUS, 16, 16]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={emissiveIntensity}
        roughness={0.3}
        metalness={0.6}
      />
    </mesh>
  );
};

const HelixRungInstance: React.FC<{
  rung: HelixRung;
}> = ({ rung }) => {
  const direction = useMemo(() => {
    const dir = new THREE.Vector3(
      rung.end[0] - rung.start[0],
      rung.end[1] - rung.start[1],
      rung.end[2] - rung.start[2],
    );
    return dir.normalize();
  }, [rung.start, rung.end]);

  const quaternion = useMemo(() => {
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
    return q;
  }, [direction]);

  return (
    <mesh position={rung.midpoint} quaternion={quaternion}>
      <cylinderGeometry args={[RUNG_CYLINDER_RADIUS, RUNG_CYLINDER_RADIUS, rung.length, 8]} />
      <meshStandardMaterial
        color="#ffffff"
        emissive="#ffffff"
        emissiveIntensity={0.2}
        roughness={0.5}
        metalness={0.3}
        transparent
        opacity={0.7}
      />
    </mesh>
  );
};

const SceneContent: React.FC<{ frame: number }> = ({ frame }) => {
  const groupRef = useRef<THREE.Group>(null);

  const helixRadius = BASE_RADIUS + Math.sin(frame * 0.03) * 0.3;
  const rotationY = frame * 0.015;

  const { spheres, rungs } = useMemo(
    () => buildHelixGeometry(helixRadius),
    [helixRadius],
  );

  const cameraPosition = useMemo((): [number, number, number] => {
    const orbitAngle = frame * 0.005;
    const camRadius = 12;
    const camY = Math.sin(frame * 0.008) * 2;
    return [
      Math.cos(orbitAngle) * camRadius,
      camY,
      Math.sin(orbitAngle) * camRadius,
    ];
  }, [frame]);

  return (
    <>
      <perspectiveCamera
        position={cameraPosition}
        fov={50}
        near={0.1}
        far={100}
        onUpdate={(self: THREE.PerspectiveCamera) => self.lookAt(0, 0, 0)}
      />

      <ambientLight intensity={0.3} />
      <pointLight position={[6, 4, 6]} color="#00ffff" intensity={80} distance={30} />
      <pointLight position={[-6, -4, -6]} color="#ff00ff" intensity={80} distance={30} />

      <group ref={groupRef} rotation={[0, rotationY, 0]}>
        {spheres.map((s, i) => (
          <HelixSphereInstance
            key={`sphere-${i}`}
            position={s.position}
            strand={s.strand}
            index={s.index}
            frame={frame}
          />
        ))}
        {rungs.map((r, i) => (
          <HelixRungInstance key={`rung-${i}`} rung={r} />
        ))}
      </group>
    </>
  );
};

export const DNAHelix: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();

  const sceneFrames = durationInFrames > 0 ? durationInFrames : 300;
  const textShowStart = sceneFrames - 90;
  const showText = frame >= textShowStart;

  const textOpacity = showText
    ? interpolate(frame, [textShowStart, textShowStart + 40], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000' }}>
      <ThreeCanvas width={width} height={height}>
        <SceneContent frame={frame} />
      </ThreeCanvas>

      {showText && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              opacity: textOpacity,
              fontSize: 64,
              fontWeight: 700,
              fontFamily: "'Inter', system-ui, sans-serif",
              color: '#ffffff',
              textAlign: 'center',
              textShadow:
                '0 0 20px rgba(0, 255, 255, 0.8), 0 0 40px rgba(255, 0, 255, 0.6)',
              letterSpacing: '6px',
            }}
          >
            Three.js × Remotion
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
