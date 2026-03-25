'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import * as S from './Modal.style';
import styled from 'styled-components';
import { toast } from 'react-toastify';

interface AddFriendModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MOCK_USER_DATA = {
  id: 'akane1234',
  name: '쿠로카와 아카네',
  profileImg: 'https://via.placeholder.com/100',
};

export default function AddFriendModal({ isOpen, onClose }: AddFriendModalProps) {
  const [searchValue, setSearchValue] = useState('');
  const [isSearched, setIsSearched] = useState(false);
  const [searchedUser, setSearchedUser] = useState<typeof MOCK_USER_DATA | null>(null);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (searchValue === MOCK_USER_DATA.id) {
        setSearchedUser(MOCK_USER_DATA);
        setIsSearched(true);
      } else {
        toast.error('유저를 찾을 수 없습니다.');
        setIsSearched(false);
      }
    }
  };

  const handleClose = () => {
    setSearchValue('');
    setIsSearched(false);
    onClose();
  };

  const handleClick = () => {
    toast.success('구성원이 추가되었습니다.');
  };

  return (
    <S.Overlay onClick={handleClose}>
      <S.ModalContainer onClick={(e) => e.stopPropagation()}>
        <S.Header>
          구성원 추가
          <S.CloseButton onClick={handleClose}>
            <X size={20} />
          </S.CloseButton>
        </S.Header>

        <S.FormGroup>
          <S.Input
            placeholder="아이디를 입력해주세요"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
          />
        </S.FormGroup>

        {isSearched && searchedUser && (
          <ProfileCard>
            <ProfileImage src={searchedUser.profileImg} alt="profile" />
            <ProfileName>{searchedUser.name}</ProfileName>
          </ProfileCard>
        )}

        <S.ButtonGroup>
          <S.Button $variant="cancel" onClick={handleClose}>
            취소
          </S.Button>
          <S.Button $variant="confirm" disabled={!isSearched} onClick={handleClick}>
            구성원 추가하기
          </S.Button>
        </S.ButtonGroup>
      </S.ModalContainer>
    </S.Overlay>
  );
}

const ProfileCard = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
  margin: 10px 0;
  background: #ffffff;
  border: 1px solid #f1f5f9;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
`;

const ProfileImage = styled.img`
  width: 100px;
  height: 100px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: 12px;
  border: 1px solid #e2e8f0;
`;

const ProfileName = styled.div`
  font-size: 1.1rem;
  font-weight: 800;
  color: #1e293b;
`;
