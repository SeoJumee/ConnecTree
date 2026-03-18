'use client';

import React, { useState } from 'react';
import { AudioLines, Search, User, Settings, Mic, Play } from 'lucide-react';
import { useRouter } from 'next/navigation';
import * as S from './echo.style';
import { VisibilityModal } from '@/components/common';
import type { VisibilitySettings, GroupInfo, PersonInfo } from '@/components/common';
import { CenteredPageWrapper } from '@/components/common/common.style';

const EchoPage = () => {
  const router = useRouter();
  const [selectedUser, setSelectedUser] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [visibilitySettings, setVisibilitySettings] = useState<VisibilitySettings>({
    type: 'public',
    selectedPersonIds: [],
  });

  const users = [
    { name: '김유저', tag: '나', active: true },
    { name: '류성민', tag: '가족' },
    { name: '이병윤', tag: '가족, 친구' },
    { name: '최성호', tag: '가족' },
    { name: '편힘찬', tag: '가족' },
    { name: '이현준', tag: '가족' },
  ];

  const groups: GroupInfo[] = [
    {
      id: 'g1',
      name: '가족',
      members: [
        { id: 'u2', name: '류성민' },
        { id: 'u4', name: '최성호' },
        { id: 'u5', name: '편힘찬' },
        { id: 'u6', name: '이현준' },
      ],
    },
    { id: 'g2', name: '친구', members: [{ id: 'u3', name: '이병윤' }] },
  ];

  const people: PersonInfo[] = [
    { id: 'u2', name: '류성민' },
    { id: 'u3', name: '이병윤' },
    { id: 'u4', name: '최성호' },
    { id: 'u5', name: '편힘찬' },
    { id: 'u6', name: '이현준' },
  ];

  return (
    <CenteredPageWrapper>
      <>
        <S.Container>
          <S.PageHeader>
            <S.PageTitle>추억의 메아리</S.PageTitle>
            <S.PageDescription>목소리를 들어보세요.</S.PageDescription>
          </S.PageHeader>

          <S.Grid>
            {/* Left Sidebar */}
            <S.Sidebar>
              <S.SearchWrapper>
                <S.SearchIconWrapper>
                  <Search size={14} />
                </S.SearchIconWrapper>
                <S.SearchInput type="text" placeholder="이름으로 검색" />
              </S.SearchWrapper>

              <S.Divider />

              <S.UserList>
                {users.map((user, idx) => (
                  <S.UserItem
                    key={idx}
                    $isSelected={selectedUser === idx}
                    onClick={() => setSelectedUser(idx)}
                  >
                    <S.UserAvatar>
                      <User size={18} />
                    </S.UserAvatar>
                    <S.UserInfo>
                      <S.UserName $isSelected={selectedUser === idx}>{user.name}</S.UserName>
                      <S.UserTag>{user.tag}</S.UserTag>
                    </S.UserInfo>
                  </S.UserItem>
                ))}
              </S.UserList>
            </S.Sidebar>

            {/* Right Content */}
            <S.MainContent>
              {/* Top Profile Area */}
              <S.ProfileArea>
                <S.ProfileLeft>
                  <S.ProfileAvatar>
                    <User size={24} />
                  </S.ProfileAvatar>
                  <S.ProfileInfo>
                    <S.ProfileNameRow>
                      <S.ProfileName>김유저</S.ProfileName>
                      <S.SettingsButton onClick={() => setIsModalOpen(true)}>
                        <Settings size={12} /> 공개 설정
                      </S.SettingsButton>
                    </S.ProfileNameRow>
                  </S.ProfileInfo>
                </S.ProfileLeft>
                <S.LearnVoiceButton onClick={() => router.push('/echo/learn')}>
                  <Mic size={14} /> 내 목소리 학습하기
                </S.LearnVoiceButton>
              </S.ProfileArea>

              <S.ContentSection>
                <S.SectionHeader>
                  <AudioLines size={16} />
                  <S.SectionTitle>목소리 듣기</S.SectionTitle>
                </S.SectionHeader>

                <S.TextareaWrapper>
                  <S.StyledTextarea placeholder="김유저님의 목소리로 듣고 싶은 말을 자유롭게 입력하세요." />
                </S.TextareaWrapper>

                <S.PlayButtonWrapper>
                  <S.PlayButton>
                    <Play size={16} fill="currentColor" />
                    김유저님의 목소리로 재생하기
                  </S.PlayButton>
                </S.PlayButtonWrapper>
              </S.ContentSection>
            </S.MainContent>
          </S.Grid>
        </S.Container>
        <VisibilityModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={(settings) => setVisibilitySettings(settings)}
          initialSettings={visibilitySettings}
          groups={groups}
          people={people}
        />
      </>
    </CenteredPageWrapper>
  );
};

export default EchoPage;
