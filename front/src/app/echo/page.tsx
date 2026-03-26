'use client';

import { useMemo, useState } from 'react';
import { AudioLines, Mic, Play, Search, Settings, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import * as S from './echo.style';
import { CenteredPageWrapper } from '@/components/common/common.style';
import { VisibilityModal } from '@/components/common';
import type { GroupInfo, PersonInfo, VisibilitySettings } from '@/components/common';
import { useMyProfileQuery } from '@/hooks/queries/profile';

type VoiceProfile = {
  id: string;
  name: string;
  tag: string;
  isMe?: boolean;
};

const fallbackProfile: VoiceProfile = {
  id: 'me',
  name: '내 목소리',
  tag: '내 프로필',
  isMe: true,
};

const relatedProfiles: VoiceProfile[] = [
  { id: 'p-1', name: '류성민', tag: '가족' },
  { id: 'p-2', name: '이병윤', tag: '가족' },
  { id: 'p-3', name: '최성호', tag: '친구' },
  { id: 'p-4', name: '편힘찬', tag: '친구' },
  { id: 'p-5', name: '도익환', tag: '지인' },
];

const groups: GroupInfo[] = [
  {
    id: 'family',
    name: '가족',
    members: [
      { id: 'p-1', name: '류성민' },
      { id: 'p-2', name: '이병윤' },
    ],
  },
  {
    id: 'friends',
    name: '친구',
    members: [
      { id: 'p-3', name: '최성호' },
      { id: 'p-4', name: '편힘찬' },
    ],
  },
];

const people: PersonInfo[] = relatedProfiles.map(({ id, name }) => ({ id, name }));

const getVisibilityLabel = (settings: VisibilitySettings) => {
  if (settings.type === 'public') return '전체 공개';
  if (settings.type === 'private') return '비공개';
  if (settings.selectedPersonIds.length === 0) return '일부 공개';
  return `일부 공개 · ${settings.selectedPersonIds.length}명`;
};

const EchoPage = () => {
  const router = useRouter();
  const { data: profile } = useMyProfileQuery();
  const [selectedUser, setSelectedUser] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [promptText, setPromptText] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [visibilitySettings, setVisibilitySettings] = useState<VisibilitySettings>({
    type: 'public',
    selectedPersonIds: [],
  });

  const users = useMemo<VoiceProfile[]>(() => {
    const me = profile
      ? {
          id: profile.id,
          name: profile.nickname || profile.username || fallbackProfile.name,
          tag: '내 프로필',
          isMe: true,
        }
      : fallbackProfile;

    return [me, ...relatedProfiles];
  }, [profile]);

  const currentUser = users[selectedUser] ?? users[0];
  const isViewingMe = currentUser?.isMe === true;
  const normalizedSearchTerm = searchTerm.trim().toLowerCase();
  const filteredUsers = users
    .map((user, index) => ({ ...user, index }))
    .filter(
      (user) =>
        user.name.toLowerCase().includes(normalizedSearchTerm) ||
        user.tag.toLowerCase().includes(normalizedSearchTerm),
    );

  const handleGenerateVoice = () => {
    const trimmedPrompt = promptText.trim();

    if (!trimmedPrompt) {
      toast.info('먼저 변환할 문장을 입력해 주세요.');
      return;
    }

    toast.info(`${currentUser.name} 음성 합성은 아직 연동 전입니다.`);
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
                      $isSelected={selectedUser === user.index}
                      onClick={() => setSelectedUser(user.index)}
                    >
                      <S.UserAvatar $isMe={user.isMe}>
                        <User size={18} />
                      </S.UserAvatar>
                      <S.UserInfo>
                        <S.UserName $isSelected={selectedUser === user.index}>
                          {user.name}
                        </S.UserName>
                        <S.UserMetaRow>
                          <S.UserTag>{user.tag}</S.UserTag>
                          {user.isMe && <S.MeBadge>MY VOICE</S.MeBadge>}
                        </S.UserMetaRow>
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
                        : `${currentUser.tag}의 저장된 음성`}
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
                  <S.HelperText>
                    실제 음성 합성 API가 아직 연결되지 않아 현재는 입력과 대상 선택 흐름만
                    제공합니다.
                  </S.HelperText>
                  <S.CharacterCount>{promptText.trim().length}자</S.CharacterCount>
                </S.TextareaFooter>

                <S.PlayButtonWrapper>
                  <S.PlayButton
                    $isDisabled={promptText.trim().length === 0}
                    onClick={handleGenerateVoice}
                  >
                    <Play size={16} fill="currentColor" />
                    {currentUser.name} 음성으로 재생 준비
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
