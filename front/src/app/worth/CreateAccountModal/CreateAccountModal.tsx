'use client';

import React, { useState } from 'react';
import * as S from './CreateAccountModal.style';
import { X, Search, Check, ChevronDown, ChevronUp } from 'lucide-react';

interface CreateAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type AccountType = 'AMOUNT' | 'DATE' | 'FREE';

const GROUP_OPTIONS = ['가족', '직장', '친구', '운동', '테니스', '등산', '스터디', '여행'];
const MEMBERS = [
  { id: 1, name: '서주미' },
  { id: 2, name: '김철수' },
  { id: 3, name: '이영희' },
];

const CreateAccountModal = ({ isOpen, onClose }: CreateAccountModalProps) => {
  const [isGroupExpanded, setIsGroupExpanded] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState('가족');
  const [selectedType, setSelectedType] = useState<AccountType>('AMOUNT');
  const [selectedMembers, setSelectedMembers] = useState<number[]>([1]);

  if (!isOpen) return null;

  const handleMemberToggle = (id: number) => {
    setSelectedMembers((prev) =>
      prev.includes(id) ? prev.filter((mId) => mId !== id) : [...prev, id],
    );
  };

  const getInfoText = () => {
    switch (selectedType) {
      case 'AMOUNT':
        return '정해둔 목표 금액이 모일 때까지 기한 없이 모으는 계좌예요.';
      case 'DATE':
        return '기념일 등 특정 날짜(D-Day)까지 자유롭게 금액을 모으는 계좌예요.';
      case 'FREE':
        return '금액이나 기한 제한 없이 자유롭게 모으고 언제든 사용하는 계좌예요.';
    }
  };

  return (
    <S.Overlay onClick={onClose}>
      <S.ModalContainer onClick={(e) => e.stopPropagation()}>
        <S.Header>
          <S.Title>공동 계좌 생성</S.Title>
          <S.CloseButton onClick={onClose}>
            <X size={24} />
          </S.CloseButton>
        </S.Header>

        <S.ScrollContent>
          <S.Section>
            <S.SectionHeader>
              <S.Label>1. 대상 그룹 선택</S.Label>
              <S.ExpandButton onClick={() => setIsGroupExpanded(!isGroupExpanded)}>
                {isGroupExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </S.ExpandButton>
            </S.SectionHeader>
            <S.GroupGrid $isExpanded={isGroupExpanded}>
              {GROUP_OPTIONS.map((group) => (
                <S.FilterTag
                  key={group}
                  $isSelected={selectedGroup === group}
                  onClick={() => setSelectedGroup(group)}
                >
                  {group}
                </S.FilterTag>
              ))}
            </S.GroupGrid>
          </S.Section>

          <S.Section>
            <S.Label>2. 계좌 유형 선택</S.Label>
            <S.TypeTabList>
              <S.TypeItem
                $active={selectedType === 'AMOUNT'}
                onClick={() => setSelectedType('AMOUNT')}
              >
                금액형
              </S.TypeItem>
              <S.TypeItem $active={selectedType === 'DATE'} onClick={() => setSelectedType('DATE')}>
                날짜형
              </S.TypeItem>
              <S.TypeItem $active={selectedType === 'FREE'} onClick={() => setSelectedType('FREE')}>
                자유형
              </S.TypeItem>
            </S.TypeTabList>

            <S.InfoBox>
              <S.InfoIcon>ⓘ</S.InfoIcon>
              {getInfoText()}
            </S.InfoBox>

            {selectedType !== 'FREE' && (
              <S.InputSection>
                <S.InputWrapper>
                  <label>계좌 이름</label>
                  <input placeholder="공동 계좌 이름을 입력하세요." />
                </S.InputWrapper>
                <S.InputWrapper>
                  <label>{selectedType === 'AMOUNT' ? '목표 금액' : '목표 날짜'}</label>
                  {selectedType === 'AMOUNT' ? (
                    <div className="with-unit">
                      <input type="number" placeholder="목표 금액을 입력하세요." />
                      <span>원</span>
                    </div>
                  ) : (
                    <input type="date" />
                  )}
                </S.InputWrapper>
              </S.InputSection>
            )}
          </S.Section>

          <S.Section>
            <S.Label>3. 참여 멤버 초대</S.Label>
            <S.SearchBox>
              <Search size={18} />
              <S.SelectedMemberChip>
                서주미 <X size={14} />
              </S.SelectedMemberChip>
            </S.SearchBox>

            <S.MemberList>
              {MEMBERS.map((member) => (
                <S.MemberItem
                  key={member.id}
                  $selected={selectedMembers.includes(member.id)}
                  onClick={() => handleMemberToggle(member.id)}
                >
                  <S.Checkbox $selected={selectedMembers.includes(member.id)}>
                    {selectedMembers.includes(member.id) && <Check size={14} />}
                  </S.Checkbox>
                  <S.Avatar />
                  <span>{member.name}</span>
                </S.MemberItem>
              ))}
            </S.MemberList>
          </S.Section>
        </S.ScrollContent>

        <S.Footer>
          <S.CancelButton onClick={onClose}>취소</S.CancelButton>
          <S.SubmitButton>계좌 생성하기</S.SubmitButton>
        </S.Footer>
      </S.ModalContainer>
    </S.Overlay>
  );
};

export default CreateAccountModal;
