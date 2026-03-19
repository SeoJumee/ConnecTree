'use client';

import React, { useRef, useState, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Search, Palette, Save } from 'lucide-react';
import Environment from '@/components/3D/Environment';
import Bunny from '@/components/3D/Bunny';
import Particles from '@/components/3D/Particles';
import Tree from '@/components/3D/Tree/Tree';

import * as S from './page.style';
import { toast } from 'react-toastify';

export const TREE_COLORS = {
  green: '#5EBA7D',
  blue: '#74D4F0',
  red: '#FF7676',
  yellow: '#FFD93D',
  purple: '#B197FC',
  orange: '#FF9F43',
  navy: '#5487E3',
  pink: '#FF8EBD',
} as const;

const generateSafeForestLayout = (ids: string[]) => {
  const TREE_MIN_DIST = 50;
  const AREA_PER_TREE = Math.pow(TREE_MIN_DIST, 2) * 1.3;
  const calculatedRadius = Math.sqrt((ids.length * AREA_PER_TREE) / Math.PI) + 50;
  const maxRadius = Math.max(calculatedRadius, 120);
  const placedNodes: any[] = [];
  const isTooClose = (x: number, z: number, nodes: any[]) => {
    return nodes.some((node) => {
      const dx = x - node.x;
      const dz = z - node.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      return dist < TREE_MIN_DIST;
    });
  };
  return ids.map((id) => {
    if (id === 'me') {
      const node = { id, parent: null, x: 0, z: 0 };
      placedNodes.push(node);
      return node;
    }
    let x = 0,
      z = 0,
      attempts = 0;
    let found = false;
    while (!found && attempts < 400) {
      const angle = Math.random() * Math.PI * 2;
      const r = 60 + Math.sqrt(Math.random()) * (maxRadius - 60);
      const tx = Math.cos(angle) * r;
      const tz = Math.sin(angle) * r;
      if (!isTooClose(tx, tz, placedNodes)) {
        x = tx;
        z = tz;
        found = true;
      }
      attempts++;
    }
    const node = { id, parent: 'me', x, z };
    placedNodes.push(node);
    return node;
  });
};

function CameraController({
  searchTarget,
  forestRadius,
}: {
  searchTarget: any;
  forestRadius: number;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);
  useFrame(() => {
    if (controlsRef.current) {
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
    }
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
      enablePan={true}
    />
  );
}

export default function App() {
  const [subTab, setSubTab] = useState('가족');
  const [users, setUsers] = useState<any>(null);
  const [categories, setCategories] = useState<Record<string, string[]>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [camTarget, setCamTarget] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const mockUsers = {
      me: { id: 'me', name: '김이든', color: TREE_COLORS.green, type: 1 },
      f2: { id: 'f2', name: '김철수', color: TREE_COLORS.blue, type: 2 },
      f3: { id: 'f3', name: '이영희', color: TREE_COLORS.red, type: 3 },
      f4: { id: 'f4', name: '김할머니', color: TREE_COLORS.purple, type: 1 },
      f5: { id: 'f5', name: '김할아버지', color: TREE_COLORS.navy, type: 2 },
      f6: { id: 'f6', name: '박고모', color: TREE_COLORS.orange, type: 1 },
      f7: { id: 'f7', name: '이이모', color: TREE_COLORS.pink, type: 3 },
      f8: { id: 'f8', name: '김삼촌', color: TREE_COLORS.yellow, type: 2 },
      f9: { id: 'f9', name: '박사촌', color: TREE_COLORS.green, type: 1 },
      f10: { id: 'f10', name: '최동생', color: TREE_COLORS.blue, type: 3 },
      friend1: { id: 'friend1', name: '박지훈', color: TREE_COLORS.yellow, type: 2 },
      friend2: { id: 'friend2', name: '최수민', color: TREE_COLORS.purple, type: 1 },
      lv1: { id: 'lv1', name: '최보미', color: TREE_COLORS.pink, type: 2 },
    };
    const mockCats = {
      가족: ['me', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10'],
      친구: ['me', 'friend1', 'friend2'],
      연인: ['me', 'lv1'],
    };
    setUsers(mockUsers);
    setCategories(mockCats);
  }, []);

  const { currentNodes, forestRadius } = useMemo(() => {
    if (!categories[subTab]) return { currentNodes: [], forestRadius: 0 };
    const nodes = generateSafeForestLayout(categories[subTab]);
    const maxR =
      nodes.length > 0 ? Math.max(...nodes.map((n) => Math.sqrt(n.x ** 2 + n.z ** 2))) + 150 : 500;
    return { currentNodes: nodes, forestRadius: maxR };
  }, [subTab, categories]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || !users) return;
    const targetUser = Object.values(users).find((u: any) => u.name.includes(searchQuery));
    const targetNode = currentNodes.find((n: any) => n.id === targetUser?.id);
    if (targetNode) {
      setCamTarget({
        pos: new THREE.Vector3(targetNode.x + 200, 150, targetNode.z + 200),
        lookAt: new THREE.Vector3(targetNode.x, 20, targetNode.z),
      });
    }
  };

  const handleMyTreeChange = (newType: number | null, newColor: string | null) => {
    if (!users) return;

    setUsers((prev: any) => ({
      ...prev,
      me: {
        ...prev.me,
        type: newType !== null ? newType : prev.me.type,
        color: newColor !== null ? newColor : prev.me.color,
      },
    }));

    setCamTarget({
      pos: new THREE.Vector3(150, 100, 150),
      lookAt: new THREE.Vector3(0, 20, 0),
    });
  };

  const handleSave = async () => {
    if (!users) return;
    setIsSaving(true);

    try {
      toast.success('트리 설정이 저장되었습니다.');
    } catch (error) {
      console.error(error);
      toast.error('저장 중 오류가 발생했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!users || !currentNodes.length) return null;

  return (
    <S.Container>
      <S.CanvasWrapper>
        <Canvas
          camera={{ position: [800, 600, 800], fov: 40, far: 50000 }}
          shadows
          onPointerDown={() => {
            if (camTarget) setCamTarget(null);
          }}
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
          {currentNodes.map((node: any) => (
            <Tree
              key={`${subTab}-${node.id}`}
              user={users[node.id]}
              nodeData={node}
              onSelect={() => {}}
              onPointerDown={() => {}}
            />
          ))}
        </Canvas>
      </S.CanvasWrapper>

      <S.TopUIContainer>
        <S.SearchContainer>
          <S.SearchForm onSubmit={handleSearch}>
            <S.SearchIconWrapper>
              <Search size={20} strokeWidth={2.5} />
            </S.SearchIconWrapper>
            <S.SearchInput
              type="text"
              placeholder="친구 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </S.SearchForm>
        </S.SearchContainer>

        <S.TabsContainer>
          {Object.keys(categories).map((cat) => (
            <S.TabButton
              key={cat}
              $isActive={subTab === cat}
              onClick={() => {
                setSubTab(cat);
                setCamTarget(null);
              }}
            >
              {cat} <S.TabCount>{categories[cat].length}</S.TabCount>
            </S.TabButton>
          ))}
        </S.TabsContainer>
      </S.TopUIContainer>

      <S.CustomizerContainer>
        <S.CustomizerTitle>
          <Palette size={18} style={{ marginRight: '6px' }} /> 내 나무 꾸미기
        </S.CustomizerTitle>
        <S.CustomizerSection>
          <S.ShapeContainer>
            {[
              { type: 1, icon: '🌳' },
              { type: 2, icon: '🌲' },
              { type: 3, icon: '🎄' },
            ].map((item) => (
              <S.ShapeButton
                key={item.type}
                $isActive={users['me'].type === item.type}
                onClick={() => handleMyTreeChange(item.type, null)}
              >
                {item.icon}
              </S.ShapeButton>
            ))}
          </S.ShapeContainer>
        </S.CustomizerSection>
        <S.CustomizerSection>
          <S.ColorContainer>
            {Object.entries(TREE_COLORS).map(([colorName, colorHex]) => (
              <S.ColorButton
                key={colorName}
                $isActive={users['me'].color === colorHex}
                $bgColor={colorHex}
                onClick={() => handleMyTreeChange(null, colorHex)}
              />
            ))}
          </S.ColorContainer>
        </S.CustomizerSection>

        <S.SaveButton onClick={handleSave} disabled={isSaving}>
          <Save size={16} style={{ marginRight: '8px' }} />
          {isSaving ? '저장 중...' : '설정 저장하기'}
        </S.SaveButton>
      </S.CustomizerContainer>
    </S.Container>
  );
}
