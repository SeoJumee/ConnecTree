'use client';

import { useMemo, useState } from 'react';
import { AudioLines, LoaderCircle, Mic, Play, Search, Settings, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import * as S from './echo.style';
import { CenteredPageWrapper } from '@/components/common/common.style';
import { VisibilityModal } from '@/components/common';
import type { GroupInfo, PersonInfo, VisibilitySettings } from '@/components/common';
import { useMyProfileQuery } from '@/hooks/queries/profile';
import { useAllConnectionMembersQuery, useConnectionsQuery } from '@/hooks/queries/story';
import { useAvailableVoiceModelsQuery, useGenerateTtsMutation, useMyVoiceModelQuery } from '@/hooks/queries/voice';

type VoiceProfile = {
  id: string;
  name: string;
  tag: string;
  isMe?: boolean;
  modelId: string | null;
  statusLabel: string;
};

const fallbackProfile: VoiceProfile = {
  id: 'me',
  name: '내 목소리',
  tag: '내 프로필',
  isMe: true,
  modelId: null,
  statusLabel: '학습 전',
};

const getVisibilityLabel = (settings: VisibilitySettings) => {
  if (settings.type === 'public') return '전체 공개';
  if (settings.type === 'private') return '비공개';
  if (settings.selectedPersonIds.length === 0) return '일부 공개';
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

const EchoPage = () => {
  const router = useRouter();
  const { data: profile } = useMyProfileQuery();
  const { data: myVoiceModel } = useMyVoiceModelQuery();
  const { data: availableVoiceModels = [] } = useAvailableVoiceModelsQuery();
  const { data: connections = [] } = useConnectionsQuery();
  const { itemsByConnection } = useAllConnectionMembersQuery(connections.map((connection) => connection.id));
  const generateTtsMutation = useGenerateTtsMutation();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [promptText, setPromptText] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [visibilitySettings, setVisibilitySettings] = useState<VisibilitySettings>({
    type: 'public',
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
          itemsByConnection[connection.id]?.items.map((member) => ({
            id: member.user_id,
            name: member.nickname,
          })) ?? [],
      })),
    [connections, itemsByConnection],
  );

  const users = useMemo<VoiceProfile[]>(() => {
    const myAvailableModel = availableVoiceModels.find((model) => model.is_mine);
    const me = profile
      ? {
          id: profile.id,
          name: profile.nickname || profile.username || fallbackProfile.name,
          tag: '내 프로필',
          isMe: true,
          modelId: myAvailableModel?.id ?? null,
          statusLabel: getVoiceStatusLabel(myAvailableModel?.status ?? myVoiceModel?.status),
        }
      : fallbackProfile;

    const relatedProfiles = availableVoiceModels
      .filter((model) => !model.is_mine)
      .map((model) => ({
        id: model.id,
        name: model.owner_nickname,
        tag: '권한이 있는 음성',
        modelId: model.id,
        statusLabel: getVoiceStatusLabel(model.status),
      }));

    return [me, ...relatedProfiles];
  }, [availableVoiceModels, myVoiceModel?.status, profile]);

  const activeSelectedUserId =
    selectedUserId && users.some((user) => user.id === selectedUserId)
      ? selectedUserId
      : users[0]?.id ?? null;
  const currentUser = users.find((user) => user.id === activeSelectedUserId) ?? users[0];
  const isViewingMe = currentUser?.isMe === true;
  const normalizedSearchTerm = searchTerm.trim().toLowerCase();
  const filteredUsers = users
    .filter(
      (user) =>
        user.name.toLowerCase().includes(normalizedSearchTerm) ||
        user.tag.toLowerCase().includes(normalizedSearchTerm),
    );

  const handleGenerateVoice = async () => {
    const trimmedPrompt = promptText.trim();

    if (!trimmedPrompt) {
      toast.info('먼저 변환할 문장을 입력해 주세요.');
      return;
    }

    if (!currentUser?.modelId) {
      toast.error('선택한 음성 모델은 아직 사용할 수 없습니다.');
      return;
    }

    try {
      await generateTtsMutation.mutateAsync({
        voice_model_id: currentUser.modelId,
        text: trimmedPrompt,
      });

      toast.success(`${currentUser.name} 음성 생성이 완료되었습니다.`);
    } catch {
      toast.error('음성 생성에 실패했습니다.');
    }
  };

  return (
    <CenteredPageWrapper>
      <>
        <S.Container>
          <S.PageHeader>
            <S.PageTitle>추억의 메아리</S.PageTitle>
            <S.PageDescription>학습한 목소리로 문장을 다시 들려줍니다.</S.PageDescription>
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
                          <Settings size={12} /> 공개 설정
                        </S.SettingsButton>
                      )}
                    </S.ProfileNameRow>
                    <S.ProfileMeta>
                      {isViewingMe
                        ? `내 학습 음성 · ${getVisibilityLabel(visibilitySettings)}`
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
                  <S.HelperText>생성할 문장을 입력하고 원하는 목소리를 선택해 주세요.</S.HelperText>
                  <S.CharacterCount>{promptText.trim().length}자</S.CharacterCount>
                </S.TextareaFooter>

                <S.PlayButtonWrapper>
                  <S.PlayButton
                    $isDisabled={promptText.trim().length === 0 || generateTtsMutation.isPending}
                    onClick={handleGenerateVoice}
                  >
                    {generateTtsMutation.isPending ? (
                      <LoaderCircle size={16} className="spin" />
                    ) : (
                      <Play size={16} fill="currentColor" />
                    )}
                    {generateTtsMutation.isPending
                      ? '음성 생성 중...'
                      : `${currentUser.name} 음성으로 재생 준비`}
                  </S.PlayButton>
                </S.PlayButtonWrapper>
              </S.ContentSection>
            </S.MainContent>
          </S.Grid>
        </S.Container>
        <VisibilityModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={(settings) => {
            setVisibilitySettings(settings);
            toast.success('공개 설정을 반영했습니다.');
          }}
          initialSettings={visibilitySettings}
          groups={groups}
          people={people}
        />
      </>
    </CenteredPageWrapper>
  );
};

export default EchoPage;
