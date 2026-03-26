'use client';

import { Html } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import type { ConnectionNode, GardenUser } from '@/types/garden';
import * as S from './Tree.style';

interface TreeProps {
  user: GardenUser;
  nodeData: ConnectionNode;
  scale?: number;
  showLabel?: boolean;
  onSelect?: (user: GardenUser) => void;
  onPointerDown?: (e: ThreeEvent<PointerEvent>, id: string) => void;
}

// 1번 나무 잎사귀
const FIXED_LEAVES = [
  { position: [0, 18, 0] as [number, number, number], radius: 9 },
  { position: [5, 17, 2] as [number, number, number], radius: 7 },
  { position: [-4, 16, -3] as [number, number, number], radius: 7.5 },
  { position: [2, 21, -4] as [number, number, number], radius: 6.5 },
  { position: [-3, 19, 4] as [number, number, number], radius: 7 },
  { position: [4, 16, -2] as [number, number, number], radius: 6.8 },
];

export default function Tree({ user, nodeData, scale = 1, showLabel = true }: TreeProps) {
  return (
    <group position={[nodeData.x, 0, nodeData.z]} scale={scale}>
      {/* 나무 기둥 */}
      <mesh position={[0, 6, 0]} castShadow>
        <cylinderGeometry args={[1.0, 1.8, 12, 12]} />
        <meshLambertMaterial color={0x8b4513} />
      </mesh>
      {/* 1번 나무 */}
      {user.type === 1 &&
        FIXED_LEAVES.map((leaf, i) => (
          <mesh key={i} position={leaf.position} castShadow>
            <sphereGeometry args={[leaf.radius, 16, 12]} />
            <meshLambertMaterial color={user.color} />
          </mesh>
        ))}

      {/* 2번 나무 */}
      {user.type === 2 &&
        [10, 7.5, 5].map((rad, i) => (
          <mesh key={i} position={[0, 15 + i * 6, 0]} scale={[1.4, 0.7, 1.4]} castShadow>
            <sphereGeometry args={[rad, 16, 12]} />
            <meshLambertMaterial color={user.color} />
          </mesh>
        ))}

      {/* 3번 나무 */}
      {user.type === 3 && (
        <mesh position={[0, 18, 0]} castShadow>
          <coneGeometry args={[8, 18, 8]} />
          <meshLambertMaterial color={user.color} />
        </mesh>
      )}

      {/* 이름표 */}
      {showLabel && (
        <Html position={[0, 40, 0]} center zIndexRange={[100, 0]}>
          <S.LabelWrapper>
            <S.NameCard>
              <S.NameText>{user.name}</S.NameText>
            </S.NameCard>
          </S.LabelWrapper>
        </Html>
      )}
    </group>
  );
}
