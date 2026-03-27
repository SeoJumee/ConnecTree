'use client';

import { useMemo, useState } from 'react';
import { User, X } from 'lucide-react';
import styled from 'styled-components';
import { toast } from 'react-toastify';
import * as S from './Modal.style';
import { useAddConnectionMembersMutation, useSearchUsersMutation } from '@/hooks/queries/story';

const getErrorMessage = (error: unknown, fallback: string) => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as { response?: { data?: { message?: string } } }).response?.data?.message ===
      'string'
  ) {
    return (error as { response?: { data?: { message?: string } } }).response!.data!.message!;
  }

  return fallback;
};

interface AddFriendModalProps {
  isOpen: boolean;
  onClose: () => void;
  connectionId: string | null;
  connectionName: string | null;
}

export default function AddFriendModal({
  isOpen,
  onClose,
  connectionId,
  connectionName,
}: AddFriendModalProps) {
  const searchUsersMutation = useSearchUsersMutation();
  const addMembersMutation = useAddConnectionMembersMutation(connectionId ?? '');
  const [searchValue, setSearchValue] = useState('');

  const searchedUser = useMemo(
    () => searchUsersMutation.data?.[0] ?? null,
    [searchUsersMutation.data],
  );

  if (!isOpen) return null;

  const handleClose = () => {
    setSearchValue('');
    searchUsersMutation.reset();
    onClose();
  };

  const handleSearch = async () => {
    if (!connectionId) {
      toast.error('먼저 그룹을 선택해 주세요.');
      return;
    }

    const query = searchValue.trim();
    if (!query) {
      toast.error('추가할 사용자 UUID를 입력해 주세요.');
      return;
    }

    try {
      const result = await searchUsersMutation.mutateAsync(query);
      if (!result.length) {
        toast.error('일치하는 사용자를 찾지 못했습니다.');
      }
    } catch {
      toast.error('사용자 검색에 실패했습니다.');
    }
  };

  const handleAddMember = async () => {
    if (!connectionId) {
      toast.error('먼저 그룹을 선택해 주세요.');
      return;
    }

    if (!searchedUser) {
      toast.error('먼저 추가할 사용자를 검색해 주세요.');
      return;
    }

    try {
      await addMembersMutation.mutateAsync([
        {
          user_id: searchedUser.id,
          role: 'MEMBER',
        },
      ]);
      toast.success('구성원을 추가했습니다.');
      handleClose();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, '구성원 추가에 실패했습니다.'));
    }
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

        <GroupHint>
          {connectionName ? `${connectionName} 그룹에 추가` : '선택된 그룹 없음'}
        </GroupHint>

        <S.FormGroup>
          <SearchRow>
            <S.Input
              placeholder="추가할 사용자 UUID를 입력해주세요"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleSearch();
                }
              }}
              autoFocus
            />
            <SearchButton type="button" onClick={() => void handleSearch()}>
              검색
            </SearchButton>
          </SearchRow>
        </S.FormGroup>

        {searchUsersMutation.isPending ? (
          <ProfileCard>
            <ProfileName>검색 중입니다.</ProfileName>
          </ProfileCard>
        ) : searchedUser ? (
          <ProfileCard>
            <Avatar>
              <User size={28} color="#64748b" />
            </Avatar>
            <ProfileName>{searchedUser.nickname}</ProfileName>
            <ProfileMeta>{searchedUser.id}</ProfileMeta>
          </ProfileCard>
        ) : null}

        <S.ButtonGroup>
          <S.Button $variant="cancel" onClick={handleClose}>
            취소
          </S.Button>
          <S.Button
            $variant="confirm"
            disabled={!connectionId || !searchedUser || addMembersMutation.isPending}
            onClick={() => void handleAddMember()}
          >
            {addMembersMutation.isPending ? '추가 중...' : '구성원 추가하기'}
          </S.Button>
        </S.ButtonGroup>
      </S.ModalContainer>
    </S.Overlay>
  );
}

const GroupHint = styled.div`
  font-size: 0.85rem;
  color: #64748b;
`;

const SearchRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

const SearchButton = styled.button`
  flex-shrink: 0;
  border: none;
  border-radius: 10px;
  background: #16a34a;
  color: #fff;
  padding: 0.8rem 1rem;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
`;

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

const Avatar = styled.div`
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
`;

const ProfileName = styled.div`
  font-size: 1.1rem;
  font-weight: 800;
  color: #1e293b;
`;

const ProfileMeta = styled.div`
  margin-top: 6px;
  font-size: 0.78rem;
  color: #64748b;
  text-align: center;
  word-break: break-all;
`;
