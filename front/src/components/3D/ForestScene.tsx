'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useEffect, useRef } from 'react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { ConnectionNode, GardenUser } from '@/types/garden';
import Environment from '@/components/3D/Environment';
import Bunny from '@/components/3D/Bunny';
import Particles from '@/components/3D/Particles';
import Tree from '@/components/3D/Tree/Tree';

type CameraTarget = {
  pos: THREE.Vector3;
  lookAt: THREE.Vector3;
} | null;

interface ForestSceneProps {
  currentNodes: ConnectionNode[];
  activeSubTab: string;
  mergedUsers: Record<string, GardenUser>;
  camTarget: CameraTarget;
  forestRadius: number;
  guestMode?: boolean;
  lockOverview?: boolean;
  onClearTarget: () => void;
}

function CameraController({
  searchTarget,
  forestRadius,
  guestMode = false,
  lockOverview = false,
}: {
  searchTarget: CameraTarget;
  forestRadius: number;
  guestMode?: boolean;
  lockOverview?: boolean;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const overviewDistance = forestRadius * 0.8 || 1000;
  const lockedPolarAngle = Math.PI / 2 - 0.1;
  const guestStartAzimuth = -Math.PI / 4;

  useEffect(() => {
    if (!lockOverview || !controlsRef.current) {
      return;
    }

    const target = new THREE.Vector3(0, 20, 0);
    const position = new THREE.Vector3()
      .setFromSphericalCoords(overviewDistance, lockedPolarAngle, guestStartAzimuth)
      .add(target);

    camera.position.copy(position);
    controlsRef.current.target.copy(target);
    controlsRef.current.update();
  }, [camera, guestStartAzimuth, lockOverview, lockedPolarAngle, overviewDistance]);

  useFrame(() => {
    if (!controlsRef.current) {
      return;
    }

    const ctrl = controlsRef.current;

    if (searchTarget) {
      camera.position.lerp(searchTarget.pos, 0.08);
      ctrl.target.lerp(searchTarget.lookAt, 0.08);
    } else {
      const limit = forestRadius || 500;
      ctrl.target.x = THREE.MathUtils.clamp(ctrl.target.x, -limit, limit);
      ctrl.target.z = THREE.MathUtils.clamp(ctrl.target.z, -limit, limit);
      ctrl.target.y = THREE.MathUtils.clamp(ctrl.target.y, 0, 40);
    }

    ctrl.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.1}
      enablePan={!lockOverview}
      enableRotate={!lockOverview}
      enableZoom={!lockOverview}
      autoRotate={guestMode && lockOverview}
      autoRotateSpeed={-0.35}
      maxDistance={lockOverview ? overviewDistance : Math.max(overviewDistance * 1.2, 600)}
      minDistance={lockOverview ? overviewDistance : 120}
      maxPolarAngle={lockOverview ? lockedPolarAngle : Math.PI / 2 - 0.1}
      minPolarAngle={lockOverview ? lockedPolarAngle : 0.4}
    />
  );
}

export default function ForestScene({
  currentNodes,
  activeSubTab,
  mergedUsers,
  camTarget,
  forestRadius,
  guestMode = false,
  lockOverview = false,
  onClearTarget,
}: ForestSceneProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [800, 600, 800], fov: 40, far: 50000 }}
      shadows
      onPointerDown={onClearTarget}
      gl={{
        antialias: true,
        alpha: true,
        toneMapping: THREE.NoToneMapping,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
    >
      <CameraController
        searchTarget={camTarget}
        forestRadius={forestRadius}
        guestMode={guestMode}
        lockOverview={lockOverview}
      />
      <Environment />
      <Particles count={500} />
      {Array.from({ length: 12 }).map((_, i) => (
        <Bunny key={i} />
      ))}
      {currentNodes.map((node) => (
        <Tree
          key={`${activeSubTab}-${node.id}`}
          user={mergedUsers[node.id] ?? mergedUsers.me}
          nodeData={node}
          scale={guestMode ? 3 : 1}
          showLabel={!guestMode}
          onSelect={() => {}}
          onPointerDown={() => {}}
        />
      ))}
    </Canvas>
  );
}
