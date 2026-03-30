'use client';

import React, { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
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

import * as S from './page.style';
import { toast } from 'react-toastify';

import AddGroupModal from './Modals/AddGroupModal';
import AddFriendModal from './Modals/AddFriendModal';
import { useAllConnectionMembersQuery, useConnectionsQuery } from '@/hooks/queries/story';
import { useMyProfileQuery, useUpdateMyProfileMutation } from '@/hooks/queries/profile';
import { useVaultListQuery } from '@/hooks/queries/vault';
import { AUTH_SESSION_EVENT } from '@/lib/auth-session';
import type { ConnectionSearchUser } from '@/types/connection';
import type { ConnectionNode, GardenUser } from '@/types/garden';
import { mapVaultToWorthAccount } from '@/types/vault';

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

const DEFAULT_TREE_COLOR = TREE_COLORS.green;
const DEFAULT_TREE_TYPE = 1;

const resolveTreeColor = (treeColor: string | null | undefined) =>
  treeColor && treeColor in TREE_COLORS
    ? TREE_COLORS[treeColor as keyof typeof TREE_COLORS]
    : DEFAULT_TREE_COLOR;

const resolveTreeType = (treeType: number | null | undefined) =>
  treeType && treeType > 0 ? treeType : DEFAULT_TREE_TYPE;

const resolveGardenTree = ({
  profileTreeColor,
  profileTreeType,
  fallbackTreeColor,
  fallbackTreeType,
}: {
  profileTreeColor?: string | null;
  profileTreeType?: number | null;
  fallbackTreeColor?: string | null;
  fallbackTreeType?: number | null;
}) => ({
  color: resolveTreeColor(profileTreeColor ?? fallbackTreeColor),
  type: resolveTreeType(profileTreeType ?? fallbackTreeType),
});

const ForestScene = dynamic(() => import('@/components/3D/ForestScene'), {
  ssr: false,
  loading: () => null,
});

const GUEST_USER_ID = 'guest-tree';
const GUEST_FOREST_RADIUS = 500;

type CameraTarget = {
  pos: THREE.Vector3;
  lookAt: THREE.Vector3;
} | null;

const generateSafeForestLayout = (ids: string[], rootId: string): ConnectionNode[] => {
  const TREE_MIN_DIST = 50;
  const AREA_PER_TREE = Math.pow(TREE_MIN_DIST, 2) * 1.3;
  const calculatedRadius = Math.sqrt((ids.length * AREA_PER_TREE) / Math.PI) + 50;
  const maxRadius = Math.max(calculatedRadius, 120);
  const placedNodes: ConnectionNode[] = [];
  const isTooClose = (x: number, z: number, nodes: ConnectionNode[]) => {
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

export default function App() {
  const pathname = usePathname();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const { data: profile } = useMyProfileQuery(isMounted && isLoggedIn);
  const updateMyProfileMutation = useUpdateMyProfileMutation({
    showSuccessToast: false,
    showErrorToast: false,
  });
  const { data: connections = [] } = useConnectionsQuery(isMounted && isLoggedIn);
  const { data: vaults = [] } = useVaultListQuery(isMounted && isLoggedIn);
  const { itemsByConnection } = useAllConnectionMembersQuery(
    connections.map((connection) => connection.id),
    isMounted && isLoggedIn,
  );
  const forestLayoutCacheRef = useRef<
    Map<string, { currentNodes: ReturnType<typeof generateSafeForestLayout>; forestRadius: number }>
  >(new Map());
  const myUserId = profile?.id ?? 'me';
  const [subTab, setSubTab] = useState<string>('');
  const [myTreeOverride, setMyTreeOverride] = useState<{ color: string; type: number } | null>(
    null,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [camTarget, setCamTarget] = useState<CameraTarget>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [isFriendModalOpen, setIsFriendModalOpen] = useState(false);
  const [currentWalletIdx, setCurrentWalletIdx] = useState(0);
  const hasAuthenticatedSession = isMounted && isLoggedIn;

  const syncLoginState = useEffectEvent(() => {
    const token = localStorage.getItem('accessToken');
    const hasToken = !!token && token !== 'undefined' && token !== 'null';
    setIsLoggedIn(hasToken);
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isMounted) {
      return;
    }

    const timer = setTimeout(() => {
      syncLoginState();
    }, 0);

    return () => clearTimeout(timer);
  }, [isMounted, pathname]);

  useEffect(() => {
    if (!isMounted) {
      return;
    }

    window.addEventListener(AUTH_SESSION_EVENT, syncLoginState);
    return () => window.removeEventListener(AUTH_SESSION_EVENT, syncLoginState);
  }, [isMounted]);

  const categories = useMemo<Record<string, string[]>>(() => {
    if (!hasAuthenticatedSession) {
      return {};
    }

    if (!connections.length) {
      return { '내 나무': [myUserId] };
    }

    return connections.reduce<Record<string, string[]>>((acc, connection) => {
      const members = itemsByConnection[connection.id]?.items ?? [];
      const memberIds = Array.from(new Set([myUserId, ...members.map((member) => member.user_id)]));
      acc[connection.id] = memberIds;
      return acc;
    }, {});
  }, [connections, hasAuthenticatedSession, itemsByConnection, myUserId]);

  const categoryLabels = useMemo<Record<string, string>>(() => {
    if (!hasAuthenticatedSession) {
      return {};
    }

    if (!connections.length) {
      return { '내 나무': '내 나무' };
    }

    return connections.reduce<Record<string, string>>((acc, connection) => {
      acc[connection.id] = connection.name;
      return acc;
    }, {});
  }, [connections, hasAuthenticatedSession]);

  const myConnectionMember = useMemo(
    () =>
      connections
        .flatMap((connection) => itemsByConnection[connection.id]?.items ?? [])
        .find((member) => member.user_id === myUserId),
    [connections, itemsByConnection, myUserId],
  );

  const myResolvedTree = useMemo(
    () =>
      resolveGardenTree({
        profileTreeColor: profile?.tree_color,
        profileTreeType: profile?.tree_type,
        fallbackTreeColor: myConnectionMember?.tree_color,
        fallbackTreeType: myConnectionMember?.tree_type,
      }),
    [
      myConnectionMember?.tree_color,
      myConnectionMember?.tree_type,
      profile?.tree_color,
      profile?.tree_type,
    ],
  );

  const users = useMemo<Record<string, GardenUser>>(() => {
    if (!hasAuthenticatedSession) {
      return {};
    }

    if (connections.length) {
      return connections.reduce<Record<string, GardenUser>>((acc, connection) => {
        const members = itemsByConnection[connection.id]?.items ?? [];

        if (!acc[myUserId]) {
          acc[myUserId] = {
            id: myUserId,
            name: profile?.nickname || profile?.username || '나의 나무',
            color: myResolvedTree.color,
            type: myResolvedTree.type,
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
            color: member.tree_color
              ? resolveTreeColor(member.tree_color)
              : palette[index % palette.length],
            type: resolveTreeType(member.tree_type),
          };
        });

        return acc;
      }, {});
    }

    return {
      [myUserId]: {
        id: myUserId,
        name: profile?.nickname || profile?.username || '나의 나무',
        color: myResolvedTree.color,
        type: myResolvedTree.type,
      },
    };
  }, [
    connections,
    hasAuthenticatedSession,
    itemsByConnection,
    myResolvedTree.color,
    myResolvedTree.type,
    myUserId,
    profile?.nickname,
    profile?.username,
  ]);

  const myTree = useMemo<GardenUser | undefined>(() => {
    if (!hasAuthenticatedSession) {
      return undefined;
    }

    if (!myTreeOverride) {
      return users[myUserId];
    }

    return {
      ...(users[myUserId] ?? {
        id: myUserId,
        name: profile?.nickname || profile?.username || '나의 나무',
        color: DEFAULT_TREE_COLOR,
        type: DEFAULT_TREE_TYPE,
      }),
      ...myTreeOverride,
    };
  }, [
    hasAuthenticatedSession,
    myTreeOverride,
    myUserId,
    profile?.nickname,
    profile?.username,
    users,
  ]);

  const mergedUsers = useMemo(
    () => ({
      ...users,
      ...(myTree ? { [myUserId]: myTree, me: myTree } : {}),
    }),
    [myTree, myUserId, users],
  );

  const myFriendId = profile?.id ?? '로그인 정보 없음';
  const activeSubTab = categories[subTab] ? subTab : (Object.keys(categories)[0] ?? '');
  const activeGroupLabel = categoryLabels[activeSubTab] ?? activeSubTab;
  const activeCategoryUserIds = useMemo(
    () => categories[activeSubTab] ?? [],
    [activeSubTab, categories],
  );
  const activeConnection = useMemo(
    () => connections.find((connection) => connection.id === activeSubTab) ?? null,
    [activeSubTab, connections],
  );
  const canShowVaultSection = useMemo(() => {
    if (!hasAuthenticatedSession || !activeSubTab || !activeConnection) {
      return false;
    }

    return activeConnection.member_count > 1 || activeCategoryUserIds.length > 1;
  }, [activeCategoryUserIds.length, activeConnection, activeSubTab, hasAuthenticatedSession]);
  const groupWallets = useMemo(() => {
    if (!hasAuthenticatedSession || !activeSubTab || !canShowVaultSection) {
      return [];
    }

    return vaults
      .map(mapVaultToWorthAccount)
      .filter((vault) => vault.groupName === activeGroupLabel && vault.status !== 'CLOSED');
  }, [activeGroupLabel, activeSubTab, canShowVaultSection, hasAuthenticatedSession, vaults]);
  const totalWalletPages = groupWallets.length + 1;
  const availableUsersForGroupAdd = useMemo<ConnectionSearchUser[]>(() => {
    if (!hasAuthenticatedSession) {
      return [];
    }

    const userMap = new Map<string, ConnectionSearchUser>();

    connections.forEach((connection) => {
      const members = itemsByConnection[connection.id]?.items ?? [];

      members.forEach((member) => {
        if (member.user_id === myUserId) {
          return;
        }

        const existingUser = userMap.get(member.user_id);

        if (existingUser) {
          existingUser.shared_connections.push({ id: connection.id, name: connection.name });
          return;
        }

        userMap.set(member.user_id, {
          id: member.user_id,
          nickname: member.nickname,
          profile_image: member.profile_image,
          shared_connections: [{ id: connection.id, name: connection.name }],
        });
      });
    });

    return Array.from(userMap.values());
  }, [connections, hasAuthenticatedSession, itemsByConnection, myUserId]);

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

  const forestLayoutKey = useMemo(
    () => `${pathname}::${activeSubTab}::${myUserId}::${activeCategoryUserIds.join(',')}`,
    [activeCategoryUserIds, activeSubTab, myUserId, pathname],
  );

  const { currentNodes, forestRadius } = useMemo(() => {
    if (!activeCategoryUserIds.length) {
      return { currentNodes: [], forestRadius: 0 };
    }

    const cachedLayout = forestLayoutCacheRef.current.get(forestLayoutKey);
    if (cachedLayout) {
      return cachedLayout;
    }

    const nodes = generateSafeForestLayout(activeCategoryUserIds, myUserId);
    const maxR =
      nodes.length > 0 ? Math.max(...nodes.map((n) => Math.sqrt(n.x ** 2 + n.z ** 2))) + 150 : 500;
    const nextLayout = { currentNodes: nodes, forestRadius: maxR };
    forestLayoutCacheRef.current.set(forestLayoutKey, nextLayout);
    return nextLayout;
  }, [activeCategoryUserIds, forestLayoutKey, myUserId]);

  const guestUser = useMemo<GardenUser>(
    () => ({
      id: GUEST_USER_ID,
      name: 'ConnecTree',
      color: DEFAULT_TREE_COLOR,
      type: DEFAULT_TREE_TYPE,
    }),
    [],
  );

  const displayUsers = hasAuthenticatedSession
    ? mergedUsers
    : {
        [GUEST_USER_ID]: guestUser,
        me: guestUser,
      };
  const displayNodes = hasAuthenticatedSession
    ? currentNodes
    : [{ id: GUEST_USER_ID, parent: null, x: 0, z: 0 }];
  const displayForestRadius = hasAuthenticatedSession ? forestRadius : GUEST_FOREST_RADIUS;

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
    if (!hasAuthenticatedSession) {
      return;
    }

    const currentTree = myTree ?? mergedUsers[myUserId];

    if (!currentTree) {
      return;
    }

    const colorName =
      Object.entries(TREE_COLORS).find(([, colorHex]) => colorHex === currentTree.color)?.[0] ??
      'green';

    setIsSaving(true);
    try {
      await updateMyProfileMutation.mutateAsync({
        tree_type: currentTree.type,
        tree_color: colorName,
      });
      toast.success('트리 설정이 저장되었습니다.');
    } catch {
      toast.error('트리 설정 저장하기가 실패했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <S.Container>
      <S.CanvasWrapper>
        <ForestScene
          currentNodes={displayNodes}
          activeSubTab={activeSubTab}
          mergedUsers={displayUsers}
          camTarget={camTarget}
          forestRadius={displayForestRadius}
          guestMode={!hasAuthenticatedSession}
          lockOverview={!hasAuthenticatedSession}
          onClearTarget={() => setCamTarget(null)}
        />
      </S.CanvasWrapper>

      {hasAuthenticatedSession && (
        <>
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
                      <S.TabCount $isActive={activeSubTab === cat}>
                        {categories[cat].length}
                      </S.TabCount>
                    </S.TabButton>
                  ))}
                </S.TabsScrollArea>
              </S.TabScroller>
              <S.AddGroupButton onClick={() => setIsGroupModalOpen(true)}>
                <Users size={16} /> 그룹 추가
              </S.AddGroupButton>
            </S.HeaderBar>

            {canShowVaultSection ? (
              <S.FloatingCard>
              <S.WalletHeader>{activeGroupLabel} 그룹의 공동 금고</S.WalletHeader>
              <S.WalletContent>
                <ChevronLeft
                  size={24}
                  color={currentWalletIdx === 0 ? '#f1f5f9' : '#cbd5e1'}
                  cursor={currentWalletIdx === 0 ? 'default' : 'pointer'}
                  onClick={() => setCurrentWalletIdx((p) => Math.max(0, p - 1))}
                />

                <S.CarouselView>
                  {currentWalletIdx < groupWallets.length ? (
                    <S.WalletInfo>
                      <S.WalletTitle
                        onClick={() => router.push(`/worth/${groupWallets[currentWalletIdx].id}`)}
                      >
                        {groupWallets[currentWalletIdx].title}
                      </S.WalletTitle>
                      <S.WalletDate>
                        {groupWallets[currentWalletIdx].targetDate
                          ? `목표일: ${groupWallets[currentWalletIdx].targetDate}`
                          : `진행률 ${Math.round(groupWallets[currentWalletIdx].progressRate)}%`}
                      </S.WalletDate>
                    </S.WalletInfo>
                  ) : (
                    <S.AddWalletView onClick={() => router.push('/worth')}>
                      <S.AddWalletText>{activeGroupLabel} 그룹의 공동 금고 만들기</S.AddWalletText>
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
                {groupWallets.map((wallet) => (
                  <S.Dot
                    key={wallet.id}
                    $active={groupWallets[currentWalletIdx]?.id === wallet.id}
                  />
                ))}
                <S.PlusDot $active={currentWalletIdx === totalWalletPages - 1}>+</S.PlusDot>
              </S.PaginationDots>
              </S.FloatingCard>
            ) : null}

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
        </>
      )}

      <AddGroupModal
        isOpen={hasAuthenticatedSession && isGroupModalOpen}
        onClose={() => setIsGroupModalOpen(false)}
        availableUsers={availableUsersForGroupAdd}
      />
      <AddFriendModal
        isOpen={hasAuthenticatedSession && isFriendModalOpen}
        onClose={() => setIsFriendModalOpen(false)}
        connectionId={
          connections.some((connection) => connection.id === activeSubTab) ? activeSubTab : null
        }
        connectionName={
          connections.find((connection) => connection.id === activeSubTab)?.name ?? null
        }
      />
    </S.Container>
  );
}
