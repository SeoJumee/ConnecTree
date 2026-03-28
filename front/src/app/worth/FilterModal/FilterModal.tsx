'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';

import type { ConnectionListItem } from '@/types/connection';

import * as S from './FilterModal.style';

export interface WorthFilterValues {
  sort: 'newest' | 'oldest';
  connectionId: string | null;
}

interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: WorthFilterValues) => void;
  initialValues: WorthFilterValues;
  groups: ConnectionListItem[];
}

const SORT_OPTIONS: Array<{ label: string; value: WorthFilterValues['sort'] }> = [
  { label: '최신순', value: 'newest' },
  { label: '오래된순', value: 'oldest' },
];

const FilterModal = ({ isOpen, onClose, onApply, initialValues, groups }: FilterModalProps) => {
  const [selectedSort, setSelectedSort] = useState<WorthFilterValues['sort']>(initialValues.sort);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(
    initialValues.connectionId,
  );
  const [isExpanded, setIsExpanded] = useState(false);

  if (!isOpen) return null;

  const handleApply = () => {
    onApply({ sort: selectedSort, connectionId: selectedConnectionId });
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
                key={option.value}
                $isSelected={selectedSort === option.value}
                onClick={() => setSelectedSort(option.value)}
              >
                {option.label}
              </S.FilterTag>
            ))}
          </S.ButtonGroup>
        </S.Section>

        <S.Section>
          <S.SectionHeader>
            <S.SectionTitle>그룹</S.SectionTitle>
            <S.ExpandButton onClick={() => setIsExpanded(!isExpanded)}>
              {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </S.ExpandButton>
          </S.SectionHeader>

          <S.GroupGrid $isExpanded={isExpanded}>
            <S.FilterTag
              $isSelected={selectedConnectionId === null}
              onClick={() => setSelectedConnectionId(null)}
            >
              전체 그룹
            </S.FilterTag>
            {groups.map((group) => (
              <S.FilterTag
                key={group.id}
                $isSelected={selectedConnectionId === group.id}
                onClick={() => setSelectedConnectionId(group.id)}
              >
                {group.name}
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
