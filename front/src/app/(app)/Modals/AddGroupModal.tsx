import React from 'react';
import { X, Search, User } from 'lucide-react';
import * as S from './Modal.style';
import styled from 'styled-components';

interface AddGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AddGroupModal({ isOpen, onClose }: AddGroupModalProps) {
  if (!isOpen) return null;

  return (
    <S.Overlay onClick={onClose}>
      <S.ModalContainer onClick={(e) => e.stopPropagation()}>
        <S.Header>
          그룹 추가
          <S.CloseButton onClick={onClose}>
            <X size={20} />
          </S.CloseButton>
        </S.Header>

        <S.FormGroup>
          <S.Input placeholder="그룹 이름을 작성해주세요." />
        </S.FormGroup>

        <S.FormGroup>
          <S.Label>구성원 추가</S.Label>
          <SearchInputWrapper>
            <Search size={16} color="#94a3b8" />
            <Tag>
              서주미 <X size={12} cursor="pointer" />
            </Tag>
          </SearchInputWrapper>
        </S.FormGroup>

        <UserList>
          {[1, 2, 3].map((item, idx) => (
            <UserItem key={item}>
              <Checkbox type="checkbox" defaultChecked={idx === 0} />
              <Avatar>
                <User size={14} color="#64748b" />
              </Avatar>
              <UserName>서주미</UserName>
            </UserItem>
          ))}
        </UserList>

        <S.ButtonGroup>
          <S.Button $variant="cancel" onClick={onClose}>
            취소
          </S.Button>
          <S.Button $variant="confirm">그룹 추가하기</S.Button>
        </S.ButtonGroup>
      </S.ModalContainer>
    </S.Overlay>
  );
}

// 모달 내부 전용 추가 스타일
const SearchInputWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.6rem 1rem;
  border: 1px solid #16a34a;
  border-radius: 8px;
`;

const Tag = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  background: #f0fdf4;
  color: #16a34a;
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 600;
`;

const UserList = styled.div`
  display: flex;
  flex-direction: column;
  max-height: 150px;
  overflow-y: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 0.5rem;
`;

const UserItem = styled.label`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem;
  cursor: pointer;
  border-radius: 6px;

  &:hover {
    background: #f8fafc;
  }
  &:has(input:checked) {
    background: #f0fdf4;
  }
`;

const Checkbox = styled.input`
  accent-color: #16a34a;
  width: 16px;
  height: 16px;
  cursor: pointer;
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

const UserName = styled.span`
  font-size: 0.9rem;
  color: #334155;
  font-weight: 500;
`;
