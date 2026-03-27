'use client';

import React, { useState } from 'react';
import * as S from './FilterModal.style';
import { X, ChevronDown, ChevronUp } from 'lucide-react';

interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: any) => void;
}

const SORT_OPTIONS = ['최신순', '오래된순'];
const GROUP_OPTIONS = [
  '가족',
  '직장',
  '친구',
  '운동',
  '테니스',
  '가치 증표 (NFT)',
  '타임캡슐',
  '등산',
  '스터디',
  '여행',
];

const FilterModal = ({ isOpen, onClose, onApply }: FilterModalProps) => {
  const [selectedSort, setSelectedSort] = useState('최신순');
  const [selectedGroups, setSelectedGroups] = useState<string[]>(['가족']);
  const [isExpanded, setIsExpanded] = useState(false);

  if (!isOpen) return null;

  const toggleGroup = (group: string) => {
    setSelectedGroups((prev) =>
      prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group],
    );
  };

  const handleApply = () => {
    onApply({ sort: selectedSort, groups: selectedGroups });
    onClose();
  };

  return (
    <S.Overlay onClick={onClose}>
      <S.ModalContainer onClick={(e) => e.stopPropagation()}>
        <S.ModalHeader>
          <S.CloseButton onClick={onClose}>
            <X size={24} />
          </S.CloseButton>
        </S.ModalHeader>

        <S.Section>
          <S.SectionTitle>정렬</S.SectionTitle>
          <S.ButtonGroup>
            {SORT_OPTIONS.map((option) => (
              <S.FilterTag
                key={option}
                $isSelected={selectedSort === option}
                onClick={() => setSelectedSort(option)}
              >
                {option}
              </S.FilterTag>
            ))}
          </S.ButtonGroup>
        </S.Section>

        <S.Section>
          <S.SectionHeader>
            <S.SectionTitle>조직명</S.SectionTitle>
            <S.ExpandButton onClick={() => setIsExpanded(!isExpanded)}>
              {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </S.ExpandButton>
          </S.SectionHeader>

          <S.GroupGrid $isExpanded={isExpanded}>
            {GROUP_OPTIONS.map((group) => (
              <S.FilterTag
                key={group}
                $isSelected={selectedGroups.includes(group)}
                onClick={() => toggleGroup(group)}
              >
                {group}
              </S.FilterTag>
            ))}
          </S.GroupGrid>
        </S.Section>

        <S.ApplyButton onClick={handleApply}>확인</S.ApplyButton>
      </S.ModalContainer>
    </S.Overlay>
  );
};

export default FilterModal;
