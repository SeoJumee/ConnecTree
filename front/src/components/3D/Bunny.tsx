import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function Bunny() {
  const group = useRef<THREE.Group>(null);

  const [startPos] = useState(
    () => [Math.random() * 400 - 200, 0, Math.random() * 400 - 200] as const,
  );

  const [initialJumpData] = useState(() => ({
    jump: 0,
    speed: 0.045 + Math.random() * 0.02,
    dir: Math.random() * Math.PI * 2,
  }));
  const jumpData = useRef(initialJumpData);

  useFrame(() => {
    if (!group.current) return;
    const data = jumpData.current;
    data.jump += data.speed;
    group.current.position.y = Math.abs(Math.sin(data.jump)) * 10;
    group.current.position.x += Math.cos(data.dir) * 0.8;
    group.current.position.z += Math.sin(data.dir) * 0.8;

    if (Math.abs(group.current.position.x) > 600 || Math.abs(group.current.position.z) > 600) {
      data.dir += Math.PI;
    }
  });

  return (
    <group ref={group} position={startPos}>
      {/* 몸통 */}
      <mesh position={[0, 1.25, 0]}>
        <boxGeometry args={[4, 2.5, 6]} />
        <meshLambertMaterial color={0xffffff} />
      </mesh>

      {/* 머리 */}
      <mesh position={[0, 3, 2.5]}>
        <boxGeometry args={[2.5, 2.5, 2.5]} />
        <meshLambertMaterial color={0xffffff} />

        {/* 눈 */}
        <mesh position={[0.6, 0.2, 1.26]}>
          <boxGeometry args={[0.3, 0.3, 0.3]} />
          <meshBasicMaterial color={0x111111} />
        </mesh>
        <mesh position={[-0.6, 0.2, 1.26]}>
          <boxGeometry args={[0.3, 0.3, 0.3]} />
          <meshBasicMaterial color={0x111111} />
        </mesh>

        {/* 코 */}
        <mesh position={[0, -0.15, 1.3]}>
          <boxGeometry args={[0.3, 0.25, 0.2]} />
          <meshLambertMaterial color={0xffb7c5} />
        </mesh>

        {/* 입 */}
        <mesh position={[0.2, -0.45, 1.26]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.25, 0.05, 8, 12, Math.PI]} />
          <meshBasicMaterial color={0x666666} />
        </mesh>
        <mesh position={[-0.2, -0.45, 1.26]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.25, 0.05, 8, 12, Math.PI]} />
          <meshBasicMaterial color={0x666666} />
        </mesh>
      </mesh>

      {/* 오른쪽 귀 */}
      <mesh position={[0.8, 6, 2]}>
        <boxGeometry args={[0.5, 4, 0.8]} />
        <meshLambertMaterial color={0xffffff} />
        {/* 귀 안쪽 */}
        <mesh position={[0, -0.2, 0.41]}>
          <boxGeometry args={[0.3, 2.5, 0.1]} />
          <meshLambertMaterial color={0xffb7c5} />
        </mesh>
      </mesh>

      {/* 왼쪽 귀 */}
      <mesh position={[-0.8, 6, 2]}>
        <boxGeometry args={[0.5, 4, 0.8]} />
        <meshLambertMaterial color={0xffffff} />
        {/* 귀 안쪽 */}
        <mesh position={[0, -0.2, 0.41]}>
          <boxGeometry args={[0.3, 2.5, 0.1]} />
          <meshLambertMaterial color={0xffb7c5} />
        </mesh>
      </mesh>
    </group>
  );
}
