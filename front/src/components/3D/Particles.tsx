import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function Particles({ count = 1000 }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummyRef = useRef(new THREE.Object3D());

  const [particles] = useState(() => {
    return Array.from({ length: count }, () => ({
      x: Math.random() * 1600 - 800,
      y: Math.random() * 600,
      z: Math.random() * 1600 - 800,
      speedY: Math.random() * 0.2 + 0.35,
      speedX: (Math.random() - 0.2) * 0.08,
      speedZ: (Math.random() - 0.5) * 0.08,
      rotSpeed: (Math.random() - 0.5) * 0.15,
      swayFreq: Math.random() * 0.8 + 0.3,
      swayAmp: Math.random() * 0.2 + 0.1,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      rz: Math.random() * Math.PI,
      color: Math.random() > 0.4 ? new THREE.Color('#FFC0CB') : new THREE.Color('#74C365'),
    }));
  });

  useEffect(() => {
    if (!meshRef.current) return;

    const mesh = meshRef.current;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    particles.forEach((p, i) => {
      dummyRef.current.position.set(p.x, p.y, p.z);
      dummyRef.current.rotation.set(p.rx, p.ry, p.rz);
      dummyRef.current.updateMatrix();
      mesh.setMatrixAt(i, dummyRef.current.matrix);
      mesh.setColorAt(i, p.color);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [particles]);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const mesh = meshRef.current;
    const time = clock.getElapsedTime();

    particles.forEach((p, i) => {
      p.y -= p.speedY;
      p.x += p.speedX + Math.sin(time * p.swayFreq + p.y * 0.02) * p.swayAmp;
      p.z += p.speedZ + Math.cos(time * p.swayFreq * 0.8 + p.x * 0.02) * p.swayAmp;
      p.rx += p.rotSpeed;
      p.ry += p.rotSpeed * 0.5;
      p.rz += p.rotSpeed * 0.7;

      if (p.y < -30) {
        p.y = 500;
        p.x = Math.random() * 1600 - 800;
        p.z = Math.random() * 1600 - 800;
      }

      dummyRef.current.position.set(p.x, p.y, p.z);
      dummyRef.current.rotation.set(p.rx, p.ry, p.rz);
      dummyRef.current.updateMatrix();
      mesh.setMatrixAt(i, dummyRef.current.matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <planeGeometry args={[4.5, 4.5]} />
      <meshBasicMaterial transparent opacity={0.9} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}
