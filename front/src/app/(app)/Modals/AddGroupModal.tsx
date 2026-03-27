'use client';

import { useMemo, useState } from 'react';
import { Search, User, X } from 'lucide-react';
import styled from 'styled-components';
import { toast } from 'react-toastify';
import * as S from './Modal.style';
import { useCreateConnectionMutation, useSearchUsersMutation } from '@/hooks/queries/story';
import type { ConnectionSearchUser } from '@/types/connection';

const TEXT = {
  groupAdd: '그룹 추가',
  groupName: '그룹 이름',
  groupNamePlaceholder: '그룹 이름을 작성해 주세요.',
  memberAdd: '구성원 추가',
  search: '검색',
  add: '추가',
  added: '추가됨',
  cancel: '취소',
  createInProgress: '생성 중...',
  createGroup: '그룹 추가하기',
  searching: '검색 중입니다.',
  noResults: '검색 결과가 없습니다.',
  noQueryUuid: '추가할 사용자 UUID를 입력해 주세요.',
  noQueryName: '추가할 사용자 이름을 입력해 주세요.',
  noUserUuid: '일치하는 UUID의 사용자를 찾지 못했습니다.',
  noUserName: '일치하는 이름의 사용자를 찾지 못했습니다.',
  searchFailed: '사용자 검색에 실패했습니다.',
  alreadyAdded: '이미 추가한 사용자입니다.',
  requireGroupName: '그룹 이름을 입력해 주세요.',
  createSuccess: '그룹이 생성되었습니다.',
  createFailed: '그룹 생성에 실패했습니다.',
  emptyUuidGuide: 'UUID로 사용자를 검색하면 여기 표시됩니다.',
  emptyNameGuide: '이름으로 사용자를 검색하면 여기 표시됩니다.',
  searchUuidPlaceholder: '추가할 사용자 UUID를 입력하세요',
  searchNamePlaceholder: '추가할 사용자 이름을 입력하세요',
  name: '이름',
} as const;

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

type SearchMode = 'uuid' | 'name';

const SEARCH_MODE_OPTIONS: Array<{ value: SearchMode; label: string }> = [
  { value: 'uuid', label: 'UUID' },
  { value: 'name', label: TEXT.name },
];

interface AddGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableUsers: ConnectionSearchUser[];
}

export default function AddGroupModal({ isOpen, onClose, availableUsers }: AddGroupModalProps) {
  const createConnectionMutation = useCreateConnectionMutation();
  const searchUsersMutation = useSearchUsersMutation();
  const [groupName, setGroupName] = useState('');
  const [searchMode, setSearchMode] = useState<SearchMode>('uuid');
  const [searchValue, setSearchValue] = useState('');
  const [hasNameSearchResult, setHasNameSearchResult] = useState(false);
  const [nameSearchResults, setNameSearchResults] = useState<ConnectionSearchUser[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<ConnectionSearchUser[]>([]);

  const searchResults = useMemo(
    () => (searchMode === 'uuid' ? searchUsersMutation.data ?? [] : nameSearchResults),
    [nameSearchResults, searchMode, searchUsersMutation.data],
  );

  if (!isOpen) return null;

  const resetAndClose = () => {
    setGroupName('');
    setSearchMode('uuid');
    setSearchValue('');
    setHasNameSearchResult(false);
    setNameSearchResults([]);
    setSelectedUsers([]);
    searchUsersMutation.reset();
    onClose();
  };

  const handleSearch = async () => {
    const query = searchValue.trim();
    if (!query) {
      toast.error(searchMode === 'uuid' ? TEXT.noQueryUuid : TEXT.noQueryName);
      return;
    }

    try {
      if (searchMode === 'name') {
        const normalizedQuery = query.toLowerCase();
        const result = availableUsers.filter((user) => user.nickname.toLowerCase().includes(normalizedQuery));

        setHasNameSearchResult(true);
        setNameSearchResults(result);

        if (!result.length) {
          toast.error(TEXT.noUserName);
        }
        return;
      }

      const result = await searchUsersMutation.mutateAsync(query);
      if (!result.length) {
        toast.error(searchMode === 'uuid' ? TEXT.noUserUuid : TEXT.noUserName);
      }
    } catch {
      toast.error(TEXT.searchFailed);
    }
  };

  const handleAddUser = (user: ConnectionSearchUser) => {
    setSelectedUsers((prev) => {
      if (prev.some((selectedUser) => selectedUser.id === user.id)) {
        toast.info(TEXT.alreadyAdded);
        return prev;
      }

      return [...prev, user];
    });
  };

  const handleRemoveUser = (userId: string) => {
    setSelectedUsers((prev) => prev.filter((user) => user.id !== userId));
  };

  const handleSearchModeChange = (nextMode: SearchMode) => {
    setSearchMode(nextMode);
    setSearchValue('');
    setHasNameSearchResult(false);
    setNameSearchResults([]);
    searchUsersMutation.reset();
  };

  const handleSubmit = async () => {
    const trimmedName = groupName.trim();
    if (!trimmedName) {
      toast.error(TEXT.requireGroupName);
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

      toast.success(TEXT.createSuccess);
      resetAndClose();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, TEXT.createFailed));
    }
  };

  const searchPlaceholder =
    searchMode === 'uuid' ? TEXT.searchUuidPlaceholder : TEXT.searchNamePlaceholder;
  const emptyMessage = searchUsersMutation.data
    ? TEXT.noResults
    : searchMode === 'uuid'
      ? TEXT.emptyUuidGuide
      : hasNameSearchResult
        ? TEXT.noResults
        : TEXT.emptyNameGuide;

  return (
    <S.Overlay onClick={resetAndClose}>
      <S.ModalContainer onClick={(e) => e.stopPropagation()}>
        <S.Header>
          {TEXT.groupAdd}
          <S.CloseButton onClick={resetAndClose}>
            <X size={20} />
          </S.CloseButton>
        </S.Header>

        <S.FormGroup>
          <S.Label>{TEXT.groupName}</S.Label>
          <S.Input
            placeholder={TEXT.groupNamePlaceholder}
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
        </S.FormGroup>

        <S.FormGroup>
          <S.Label>{TEXT.memberAdd}</S.Label>
          <ModeSwitcher>
            {SEARCH_MODE_OPTIONS.map((option) => (
              <ModeButton
                key={option.value}
                type="button"
                $active={searchMode === option.value}
                onClick={() => handleSearchModeChange(option.value)}
              >
                {option.label}
              </ModeButton>
            ))}
          </ModeSwitcher>
          <SearchInputRow>
            <Search size={16} color="#94a3b8" />
            <SearchInput
              placeholder={searchPlaceholder}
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
              {TEXT.search}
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
          {searchMode === 'uuid' && searchUsersMutation.isPending ? (
            <EmptyText>{TEXT.searching}</EmptyText>
          ) : searchResults.length ? (
            searchResults.map((user) => {
              const isSelected = selectedUsers.some((selectedUser) => selectedUser.id === user.id);

              return (
                <UserItem key={user.id}>
                  <Avatar>
                    <User size={14} color="#64748b" />
                  </Avatar>
                  <UserInfo>
                    <UserName>{user.nickname}</UserName>
                    <UserMeta>{user.id}</UserMeta>
                  </UserInfo>
                  <InlineButton type="button" disabled={isSelected} onClick={() => handleAddUser(user)}>
                    {isSelected ? TEXT.added : TEXT.add}
                  </InlineButton>
                </UserItem>
              );
            })
          ) : (
            <EmptyText>{emptyMessage}</EmptyText>
          )}
        </UserList>

        <S.ButtonGroup>
          <S.Button $variant="cancel" onClick={resetAndClose}>
            {TEXT.cancel}
          </S.Button>
          <S.Button
            $variant="confirm"
            onClick={() => void handleSubmit()}
            disabled={createConnectionMutation.isPending}
          >
            {createConnectionMutation.isPending ? TEXT.createInProgress : TEXT.createGroup}
          </S.Button>
        </S.ButtonGroup>
      </S.ModalContainer>
    </S.Overlay>
  );
}

const ModeSwitcher = styled.div`
  display: inline-flex;
  width: fit-content;
  gap: 0.25rem;
  padding: 0.25rem;
  border-radius: 10px;
  background: #f1f5f9;
`;

const ModeButton = styled.button<{ $active: boolean }>`
  border: none;
  border-radius: 8px;
  padding: 0.45rem 0.75rem;
  background: ${({ $active }) => ($active ? '#16a34a' : 'transparent')};
  color: ${({ $active }) => ($active ? '#ffffff' : '#475569')};
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
`;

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

  &:disabled {
    background: #cbd5e1;
    cursor: not-allowed;
  }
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
  max-height: 220px;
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
