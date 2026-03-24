import { useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const createEnvironment = () => {
  const staticGrp = new THREE.Group();
  const cloudsGrp = new THREE.Group();

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, '#DDF98C');
  gradient.addColorStop(1, '#A0E84A');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 512);

  const islandTexture = new THREE.CanvasTexture(canvas);
  islandTexture.colorSpace = THREE.SRGBColorSpace;
  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(800, 850, 30, 64),
    new THREE.MeshLambertMaterial({ map: islandTexture, color: 0xffffff }),
  );
  island.position.y = -15.1;
  island.receiveShadow = true;
  staticGrp.add(island);

  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
  });
  const cloudPositions = [
    [-400, 200, -300],
    [600, 280, -200],
    [0, 220, -700],
    [-800, 250, 400],
  ];

  cloudPositions.forEach((pos) => {
    const cloud = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const part = new THREE.Mesh(
        new THREE.SphereGeometry(20 + Math.random() * 15, 16, 16),
        cloudMat,
      );
      part.position.set(i * 18 - 80, Math.random() * 15, Math.random() * 15);
      cloud.add(part);
    }
    cloud.position.set(pos[0], pos[1], pos[2]);
    cloudsGrp.add(cloud);
  });

  const stemGeometries: THREE.BufferGeometry[] = [];
  const grassGeometries: THREE.BufferGeometry[] = [];
  const leafGeometries: THREE.BufferGeometry[] = [];
  const petalGeometriesMap: Record<number, THREE.BufferGeometry[]> = {};
  const centerGeometriesMap: Record<number, THREE.BufferGeometry[]> = {};

  const stemBaseGeo = new THREE.CylinderGeometry(0.15, 0.25, 1, 8);
  stemBaseGeo.translate(0, 0.5, 0);
  const grassBladeGeo = new THREE.BoxGeometry(0.3, 1, 0.3);
  grassBladeGeo.translate(0, 0.5, 0);
  const leafBaseGeo = new THREE.SphereGeometry(0.8, 8, 8);
  const centerBaseGeo = new THREE.SphereGeometry(0.8, 16, 16);
  const petalBaseGeo = new THREE.SphereGeometry(1.0, 12, 12);

  const flowerPalettes = [
    { center: '#FBBF24', petals: '#FFFFFF' },
    { center: '#FBBF24', petals: '#FFFFFF' },
    { center: '#FBBF24', petals: '#FEF08A' },
    { center: '#F59E0B', petals: '#FBCFE8' },
    { center: '#F59E0B', petals: '#BAE6FD' },
  ];

  const stemMat = new THREE.MeshLambertMaterial({ color: 0x8bc34a });
  const grassMat = new THREE.MeshLambertMaterial({ color: 0x8bc34a });

  for (let i = 0; i < 450; i++) {
    const r = Math.random() * 750;
    const theta = Math.random() * Math.PI * 2;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    const isFlower = Math.random() > 0.65;
    const itemMatrix = new THREE.Matrix4();
    itemMatrix.makeTranslation(x, 0, z);

    if (isFlower) {
      const paletteIndex = Math.floor(Math.random() * flowerPalettes.length);
      const stemHeight = 4 + Math.random() * 5;
      const tiltX = (Math.random() - 0.5) * 0.4;
      const tiltZ = (Math.random() - 0.5) * 0.4;
      const flowerScale = 0.7 + Math.random() * 0.5;

      const stemGeo = stemBaseGeo.clone();
      stemGeo.scale(flowerScale, stemHeight * flowerScale, flowerScale);
      stemGeo.applyMatrix4(
        new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tiltX, 0, tiltZ)),
      );
      stemGeo.applyMatrix4(itemMatrix);
      stemGeometries.push(stemGeo);

      const leaf1 = leafBaseGeo.clone();
      leaf1.scale(0.6 * flowerScale, 0.15 * flowerScale, 1.8 * flowerScale);
      leaf1.applyMatrix4(
        new THREE.Matrix4()
          .makeRotationZ(-Math.PI / 4)
          .setPosition(0.6 * flowerScale, stemHeight * 0.3 * flowerScale, 0),
      );
      leaf1.applyMatrix4(
        new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tiltX, 0, tiltZ)),
      );
      leaf1.applyMatrix4(itemMatrix);
      leafGeometries.push(leaf1);

      if (Math.random() > 0.3) {
        const leaf2 = leafBaseGeo.clone();
        leaf2.scale(0.5 * flowerScale, 0.15 * flowerScale, 1.5 * flowerScale);
        leaf2.applyMatrix4(
          new THREE.Matrix4()
            .makeRotationZ(-Math.PI / 4)
            .premultiply(new THREE.Matrix4().makeRotationY(Math.PI))
            .setPosition(-0.5 * flowerScale, stemHeight * 0.55 * flowerScale, 0),
        );
        leaf2.applyMatrix4(
          new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tiltX, 0, tiltZ)),
        );
        leaf2.applyMatrix4(itemMatrix);
        leafGeometries.push(leaf2);
      }

      const tiltMatrix = new THREE.Matrix4().makeRotationFromEuler(
        new THREE.Euler(tiltX, 0, tiltZ),
      );
      const headPos = new THREE.Vector3(0, stemHeight * 0.95, 0).applyMatrix4(tiltMatrix);
      const headRotEul = new THREE.Euler(
        Math.PI / 8 + Math.random() * 0.3,
        Math.random() * Math.PI * 2,
        (Math.random() - 0.5) * 0.3,
        'YXZ',
      );
      const headMatrix = new THREE.Matrix4().makeRotationFromEuler(headRotEul);
      headMatrix.premultiply(new THREE.Matrix4().makeTranslation(headPos.x, headPos.y, headPos.z));
      headMatrix.premultiply(new THREE.Matrix4().makeScale(flowerScale, flowerScale, flowerScale));
      headMatrix.premultiply(itemMatrix);

      const centerGeo = centerBaseGeo.clone();
      centerGeo.scale(1, 0.4, 1);
      centerGeo.applyMatrix4(headMatrix);
      if (!centerGeometriesMap[paletteIndex]) centerGeometriesMap[paletteIndex] = [];
      centerGeometriesMap[paletteIndex].push(centerGeo);

      const petalCount = 8 + Math.floor(Math.random() * 3);
      for (let p = 0; p < petalCount; p++) {
        const petal = petalBaseGeo.clone();
        petal.scale(0.6, 0.15, 1.8);
        const angle = (p / petalCount) * Math.PI * 2;
        petal.applyMatrix4(
          new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.15, -angle, 0, 'YXZ')),
        );
        petal.applyMatrix4(
          new THREE.Matrix4().makeTranslation(Math.cos(angle) * 1.4, 0, Math.sin(angle) * 1.4),
        );
        petal.applyMatrix4(headMatrix);
        if (!petalGeometriesMap[paletteIndex]) petalGeometriesMap[paletteIndex] = [];
        petalGeometriesMap[paletteIndex].push(petal);
      }
    } else {
      const blades = 4 + Math.floor(Math.random() * 3);
      for (let j = 0; j < blades; j++) {
        const h = 2.5 + Math.random() * 3.5;
        const blade = grassBladeGeo.clone();
        blade.scale(1, h, 1);
        blade.applyMatrix4(
          new THREE.Matrix4().makeRotationFromEuler(
            new THREE.Euler((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4),
          ),
        );
        blade.applyMatrix4(
          new THREE.Matrix4().makeTranslation(
            (Math.random() - 0.5) * 1.5,
            0,
            (Math.random() - 0.5) * 1.5,
          ),
        );
        blade.applyMatrix4(itemMatrix);
        grassGeometries.push(blade);
      }
    }
  }

  if (stemGeometries.length > 0) {
    const stemMerged = BufferGeometryUtils.mergeGeometries(stemGeometries);
    const stemsMesh = new THREE.Mesh(stemMerged, stemMat);
    stemsMesh.castShadow = true;
    stemsMesh.receiveShadow = true;
    staticGrp.add(stemsMesh);
    stemGeometries.forEach((g) => g.dispose());
  }
  if (leafGeometries.length > 0) {
    const leafMerged = BufferGeometryUtils.mergeGeometries(leafGeometries);
    const leavesMesh = new THREE.Mesh(leafMerged, stemMat);
    leavesMesh.castShadow = true;
    leavesMesh.receiveShadow = true;
    staticGrp.add(leavesMesh);
    leafGeometries.forEach((g) => g.dispose());
  }
  if (grassGeometries.length > 0) {
    const grassMerged = BufferGeometryUtils.mergeGeometries(grassGeometries);
    const grassMesh = new THREE.Mesh(grassMerged, grassMat);
    grassMesh.receiveShadow = true;
    staticGrp.add(grassMesh);
    grassGeometries.forEach((g) => g.dispose());
  }

  const flowerMaterials = flowerPalettes.map((p) => ({
    center: new THREE.MeshLambertMaterial({ color: p.center }),
    petals: new THREE.MeshLambertMaterial({ color: p.petals }),
  }));

  flowerMaterials.forEach((mats, index) => {
    if (centerGeometriesMap[index] && centerGeometriesMap[index].length > 0) {
      const centerMerged = BufferGeometryUtils.mergeGeometries(centerGeometriesMap[index]);
      const centerMesh = new THREE.Mesh(centerMerged, mats.center);
      staticGrp.add(centerMesh);
      centerGeometriesMap[index].forEach((g) => g.dispose());
    }
    if (petalGeometriesMap[index] && petalGeometriesMap[index].length > 0) {
      const petalMerged = BufferGeometryUtils.mergeGeometries(petalGeometriesMap[index]);
      const petalMesh = new THREE.Mesh(petalMerged, mats.petals);
      staticGrp.add(petalMesh);
      petalGeometriesMap[index].forEach((g) => g.dispose());
    }
  });

  return { staticGrp, cloudsGrp };
};

export default function Environment() {
  const [{ staticGrp, cloudsGrp }] = useState(createEnvironment);

  useFrame(() => {
    cloudsGrp.children.forEach((cloud, idx) => {
      cloud.position.x += 0.3 * (idx + 1);
      if (cloud.position.x > 1500) cloud.position.x = -1500;
    });
  });

  return (
    <>
      <ambientLight intensity={2.5} />
      <directionalLight
        position={[200, 800, 200]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <group position={[500, 250, -500]}>
        <mesh>
          <sphereGeometry args={[40, 32, 32]} />
          <meshBasicMaterial color={0xfacc15} />
        </mesh>
        <mesh>
          <sphereGeometry args={[55, 32, 32]} />
          <meshBasicMaterial color={0xfef08a} transparent opacity={0.4} />
        </mesh>
      </group>
      <primitive object={cloudsGrp} />
      <primitive object={staticGrp} />
    </>
  );
}
