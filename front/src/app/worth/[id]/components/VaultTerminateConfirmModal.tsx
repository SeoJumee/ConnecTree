'use client';

import { AlertTriangle, X } from 'lucide-react';

import * as S from '../page.style';

interface VaultTerminateConfirmModalProps {
  isOpen: boolean;
  balanceText: string;
  ownerName?: string;
  onClose: () => void;
  onConfirm: () => void;
}

const VaultTerminateConfirmModal = ({
  isOpen,
  balanceText,
  onClose,
  onConfirm,
}: VaultTerminateConfirmModalProps) => {
  if (!isOpen) {
    return null;
  }

  return (
    <S.ModalOverlay onClick={onClose}>
      <S.TerminateConfirmCard onClick={(event) => event.stopPropagation()}>
        <S.ModalHeader>
          <S.TerminateModalTitle>금고 해지</S.TerminateModalTitle>
          <S.ModalCloseButton type="button" onClick={onClose}>
            <X size={20} />
          </S.ModalCloseButton>
        </S.ModalHeader>

        <S.TerminateConfirmIcon>
          <AlertTriangle size={34} />
        </S.TerminateConfirmIcon>

        <S.TerminateConfirmHeading>금고를 해지하시겠습니까?</S.TerminateConfirmHeading>
        <S.TerminateConfirmText>
          현재 금고에 있는 <strong>{balanceText}</strong>은
          <br />
          해지와 동시에 사라지며 복구할 수 없습니다.
        </S.TerminateConfirmText>

        <S.TerminateActionRow>
          <S.TerminateGhostButton type="button" onClick={onClose}>
            돌아가기
          </S.TerminateGhostButton>
          <S.TerminatePrimaryButton type="button" onClick={onConfirm}>
            최종 확정
          </S.TerminatePrimaryButton>
        </S.TerminateActionRow>
      </S.TerminateConfirmCard>
    </S.ModalOverlay>
  );
};

export default VaultTerminateConfirmModal;
