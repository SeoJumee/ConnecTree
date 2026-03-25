'use client';

import { useMemo, useState } from 'react';
import { Search, User, X } from 'lucide-react';
import styled from 'styled-components';
import { toast } from 'react-toastify';
import * as S from './Modal.style';
import { useCreateConnectionMutation, useSearchUsersMutation } from '@/hooks/queries/story';
import type { ConnectionSearchUser } from '@/types/connection';

const getErrorMessage = (error: unknown, fallback: string) => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as { response?: { data?: { message?: string } } }).response?.data?.message === 'string'
  ) {
    return (error as { response?: { data?: { message?: string } } }).response!.data!.message!;
  }

  return fallback;
};

interface AddGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AddGroupModal({ isOpen, onClose }: AddGroupModalProps) {
  const createConnectionMutation = useCreateConnectionMutation();
  const searchUsersMutation = useSearchUsersMutation();
  const [groupName, setGroupName] = useState('');
  const [searchValue, setSearchValue] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<ConnectionSearchUser[]>([]);

  const searchResult = useMemo(
    () => searchUsersMutation.data?.[0] ?? null,
    [searchUsersMutation.data],
  );

  if (!isOpen) return null;

  const resetAndClose = () => {
    setGroupName('');
    setSearchValue('');
    setSelectedUsers([]);
    searchUsersMutation.reset();
    onClose();
  };

  const handleSearch = async () => {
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

  const handleAddUser = () => {
    if (!searchResult) {
      toast.error('먼저 추가할 사용자를 검색해 주세요.');
      return;
    }

    setSelectedUsers((prev) => {
      if (prev.some((user) => user.id === searchResult.id)) {
        return prev;
      }
      return [...prev, searchResult];
    });
    setSearchValue('');
    searchUsersMutation.reset();
  };

  const handleRemoveUser = (userId: string) => {
    setSelectedUsers((prev) => prev.filter((user) => user.id !== userId));
  };

  const handleSubmit = async () => {
    const trimmedName = groupName.trim();
    if (!trimmedName) {
      toast.error('그룹 이름을 입력해 주세요.');
      return;
    }

    try {
      await createConnectionMutation.mutateAsync({
        name: trimmedName,
        members: selectedUsers.map((user) => ({
          user_id: user.id,
          role: 'MEMBER',
        })),
      });

      toast.success('그룹을 생성했습니다.');
      resetAndClose();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, '그룹 생성에 실패했습니다.'));
    }
  };

  return (
    <S.Overlay onClick={resetAndClose}>
      <S.ModalContainer onClick={(e) => e.stopPropagation()}>
        <S.Header>
          그룹 추가
          <S.CloseButton onClick={resetAndClose}>
            <X size={20} />
          </S.CloseButton>
        </S.Header>

        <S.FormGroup>
          <S.Label>그룹 이름</S.Label>
          <S.Input
            placeholder="그룹 이름을 작성해주세요."
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
        </S.FormGroup>

        <S.FormGroup>
          <S.Label>구성원 추가</S.Label>
          <SearchInputRow>
            <Search size={16} color="#94a3b8" />
            <SearchInput
              placeholder="추가할 사용자 UUID를 입력하세요"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleSearch();
                }
              }}
            />
            <InlineButton type="button" onClick={() => void handleSearch()}>
              검색
            </InlineButton>
          </SearchInputRow>
          {selectedUsers.length ? (
            <TagList>
              {selectedUsers.map((user) => (
                <Tag key={user.id}>
                  {user.nickname}
                  <button type="button" onClick={() => handleRemoveUser(user.id)}>
                    <X size={12} />
                  </button>
                </Tag>
              ))}
            </TagList>
          ) : null}
        </S.FormGroup>

        <UserList>
          {searchUsersMutation.isPending ? (
            <EmptyText>검색 중입니다.</EmptyText>
          ) : searchResult ? (
            <UserItem>
              <Avatar>
                <User size={14} color="#64748b" />
              </Avatar>
              <UserInfo>
                <UserName>{searchResult.nickname}</UserName>
                <UserMeta>{searchResult.id}</UserMeta>
              </UserInfo>
              <InlineButton type="button" onClick={handleAddUser}>
                추가
              </InlineButton>
            </UserItem>
          ) : (
            <EmptyText>UUID로 사용자를 검색하면 여기 표시됩니다.</EmptyText>
          )}
        </UserList>

        <S.ButtonGroup>
          <S.Button $variant="cancel" onClick={resetAndClose}>
            취소
          </S.Button>
          <S.Button
            $variant="confirm"
            onClick={() => void handleSubmit()}
            disabled={createConnectionMutation.isPending}
          >
            {createConnectionMutation.isPending ? '생성 중...' : '그룹 추가하기'}
          </S.Button>
        </S.ButtonGroup>
      </S.ModalContainer>
    </S.Overlay>
  );
}

const SearchInputRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.6rem 1rem;
  border: 1px solid #16a34a;
  border-radius: 8px;
`;

const SearchInput = styled.input`
  flex: 1;
  border: none;
  outline: none;
  font-size: 0.9rem;
`;

const InlineButton = styled.button`
  border: none;
  border-radius: 8px;
  background: #16a34a;
  color: #fff;
  padding: 0.45rem 0.75rem;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
`;

const TagList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.5rem;
`;

const Tag = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  background: #f0fdf4;
  color: #16a34a;
  padding: 0.35rem 0.6rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;

  button {
    border: none;
    background: transparent;
    color: inherit;
    display: inline-flex;
    cursor: pointer;
    padding: 0;
  }
`;

const UserList = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 88px;
  max-height: 160px;
  overflow-y: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 0.5rem;
`;

const UserItem = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem;
`;

const Avatar = styled.div`
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const UserInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const UserName = styled.div`
  font-size: 0.9rem;
  color: #334155;
  font-weight: 600;
`;

const UserMeta = styled.div`
  font-size: 0.75rem;
  color: #64748b;
  word-break: break-all;
`;

const EmptyText = styled.div`
  color: #94a3b8;
  font-size: 0.85rem;
  text-align: center;
  padding: 1.25rem 0.5rem;
`;
