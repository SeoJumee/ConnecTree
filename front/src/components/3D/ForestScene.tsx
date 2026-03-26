'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useRef } from 'react';
import type { ConnectionNode, User } from '@/types/garden';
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
  mergedUsers: Record<string, User>;
  camTarget: CameraTarget;
  forestRadius: number;
  onClearTarget: () => void;
}

function CameraController({
  searchTarget,
  forestRadius,
}: {
  searchTarget: CameraTarget;
  forestRadius: number;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);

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
      maxDistance={forestRadius * 1.8 || 1000}
      minDistance={120}
      maxPolarAngle={Math.PI / 2 - 0.1}
      minPolarAngle={0.4}
    />
  );
}

export default function ForestScene({
  currentNodes,
  activeSubTab,
  mergedUsers,
  camTarget,
  forestRadius,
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
      <CameraController searchTarget={camTarget} forestRadius={forestRadius} />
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
          onSelect={() => {}}
          onPointerDown={() => {}}
        />
      ))}
    </Canvas>
  );
}
