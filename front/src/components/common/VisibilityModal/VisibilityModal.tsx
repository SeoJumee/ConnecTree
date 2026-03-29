'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { Check, Search, User, X } from 'lucide-react';
import * as S from './VisibilityModal.style';
import type { GroupInfo, VisibilityModalProps, VisibilityType } from './VisibilityModal.type';

const VisibilityModal = (props: VisibilityModalProps) => {
  if (!props.isOpen) return null;
  const modalKey = `${props.initialSettings?.type ?? 'public'}:${(props.initialSettings?.selectedPersonIds ?? []).join(',')}`;
  return <VisibilityModalContent key={modalKey} {...props} />;
};

const VisibilityModalContent = ({
  onClose,
  onSave,
  initialSettings,
  groups = [],
  people = [],
}: VisibilityModalProps) => {
  const [visibilityType, setVisibilityType] = useState<VisibilityType>(
    initialSettings?.type ?? 'public',
  );
  const [selectedPersonIds, setSelectedPersonIds] = useState<Set<string>>(
    new Set(initialSettings?.selectedPersonIds ?? []),
  );
  const [selectedGroupIds, setSelectedGroupIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(initialSettings?.type === 'partial');

  const selectedPeople = useMemo(
    () => people.filter((person) => selectedPersonIds.has(person.id)),
    [people, selectedPersonIds],
  );

  const filteredPeople = useMemo(() => {
    const keyword = searchQuery.trim();
    if (!keyword) return people;
    return people.filter((person) => person.name.includes(keyword));
  }, [people, searchQuery]);

  const handleTogglePerson = useCallback((personId: string) => {
    setSelectedPersonIds((prev) => {
      const next = new Set(prev);
      if (next.has(personId)) {
        next.delete(personId);
      } else {
        next.add(personId);
      }
      return next;
    });
  }, []);

  const handleRemovePerson = useCallback((personId: string) => {
    setSelectedPersonIds((prev) => {
      const next = new Set(prev);
      next.delete(personId);
      return next;
    });
  }, []);

  const handleToggleGroup = useCallback((group: GroupInfo) => {
    setSelectedGroupIds((prev) => {
      const next = new Set(prev);
      const memberIds = group.members.map((member) => member.id);

      if (next.has(group.id)) {
        next.delete(group.id);
        setSelectedPersonIds((prevPersons) => {
          const nextPersons = new Set(prevPersons);
          memberIds.forEach((id) => nextPersons.delete(id));
          return nextPersons;
        });
      } else {
        next.add(group.id);
        setSelectedPersonIds((prevPersons) => {
          const nextPersons = new Set(prevPersons);
          memberIds.forEach((id) => nextPersons.add(id));
          return nextPersons;
        });
      }
      return next;
    });
  }, []);

  const handleSave = () => {
    onSave({
      type: visibilityType,
      selectedPersonIds: Array.from(selectedPersonIds),
    });
  };

  const handleOverlayClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <S.Overlay onClick={handleOverlayClick}>
      <S.ModalContainer>
        <S.ModalHeader>
          <S.ModalTitle>공개 설정</S.ModalTitle>
          <S.CloseButton onClick={onClose}>
            <X size={20} />
          </S.CloseButton>
        </S.ModalHeader>

        <S.OptionRow>
          <S.OptionButton
            $isSelected={visibilityType === 'public'}
            onClick={() => setVisibilityType('public')}
          >
            전체공개
          </S.OptionButton>
          <S.OptionButton
            $isSelected={visibilityType === 'private'}
            onClick={() => setVisibilityType('private')}
          >
            비공개
          </S.OptionButton>
          <S.OptionButton
            $isSelected={visibilityType === 'partial'}
            onClick={() => {
              setVisibilityType('partial');
              setShowSearch(true);
            }}
          >
            일부공개
          </S.OptionButton>
        </S.OptionRow>

        <S.PartialContent>
          <S.SectionLabel>현재 선택된 대상</S.SectionLabel>
          {selectedPeople.length > 0 ? (
            <S.TagList>
              {selectedPeople.map((person) => (
                <S.Tag key={person.id}>
                  {person.name}
                  <S.TagRemoveButton onClick={() => handleRemovePerson(person.id)}>
                    <X size={12} />
                  </S.TagRemoveButton>
                </S.Tag>
              ))}
            </S.TagList>
          ) : (
            <S.EmptyMessage>아직 선택한 대상이 없습니다.</S.EmptyMessage>
          )}

          {!showSearch ? (
            <S.AddButton onClick={() => setShowSearch(true)}>+ 추가하기</S.AddButton>
          ) : (
            <>
              {groups.length > 0 && (
                <>
                  <S.SectionLabel>그룹으로 선택</S.SectionLabel>
                  <S.GroupRow>
                    {groups.map((group) => (
                      <S.GroupChip
                        key={group.id}
                        $isSelected={selectedGroupIds.has(group.id)}
                        onClick={() => handleToggleGroup(group)}
                      >
                        {group.name}
                      </S.GroupChip>
                    ))}
                  </S.GroupRow>
                </>
              )}

              <S.SectionLabel>이름으로 검색</S.SectionLabel>
              <S.SearchWrapper>
                <S.SearchIconWrapper>
                  <Search size={14} />
                </S.SearchIconWrapper>
                <S.SearchInput
                  type="text"
                  placeholder="이름 검색"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                />
              </S.SearchWrapper>

              <S.UserListContainer>
                {filteredPeople.length > 0 ? (
                  filteredPeople.map((person) => {
                    const isSelected = selectedPersonIds.has(person.id);
                    return (
                      <S.UserRow
                        key={person.id}
                        $isSelected={isSelected}
                        onClick={() => handleTogglePerson(person.id)}
                      >
                        <S.Checkbox $checked={isSelected}>
                          {isSelected ? <Check size={14} /> : null}
                        </S.Checkbox>
                        <S.UserAvatar>
                          <User size={16} />
                        </S.UserAvatar>
                        <S.UserName $isSelected={isSelected}>{person.name}</S.UserName>
                      </S.UserRow>
                    );
                  })
                ) : (
                  <S.EmptyMessage>검색 결과가 없습니다.</S.EmptyMessage>
                )}
              </S.UserListContainer>
            </>
          )}
        </S.PartialContent>

        <S.FooterButtons>
          <S.CancelButton onClick={onClose}>취소</S.CancelButton>
          <S.SaveButton onClick={handleSave}>변경 저장</S.SaveButton>
        </S.FooterButtons>
      </S.ModalContainer>
    </S.Overlay>
  );
};

export default VisibilityModal;
