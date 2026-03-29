'use client';

import { useMemo, useState } from 'react';
import axios from 'axios';
import { AudioLines, LoaderCircle, Mic, Play, Search, Settings, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { VisibilityModal } from '@/components/common';
import type { GroupInfo, PersonInfo, VisibilitySettings } from '@/components/common';
import { CenteredPageWrapper } from '@/components/common/common.style';
import { useMyProfileQuery } from '@/hooks/queries/profile';
import { useAllConnectionMembersQuery, useConnectionsQuery } from '@/hooks/queries/story';
import {
  useAvailableVoiceModelsQuery,
  useGenerateTtsMutation,
  useGrantVoicePermissionMutation,
  useMyVoiceModelQuery,
  useRevokeVoicePermissionMutation,
} from '@/hooks/queries/voice';
import type { VoiceAsset } from '@/types/voice';
import { getErrorMessage } from '@/utils/error';
import * as S from './echo.style';

type VoiceProfile = {
  id: string;
  name: string;
  tag: string;
  isMe?: boolean;
  modelId: string | null;
  status: 'PROCESSING' | 'READY' | 'FAILED' | 'NONE';
  statusLabel: string;
};

const fallbackProfile: VoiceProfile = {
  id: 'me',
  name: '내 목소리',
  tag: '내 프로필',
  isMe: true,
  modelId: null,
  status: 'NONE',
  statusLabel: '학습 전',
};

const getVisibilityLabel = (settings: VisibilitySettings, peopleCount: number) => {
  if (settings.type === 'public') {
    return peopleCount > 0 ? `전체 공개 · ${peopleCount}명` : '전체 공개';
  }

  if (settings.type === 'private') {
    return '비공개';
  }

  if (settings.selectedPersonIds.length === 0) {
    return '일부 공개';
  }

  return `일부 공개 · ${settings.selectedPersonIds.length}명`;
};

const getVoiceStatusLabel = (status?: string | null) => {
  switch (status) {
    case 'READY':
      return '사용 가능';
    case 'PROCESSING':
      return '학습 중';
    case 'FAILED':
      return '학습 실패';
    default:
      return '학습 전';
  }
};

const resolveVisibleUserIds = (settings: VisibilitySettings, people: PersonInfo[]) => {
  if (settings.type === 'public') {
    return people.map((person) => person.id);
  }

  if (settings.type === 'private') {
    return [];
  }

  return settings.selectedPersonIds;
};

const EchoPage = () => {
  const router = useRouter();
  const { data: profile } = useMyProfileQuery();
  const { data: myVoiceModel } = useMyVoiceModelQuery();
  const { data: availableVoiceModels = [] } = useAvailableVoiceModelsQuery();
  const { data: connections = [] } = useConnectionsQuery();
  const { itemsByConnection } = useAllConnectionMembersQuery(
    connections.map((connection) => connection.id),
  );
  const generateTtsMutation = useGenerateTtsMutation();
  const grantVoicePermissionMutation = useGrantVoicePermissionMutation();
  const revokeVoicePermissionMutation = useRevokeVoicePermissionMutation();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [promptText, setPromptText] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [generatedVoiceAsset, setGeneratedVoiceAsset] = useState<VoiceAsset | null>(null);
  const [visibilitySettings, setVisibilitySettings] = useState<VisibilitySettings>({
    type: 'private',
    selectedPersonIds: [],
  });

  const people = useMemo<PersonInfo[]>(() => {
    const peopleMap = new Map<string, PersonInfo>();

    Object.values(itemsByConnection).forEach((group) => {
      group?.items.forEach((member) => {
        if (profile?.id === member.user_id) {
          return;
        }

        peopleMap.set(member.user_id, { id: member.user_id, name: member.nickname });
      });
    });

    return Array.from(peopleMap.values());
  }, [itemsByConnection, profile?.id]);

  const groups = useMemo<GroupInfo[]>(
    () =>
      connections.map((connection) => ({
        id: connection.id,
        name: connection.name,
        members:
          itemsByConnection[connection.id]?.items
            .filter((member) => member.user_id !== profile?.id)
            .map((member) => ({
              id: member.user_id,
              name: member.nickname,
            })) ?? [],
      })),
    [connections, itemsByConnection, profile?.id],
  );

  const users = useMemo<VoiceProfile[]>(() => {
    const myAvailableModel = availableVoiceModels.find((model) => model.is_mine);
    const me = profile
      ? {
          id: profile.id,
          name: profile.nickname || profile.username || fallbackProfile.name,
          tag: '내 프로필',
          isMe: true,
          modelId: myAvailableModel?.id ?? myVoiceModel?.id ?? null,
          status: (myAvailableModel?.status ??
            myVoiceModel?.status ??
            'NONE') as VoiceProfile['status'],
          statusLabel: getVoiceStatusLabel(myAvailableModel?.status ?? myVoiceModel?.status),
        }
      : fallbackProfile;

    const relatedProfiles = availableVoiceModels
      .filter((model) => !model.is_mine)
      .map((model) => ({
        id: model.id,
        name: model.owner_nickname,
        tag: '공유받은 음성',
        modelId: model.id,
        status: model.status,
        statusLabel: getVoiceStatusLabel(model.status),
      }));

    return [me, ...relatedProfiles];
  }, [availableVoiceModels, myVoiceModel?.id, myVoiceModel?.status, profile]);

  const activeSelectedUserId =
    selectedUserId && users.some((user) => user.id === selectedUserId)
      ? selectedUserId
      : (users[0]?.id ?? null);
  const currentUser = users.find((user) => user.id === activeSelectedUserId) ?? fallbackProfile;
  const isViewingMe = currentUser.isMe === true;
  const normalizedSearchTerm = searchTerm.trim().toLowerCase();
  const filteredUsers = users.filter(
    (user) =>
      user.name.toLowerCase().includes(normalizedSearchTerm) ||
      user.tag.toLowerCase().includes(normalizedSearchTerm),
  );
  const isGenerateDisabled =
    promptText.trim().length === 0 || !currentUser.modelId || generateTtsMutation.isPending;

  const handleGenerateVoice = async () => {
    const trimmedPrompt = promptText.trim();

    if (!trimmedPrompt) {
      toast.info('먼저 변환할 문장을 입력해 주세요.');
      return;
    }

    if (!currentUser.modelId) {
      toast.error('선택한 음성 모델은 아직 사용할 수 없습니다.');
      return;
    }

    try {
      const voiceAsset = await generateTtsMutation.mutateAsync({
        voice_profile_id: currentUser.modelId,
        text: trimmedPrompt,
      });

      setGeneratedVoiceAsset(voiceAsset);
      toast.success(`${currentUser.name} 음성 생성이 완료되었습니다.`);
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? getErrorMessage(error, '음성 생성에 실패했습니다.')
        : '음성 생성에 실패했습니다.';

      toast.error(message);
    }
  };

  const handleSaveVisibility = async (settings: VisibilitySettings) => {
    if (!myVoiceModel) {
      toast.info('먼저 내 음성 모델을 학습한 뒤 공유할 수 있습니다.');
      return;
    }

    const prevUserIds = new Set(resolveVisibleUserIds(visibilitySettings, people));
    const nextUserIds = new Set(resolveVisibleUserIds(settings, people));
    const userIdsToGrant = Array.from(nextUserIds).filter((userId) => !prevUserIds.has(userId));
    const userIdsToRevoke = Array.from(prevUserIds).filter((userId) => !nextUserIds.has(userId));

    try {
      await Promise.all([
        ...userIdsToGrant.map((userId) =>
          grantVoicePermissionMutation.mutateAsync({ user_id: userId }),
        ),
        ...userIdsToRevoke.map((userId) => revokeVoicePermissionMutation.mutateAsync(userId)),
      ]);

      setVisibilitySettings(settings);
      setIsModalOpen(false);
      toast.success('음성 모델 공유 설정을 반영했습니다.');
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? getErrorMessage(error, '공유 설정 저장에 실패했습니다.')
        : '공유 설정 저장에 실패했습니다.';

      toast.error(message);
    }
  };

  return (
    <CenteredPageWrapper>
      <>
        <S.Container>
          <S.PageHeader>
            <S.PageTitle>추억의 메아리</S.PageTitle>
            <S.PageDescription>학습한 목소리로 문장을 다시 들려드립니다.</S.PageDescription>
          </S.PageHeader>

          <S.Grid>
            <S.Sidebar>
              <S.SearchWrapper>
                <S.SearchIconWrapper>
                  <Search size={14} />
                </S.SearchIconWrapper>
                <S.SearchInput
                  type="text"
                  placeholder="이름 또는 관계로 검색"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
              </S.SearchWrapper>

              <S.Divider />

              <S.UserList>
                {filteredUsers.length > 0 ? (
                  filteredUsers.map((user) => (
                    <S.UserItem
                      key={user.id}
                      $isMe={user.isMe}
                      $isSelected={activeSelectedUserId === user.id}
                      onClick={() => setSelectedUserId(user.id)}
                    >
                      <S.UserAvatar $isMe={user.isMe}>
                        <User size={18} />
                      </S.UserAvatar>
                      <S.UserInfo>
                        <S.UserName $isSelected={activeSelectedUserId === user.id}>
                          {user.name}
                        </S.UserName>
                        <S.UserMetaRow>
                          <S.UserTag>{user.tag}</S.UserTag>
                          {user.isMe && <S.MeBadge>MY VOICE</S.MeBadge>}
                        </S.UserMetaRow>
                        <S.UserStatus>{user.statusLabel}</S.UserStatus>
                      </S.UserInfo>
                    </S.UserItem>
                  ))
                ) : (
                  <S.EmptyStateText>
                    &quot;{searchTerm}&quot;에 대한 검색 결과가 없습니다.
                  </S.EmptyStateText>
                )}
              </S.UserList>
            </S.Sidebar>

            <S.MainContent>
              <S.ProfileArea>
                <S.ProfileLeft>
                  <S.ProfileAvatar>
                    <User size={24} />
                  </S.ProfileAvatar>
                  <S.ProfileInfo>
                    <S.ProfileNameRow>
                      <S.ProfileName>{currentUser.name}</S.ProfileName>
                      {isViewingMe && (
                        <S.SettingsButton onClick={() => setIsModalOpen(true)}>
                          <Settings size={12} /> 공유 설정
                        </S.SettingsButton>
                      )}
                    </S.ProfileNameRow>
                    <S.ProfileMeta>
                      {isViewingMe
                        ? `내 학습 음성 · ${getVisibilityLabel(visibilitySettings, people.length)}`
                        : `${currentUser.tag} · ${currentUser.statusLabel}`}
                    </S.ProfileMeta>
                  </S.ProfileInfo>
                </S.ProfileLeft>

                {isViewingMe && (
                  <S.LearnVoiceButton onClick={() => router.push('/echo/learn')}>
                    <Mic size={14} /> 내 목소리 학습하기
                  </S.LearnVoiceButton>
                )}
              </S.ProfileArea>

              <S.ContentSection>
                <S.SectionHeader>
                  <AudioLines size={16} />
                  <S.SectionTitle>문장 입력</S.SectionTitle>
                </S.SectionHeader>

                <S.TextareaWrapper>
                  <S.StyledTextarea
                    value={promptText}
                    onChange={(event) => setPromptText(event.target.value)}
                    placeholder={`${currentUser.name}의 목소리로 다시 듣고 싶은 문장을 입력해 주세요.`}
                  />
                </S.TextareaWrapper>

                <S.TextareaFooter>
                  <S.HelperText>생성할 문장을 입력하고 사용할 목소리를 선택해 주세요.</S.HelperText>
                  <S.CharacterCount>{promptText.trim().length}자</S.CharacterCount>
                </S.TextareaFooter>

                <S.PlayButtonWrapper>
                  <S.PlayButton $isDisabled={isGenerateDisabled} onClick={handleGenerateVoice}>
                    {generateTtsMutation.isPending ? (
                      <LoaderCircle size={16} className="spin" />
                    ) : (
                      <Play size={16} fill="currentColor" />
                    )}
                    {generateTtsMutation.isPending
                      ? '음성 생성 중...'
                      : `${currentUser.name} 음성으로 생성하기`}
                  </S.PlayButton>
                </S.PlayButtonWrapper>

                {generatedVoiceAsset ? (
                  <S.TestPanel>
                    <S.TestPanelHeader>
                      <AudioLines size={16} />
                      <S.TestPanelTitle>생성된 음성</S.TestPanelTitle>
                    </S.TestPanelHeader>
                    <S.TestRow>
                      <S.TestLabel>생성 모델</S.TestLabel>
                      <S.TestValue>{currentUser.name}</S.TestValue>
                    </S.TestRow>
                    <S.TestRow>
                      <S.TestLabel>생성 시각</S.TestLabel>
                      <S.TestValue>
                        {new Intl.DateTimeFormat('ko-KR', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        }).format(new Date(generatedVoiceAsset.created_at))}
                      </S.TestValue>
                    </S.TestRow>
                    <S.AudioPlayer controls src={generatedVoiceAsset.voice_url}>
                      브라우저가 오디오 재생을 지원하지 않습니다.
                    </S.AudioPlayer>
                  </S.TestPanel>
                ) : null}
              </S.ContentSection>
            </S.MainContent>
          </S.Grid>
        </S.Container>

        <VisibilityModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleSaveVisibility}
          initialSettings={visibilitySettings}
          groups={groups}
          people={people}
        />
      </>
    </CenteredPageWrapper>
  );
};

export default EchoPage;
