'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  Search,
  Palette,
  Save,
  Users,
  ChevronRight,
  ChevronLeft,
  UserPlus,
  User,
  Copy,
  Plus,
  LocateFixed,
} from 'lucide-react';
import Environment from '@/components/3D/Environment';
import Bunny from '@/components/3D/Bunny';
import Particles from '@/components/3D/Particles';
import Tree from '@/components/3D/Tree/Tree';

import * as S from './page.style';
import { toast } from 'react-toastify';

import AddGroupModal from './Modals/AddGroupModal';
import AddFriendModal from './Modals/AddFriendModal';
import { useAllConnectionMembersQuery, useConnectionsQuery } from '@/hooks/queries/story';
import { useMyProfileQuery } from '@/hooks/queries/profile';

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

const MOCK_WALLETS = [
  { id: 1, title: '우리 가족 첫 해외여행', date: '2026-12-25' },
  { id: 2, title: '제주도 한 달 살기', date: '2026-08-15' },
];

const generateSafeForestLayout = (ids: string[], rootId: string) => {
  const TREE_MIN_DIST = 50;
  const AREA_PER_TREE = Math.pow(TREE_MIN_DIST, 2) * 1.3;
  const calculatedRadius = Math.sqrt((ids.length * AREA_PER_TREE) / Math.PI) + 50;
  const maxRadius = Math.max(calculatedRadius, 120);
  const placedNodes: any[] = [];
  const isTooClose = (x: number, z: number, nodes: any[]) => {
    return nodes.some((node) => {
      const dx = x - node.x;
      const dz = z - node.z;
      return Math.sqrt(dx * dx + dz * dz) < TREE_MIN_DIST;
    });
  };
  return ids.map((id) => {
    if (id === rootId) {
      const node = { id, parent: null, x: 0, z: 0 };
      placedNodes.push(node);
      return node;
    }
    let x = 0,
      z = 0,
      attempts = 0,
      found = false;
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
    const node = { id, parent: rootId, x, z };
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
    />
  );
}

export default function App() {
  const { data: profile } = useMyProfileQuery();
  const { data: connections = [] } = useConnectionsQuery();
  const { itemsByConnection } = useAllConnectionMembersQuery(
    connections.map((connection) => connection.id),
  );
  const myUserId = profile?.id ?? 'me';
  const [subTab, setSubTab] = useState<string>('');
  const [myTreeOverride, setMyTreeOverride] = useState<{ color: string; type: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [camTarget, setCamTarget] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [isFriendModalOpen, setIsFriendModalOpen] = useState(false);
  const [currentWalletIdx, setCurrentWalletIdx] = useState(0);
  const totalWalletPages = MOCK_WALLETS.length + 1;

  const categories = useMemo<Record<string, string[]>>(() => {
    if (!connections.length) {
      return { '내 나무': [myUserId] };
    }

    return connections.reduce<Record<string, string[]>>((acc, connection) => {
      const members = itemsByConnection[connection.id]?.items ?? [];
      const memberIds = Array.from(new Set([myUserId, ...members.map((member) => member.user_id)]));
      acc[connection.id] = memberIds;
      return acc;
    }, {});
  }, [connections, itemsByConnection, myUserId]);

  const categoryLabels = useMemo<Record<string, string>>(() => {
    if (!connections.length) {
      return { '내 나무': '내 나무' };
    }

    return connections.reduce<Record<string, string>>((acc, connection) => {
      acc[connection.id] = connection.name;
      return acc;
    }, {});
  }, [connections]);

  const users = useMemo(
    () =>
      connections.length
      ? connections.reduce<Record<string, { id: string; name: string; color: string; type: number }>>(
          (acc, connection) => {
            const members = itemsByConnection[connection.id]?.items ?? [];

            if (!acc[myUserId]) {
              acc[myUserId] = {
                id: myUserId,
                name: profile?.nickname || profile?.username || '나의 나무',
                color: TREE_COLORS.green,
                type: 1,
              };
            }

            members.forEach((member, index) => {
              if (member.user_id === myUserId) {
                return;
              }

              const palette = Object.values(TREE_COLORS);
              acc[member.user_id] = {
                id: member.user_id,
                name: member.nickname,
                color: palette[index % palette.length],
                type: (index % 3) + 1,
              };
            });

            return acc;
          },
          {},
        )
      : {
          [myUserId]: {
            id: myUserId,
            name: profile?.nickname || profile?.username || '나의 나무',
            color: TREE_COLORS.green,
            type: 1,
          },
        },
    [connections, itemsByConnection, myUserId, profile?.nickname, profile?.username],
  );

  const myTree = myTreeOverride
    ? {
        ...(users[myUserId] ?? {
          id: myUserId,
          name: profile?.nickname || profile?.username || '나의 나무',
        }),
        ...myTreeOverride,
      }
    : users[myUserId];

  const mergedUsers = useMemo(
    () => ({
      ...users,
      ...(myTree ? { [myUserId]: myTree, me: myTree } : {}),
    }),
    [myTree, myUserId, users],
  );

  const myFriendId = profile?.id ? `FOREST-${profile.id.slice(0, 8).toUpperCase()}` : '로그인 정보 없음';
  const activeSubTab = categories[subTab] ? subTab : (Object.keys(categories)[0] ?? '');

  const focusMyTree = () => {
    const myNode = currentNodes.find((node) => node.id === myUserId);

    if (!myNode) return;

    setCamTarget({
      pos: new THREE.Vector3(myNode.x + 200, 150, myNode.z + 200),
      lookAt: new THREE.Vector3(myNode.x, 20, myNode.z),
    });
  };

  useEffect(() => {
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, []);

  const { currentNodes, forestRadius } = useMemo(() => {
    if (!categories[activeSubTab]) return { currentNodes: [], forestRadius: 0 };
    const nodes = generateSafeForestLayout(categories[activeSubTab], myUserId);
    const maxR =
      nodes.length > 0 ? Math.max(...nodes.map((n) => Math.sqrt(n.x ** 2 + n.z ** 2))) + 150 : 500;
    return { currentNodes: nodes, forestRadius: maxR };
  }, [activeSubTab, categories, myUserId]);

  const filteredUserIds = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const visibleUserIds = categories[activeSubTab]?.filter((userId) => userId !== myUserId) ?? [];

    if (!normalizedQuery) {
      return visibleUserIds;
    }

    return visibleUserIds.filter((userId) =>
      mergedUsers[userId]?.name?.toLowerCase().includes(normalizedQuery),
    );
  }, [activeSubTab, categories, mergedUsers, myUserId, searchQuery]);

  const handleCopyId = () => {
    navigator.clipboard.writeText(myFriendId);
    toast.success('아이디가 복사되었습니다!');
  };

  const handleTabChange = (categoryId: string) => {
    setSubTab(categoryId);
    setCamTarget(null);
    setCurrentWalletIdx(0);
  };

  const handleMyTreeChange = (newType: number | null, newColor: string | null) => {
    const current = myTree ?? mergedUsers[myUserId];
    if (!current) return;

    setMyTreeOverride({
      type: newType !== null ? newType : current.type,
      color: newColor !== null ? newColor : current.color,
    });
    focusMyTree();
  };

  const handleSave = async () => {
    setIsSaving(true);
    setTimeout(() => {
      toast.success('트리 설정이 저장되었습니다.');
      setIsSaving(false);
    }, 500);
  };

  if (!mergedUsers || !currentNodes.length) return null;

  return (
    <S.Container>
      <S.CanvasWrapper>
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [800, 600, 800], fov: 40, far: 50000 }}
          shadows
          onPointerDown={() => setCamTarget(null)}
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
              key={`${activeSubTab}-${node.id}`}
              user={mergedUsers[node.id] ?? mergedUsers.me}
              nodeData={node}
              onSelect={() => {}}
              onPointerDown={() => {}}
            />
          ))}
        </Canvas>
      </S.CanvasWrapper>

      <S.RightSidePanel>
        <S.HeaderBar>
          <S.TabScroller>
            <S.TabsScrollArea
              onWheel={(e) => {
                if (e.deltaY !== 0) {
                  e.currentTarget.scrollLeft += e.deltaY;
                }
              }}
            >
              {Object.keys(categories).map((cat) => (
                <S.TabButton
                  key={cat}
                  $isActive={activeSubTab === cat}
                  onClick={() => handleTabChange(cat)}
                >
                  {categoryLabels[cat] ?? cat}{' '}
                  <S.TabCount $isActive={activeSubTab === cat}>{categories[cat].length}</S.TabCount>
                </S.TabButton>
              ))}
            </S.TabsScrollArea>
          </S.TabScroller>
          <S.AddGroupButton onClick={() => setIsGroupModalOpen(true)}>
            <Users size={16} /> 그룹 추가
          </S.AddGroupButton>
        </S.HeaderBar>

        <S.FloatingCard>
          <S.WalletHeader>{categoryLabels[activeSubTab] ?? activeSubTab} 그룹의 공동 지갑</S.WalletHeader>
          <S.WalletContent>
            <ChevronLeft
              size={24}
              color={currentWalletIdx === 0 ? '#f1f5f9' : '#cbd5e1'}
              cursor={currentWalletIdx === 0 ? 'default' : 'pointer'}
              onClick={() => setCurrentWalletIdx((p) => Math.max(0, p - 1))}
            />

            <S.CarouselView>
              {currentWalletIdx < MOCK_WALLETS.length ? (
                <S.WalletInfo>
                  <S.WalletTitle>{MOCK_WALLETS[currentWalletIdx].title}</S.WalletTitle>
                  <S.WalletDate>목표일: {MOCK_WALLETS[currentWalletIdx].date}</S.WalletDate>
                </S.WalletInfo>
              ) : (
                <S.AddWalletView>
                  <S.AddWalletText>{categoryLabels[activeSubTab] ?? activeSubTab} 그룹의 공동 지갑 만들기</S.AddWalletText>
                  <S.AddWalletIconWrapper>
                    <Plus size={16} color="#cbd5e1" strokeWidth={3} />
                  </S.AddWalletIconWrapper>
                </S.AddWalletView>
              )}
            </S.CarouselView>

            <ChevronRight
              size={24}
              color={currentWalletIdx === totalWalletPages - 1 ? '#f1f5f9' : '#cbd5e1'}
              cursor={currentWalletIdx === totalWalletPages - 1 ? 'default' : 'pointer'}
              onClick={() => setCurrentWalletIdx((p) => Math.min(totalWalletPages - 1, p + 1))}
            />
          </S.WalletContent>

          <S.PaginationDots>
            {MOCK_WALLETS.map((_, idx) => (
              <S.Dot key={idx} $active={idx === currentWalletIdx} />
            ))}
            <S.PlusDot $active={currentWalletIdx === totalWalletPages - 1}>+</S.PlusDot>
          </S.PaginationDots>
        </S.FloatingCard>

        <S.SearchCard>
          <S.SearchForm>
            <Search size={18} color="#94a3b8" />
            <S.SearchInput
              type="text"
              placeholder="이름으로 구성원 찾기"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </S.SearchForm>
          <UserPlus
            size={20}
            color="#16a34a"
            cursor="pointer"
            onClick={() => setIsFriendModalOpen(true)}
          />
        </S.SearchCard>

        <S.UserListCard>
          <S.UserListScrollArea>
            {filteredUserIds.length > 0 ? (
              <S.UserList>
                {filteredUserIds.map((userId) => {
                  const user = mergedUsers[userId];
                  return (
                    <S.UserItem
                      key={userId}
                      onClick={() => {
                        const node = currentNodes.find((n) => n.id === userId);
                        if (node)
                          setCamTarget({
                            pos: new THREE.Vector3(node.x + 200, 150, node.z + 200),
                            lookAt: new THREE.Vector3(node.x, 20, node.z),
                          });
                      }}
                    >
                      <S.UserAvatar>
                        <User size={16} color="#64748b" />
                      </S.UserAvatar>
                      <S.UserName>{user.name}</S.UserName>
                    </S.UserItem>
                  );
                })}
              </S.UserList>
            ) : (
              <S.EmptyState>
                {searchQuery.trim() ? '검색 결과가 없습니다.' : '아직 추가된 친구가 없어요!'}
              </S.EmptyState>
            )}
          </S.UserListScrollArea>
        </S.UserListCard>
      </S.RightSidePanel>

      <S.LeftControlStack>
        <S.FocusMyTreeButton onClick={focusMyTree}>
          <LocateFixed size={16} />내 나무로 이동
        </S.FocusMyTreeButton>
        <S.MyIdCard>
          <S.IdSection>
            <S.IdLabel>내 친구 추가 아이디</S.IdLabel>
            <S.IdValue>{myFriendId}</S.IdValue>
          </S.IdSection>
          <S.CopyIconButton onClick={handleCopyId} title="아이디 복사하기">
            <Copy size={16} />
          </S.CopyIconButton>
        </S.MyIdCard>

        <S.CustomizerContainer>
          <S.CustomizerTitle>
            <Palette size={18} /> 내 나무 꾸미기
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
                  $isActive={(mergedUsers[myUserId] ?? mergedUsers['me']).type === item.type}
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
                  $isActive={(mergedUsers[myUserId] ?? mergedUsers['me']).color === colorHex}
                  $bgColor={colorHex}
                  onClick={() => handleMyTreeChange(null, colorHex)}
                />
              ))}
            </S.ColorContainer>
          </S.CustomizerSection>
          <S.SaveButton onClick={handleSave} disabled={isSaving}>
            <S.SaveIconSlot>
              <Save size={16} />
            </S.SaveIconSlot>
            {isSaving ? '저장 중...' : '설정 저장하기'}
          </S.SaveButton>
        </S.CustomizerContainer>
      </S.LeftControlStack>

      <AddGroupModal isOpen={isGroupModalOpen} onClose={() => setIsGroupModalOpen(false)} />
      <AddFriendModal
        isOpen={isFriendModalOpen}
        onClose={() => setIsFriendModalOpen(false)}
        connectionId={connections.some((connection) => connection.id === activeSubTab) ? activeSubTab : null}
        connectionName={connections.find((connection) => connection.id === activeSubTab)?.name ?? null}
      />
    </S.Container>
  );
}
