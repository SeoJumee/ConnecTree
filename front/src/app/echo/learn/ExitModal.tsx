import React from 'react';
import { Info } from 'lucide-react';
import * as S from './ExitModal.style';

interface ExitModalProps {
  isOpen: boolean;
  onCancel: () => void;
  onExit: () => void;
}

const ExitModal = ({ isOpen, onCancel, onExit }: ExitModalProps) => {
  if (!isOpen) return null;

  return (
    <S.Overlay onClick={onCancel}>
      <S.ModalBox onClick={(e) => e.stopPropagation()}>
        <S.IconWrapper>
          <Info size={32} />
        </S.IconWrapper>
        <S.Title>완료하지 않고 나가시겠습니까?</S.Title>
        <S.Description>
          지금 나가시면 지금까지 녹음된 내용이
          <br />
          저장되지 않고 모두 사라집니다.
        </S.Description>
        <S.ButtonGroup>
          <S.CancelButton onClick={onCancel}>취소</S.CancelButton>
          <S.ExitButton onClick={onExit}>나가기</S.ExitButton>
        </S.ButtonGroup>
      </S.ModalBox>
    </S.Overlay>
  );
};

export default ExitModal;
