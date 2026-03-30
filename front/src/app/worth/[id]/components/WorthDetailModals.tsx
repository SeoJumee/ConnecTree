'use client';

import Image from 'next/image';
import type { ChangeEvent } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCheck,
  ImageIcon,
  LogOut,
  Search,
  Sparkles,
  UploadCloud,
  User,
  X,
} from 'lucide-react';

import * as S from '../page.style';
import type { GroupMember, NftModalStep } from '../types';

interface WalletSettingsModalProps {
  isOpen: boolean;
  walletName: string;
  walletThreshold: string;
  onClose: () => void;
  onSave: () => void;
  onWalletNameChange: (value: string) => void;
  onWalletThresholdChange: (value: string) => void;
}

export const WalletSettingsModal = ({
  isOpen,
  walletName,
  walletThreshold,
  onClose,
  onSave,
  onWalletNameChange,
  onWalletThresholdChange,
}: WalletSettingsModalProps) => {
  if (!isOpen) {
    return null;
  }

  return (
    <S.ModalOverlay onClick={onClose}>
      <S.ModalCard onClick={(event) => event.stopPropagation()}>
        <S.ModalHeader>
          <S.ModalTitle>금고 설정</S.ModalTitle>
          <S.ModalCloseButton type="button" onClick={onClose}>
            <X size={18} />
          </S.ModalCloseButton>
        </S.ModalHeader>

        <S.ModalDescription>금고 이름과 최소 승인 인원을 변경할 수 있습니다.</S.ModalDescription>

        <S.FormField>
          <S.FieldLabel>이름</S.FieldLabel>
          <S.FieldInput
            value={walletName}
            onChange={(event) => onWalletNameChange(event.target.value)}
            placeholder="금고 이름을 입력해 주세요"
          />
        </S.FormField>

        <S.FormField>
          <S.FieldLabel>최소 승인 인원</S.FieldLabel>
          <S.FieldInput
            value={walletThreshold}
            onChange={(event) => onWalletThresholdChange(event.target.value)}
            inputMode="numeric"
            placeholder="최소 승인 인원을 입력해 주세요"
          />
        </S.FormField>

        <S.ModalActions>
          <S.SecondaryButton type="button" onClick={onClose}>
            취소
          </S.SecondaryButton>
          <S.PrimaryButton type="button" onClick={onSave}>
            저장
          </S.PrimaryButton>
        </S.ModalActions>
      </S.ModalCard>
    </S.ModalOverlay>
  );
};

interface MemberInviteModalProps {
  isOpen: boolean;
  connectionName: string;
  memberQuery: string;
  pendingMemberIds: string[];
  groupMembers: GroupMember[];
  filteredGroupMembers: GroupMember[];
  onClose: () => void;
  onApply: () => void;
  onMemberQueryChange: (value: string) => void;
  onToggleMember: (memberId: string) => void;
}

interface TransferRequestModalProps {
  isOpen: boolean;
  title: string;
  descriptionText: string;
  submitLabel: string;
  toAddress: string;
  amount: string;
  description: string;
  isSubmitting: boolean;
  lockAddress?: boolean;
  onClose: () => void;
  onSubmit: () => void;
  onToAddressChange: (value: string) => void;
  onAmountChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
}

export const TransferRequestModal = ({
  isOpen,
  title,
  descriptionText,
  submitLabel,
  toAddress,
  amount,
  description,
  isSubmitting,
  lockAddress = false,
  onClose,
  onSubmit,
  onToAddressChange,
  onAmountChange,
  onDescriptionChange,
}: TransferRequestModalProps) => {
  if (!isOpen) {
    return null;
  }

  return (
    <S.ModalOverlay onClick={onClose}>
      <S.TransferModalCard onClick={(event) => event.stopPropagation()}>
        <S.ModalHeader>
          <S.ModalTitle>{title}</S.ModalTitle>
          <S.ModalCloseButton type="button" onClick={onClose}>
            <X size={18} />
          </S.ModalCloseButton>
        </S.ModalHeader>

        <S.ModalDescription>{descriptionText}</S.ModalDescription>

        {/* <S.TransferNoticeBox>
          백엔드가 내려준 UserOperation 해시에 로그인 비밀번호로 복호화한 로컬 키로 서명한 뒤
          요청을 전송합니다.
        </S.TransferNoticeBox> */}

        <S.FormField>
          <S.FieldLabel>받는 주소</S.FieldLabel>
          <S.FieldInput
            value={toAddress}
            onChange={(event) => onToAddressChange(event.target.value)}
            placeholder="0x..."
            readOnly={lockAddress}
          />
        </S.FormField>

        <S.FormField>
          <S.FieldLabel>금액</S.FieldLabel>
          <S.FieldInput
            value={amount}
            onChange={(event) => onAmountChange(event.target.value)}
            inputMode="numeric"
            placeholder="보낼 금액을 입력해 주세요"
          />
          <S.FormHelpText>백엔드가 정수 기준으로 처리하므로 소수점 없이 입력합니다.</S.FormHelpText>
        </S.FormField>

        <S.FormField>
          <S.FieldLabel>설명</S.FieldLabel>
          <S.FieldTextarea
            value={description}
            onChange={(event) => onDescriptionChange(event.target.value)}
            placeholder="거래 목적을 간단히 남겨 주세요"
          />
        </S.FormField>

        <S.ModalActions>
          <S.SecondaryButton type="button" onClick={onClose} disabled={isSubmitting}>
            취소
          </S.SecondaryButton>
          <S.PrimaryButton type="button" onClick={onSubmit} disabled={isSubmitting}>
            {isSubmitting ? '서명 요청 중...' : submitLabel}
          </S.PrimaryButton>
        </S.ModalActions>
      </S.TransferModalCard>
    </S.ModalOverlay>
  );
};

export const MemberInviteModal = ({
  isOpen,
  connectionName,
  memberQuery,
  pendingMemberIds,
  groupMembers,
  filteredGroupMembers,
  onClose,
  onApply,
  onMemberQueryChange,
  onToggleMember,
}: MemberInviteModalProps) => {
  if (!isOpen) {
    return null;
  }

  return (
    <S.ModalOverlay onClick={onClose}>
      <S.ModalCard onClick={(event) => event.stopPropagation()}>
        <S.ModalHeader>
          <S.ModalTitle>멤버 설정</S.ModalTitle>
          <S.ModalCloseButton type="button" onClick={onClose}>
            <X size={18} />
          </S.ModalCloseButton>
        </S.ModalHeader>

        <S.GroupHint>
          <S.GroupHintTag>{connectionName}</S.GroupHintTag>
          그룹 멤버를 추가하거나 제거할 수 있어요.
        </S.GroupHint>

        <S.InviteSearchBox>
          <Search size={18} />
          <input
            value={memberQuery}
            onChange={(event) => onMemberQueryChange(event.target.value)}
            placeholder="멤버를 검색해 보세요"
          />
        </S.InviteSearchBox>

        {pendingMemberIds.length ? (
          <S.SelectedChipList>
            {groupMembers
              .filter((member) => pendingMemberIds.includes(member.user_id))
              .map((member) => (
                <S.SelectedChip key={member.user_id}>
                  {member.nickname}
                  <button type="button" onClick={() => onToggleMember(member.user_id)}>
                    <X size={12} />
                  </button>
                </S.SelectedChip>
              ))}
          </S.SelectedChipList>
        ) : null}

        <S.ModalSectionTitle>멤버</S.ModalSectionTitle>

        <S.InviteMemberList>
          {filteredGroupMembers.length ? (
            filteredGroupMembers.map((member) => {
              const isSelected = pendingMemberIds.includes(member.user_id);

              return (
                <S.InviteMemberItem
                  key={member.user_id}
                  $selected={isSelected}
                  onClick={() => onToggleMember(member.user_id)}
                >
                  <S.CheckCircle $selected={isSelected}>
                    {isSelected ? <Check size={14} /> : null}
                  </S.CheckCircle>
                  <S.MemberAvatar>
                    <User size={18} />
                  </S.MemberAvatar>
                  <S.InviteMemberName>{member.nickname}</S.InviteMemberName>
                </S.InviteMemberItem>
              );
            })
          ) : (
            <S.EmptyInviteState>
              {groupMembers.length ? '검색 결과가 없습니다.' : '멤버를 불러오지 못했어요.'}
            </S.EmptyInviteState>
          )}
        </S.InviteMemberList>

        <S.ModalActions>
          <S.SecondaryButton type="button" onClick={onClose}>
            취소
          </S.SecondaryButton>
          <S.PrimaryButton type="button" onClick={onApply}>
            적용하기
          </S.PrimaryButton>
        </S.ModalActions>
      </S.ModalCard>
    </S.ModalOverlay>
  );
};

interface NftIssueModalProps {
  step: NftModalStep;
  walletName: string;
  connectionName: string;
  nftTitle: string;
  nftDescription: string;
  nftImageName: string;
  nftImagePreview: string;
  nftTokenId: string | null;
  nftIssuedAt: string | null;
  achievedAmountText: string;
  issueDateText: string;
  completedMemberCount: number;
  onClose: () => void;
  onCreate: () => void | Promise<void>;
  onDescriptionChange: (value: string) => void;
  onImageChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onViewNft: () => void;
}

export const NftIssueModal = ({
  step,
  walletName,
  connectionName,
  nftTitle,
  nftDescription,
  nftImageName,
  nftImagePreview,
  nftTokenId,
  nftIssuedAt,
  achievedAmountText,
  issueDateText,
  completedMemberCount,
  onClose,
  onCreate,
  onDescriptionChange,
  onImageChange,
  onViewNft,
}: NftIssueModalProps) => {
  if (step === null) {
    return null;
  }

  if (step === 'form') {
    return (
      <S.ModalOverlay onClick={onClose}>
        <S.NftModalCard onClick={(event) => event.stopPropagation()}>
          <S.ModalHeader>
            <S.ModalTitle>가치 증표 NFT 기록</S.ModalTitle>
            <S.ModalCloseButton type="button" onClick={onClose}>
              <X size={18} />
            </S.ModalCloseButton>
          </S.ModalHeader>

          <S.NftModalLead>
            목표를 성공적으로 달성한 순간을 NFT로 기록해 보세요.
            <br />
            업로드한 사진과 설명을 바탕으로 AI가 이미지, 제목, 설명을 생성하고 민팅합니다.
          </S.NftModalLead>

          <S.NftInfoPanel>
            <div>
              <S.NftInfoLabel>목표명</S.NftInfoLabel>
              <S.NftInfoValue>{walletName}</S.NftInfoValue>
            </div>
            <div>
              <S.NftInfoLabel>발급 그룹</S.NftInfoLabel>
              <S.NftInfoValue>{connectionName}</S.NftInfoValue>
            </div>
            <div>
              <S.NftInfoLabel>달성 금액</S.NftInfoLabel>
              <S.NftInfoValue>{achievedAmountText}</S.NftInfoValue>
            </div>
            <div>
              <S.NftInfoLabel>발급 일자</S.NftInfoLabel>
              <S.NftInfoValue>{issueDateText}</S.NftInfoValue>
            </div>
          </S.NftInfoPanel>

          <S.FormField>
            <S.FieldLabel>사진 등록 *</S.FieldLabel>
            <S.UploadField>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={onImageChange}
              />
              {nftImagePreview ? (
                <S.UploadPreview>
                  <Image
                    src={nftImagePreview}
                    alt="NFT preview"
                    width={640}
                    height={380}
                    unoptimized
                    style={{ width: '100%', height: '190px', objectFit: 'cover', display: 'block' }}
                  />
                  <S.UploadCaption>{nftImageName}</S.UploadCaption>
                </S.UploadPreview>
              ) : (
                <S.UploadPlaceholder>
                  <S.UploadIcon>
                    <UploadCloud size={22} />
                  </S.UploadIcon>
                  <strong>클릭해서 사진 업로드</strong>
                  <span>JPG, PNG, WEBP</span>
                </S.UploadPlaceholder>
              )}
            </S.UploadField>
          </S.FormField>

          <S.FormField>
            <S.FieldLabel>설명 *</S.FieldLabel>
            <S.FieldTextarea
              value={nftDescription}
              onChange={(event) => onDescriptionChange(event.target.value)}
              placeholder="이 순간을 떠올릴 수 있도록 설명을 적어 주세요."
            />
          </S.FormField>

          <S.ModalActions>
            <S.SecondaryButton type="button" onClick={onClose}>
              취소
            </S.SecondaryButton>
            <S.PrimaryButton type="button" onClick={() => void onCreate()}>
              가치 증표 NFT 생성
            </S.PrimaryButton>
          </S.ModalActions>
        </S.NftModalCard>
      </S.ModalOverlay>
    );
  }

  if (step === 'generating') {
    return (
      <S.ModalOverlay>
        <S.NftStatusCard>
          <S.ModalHeader>
            <S.ModalTitle>가치 증표 NFT 기록</S.ModalTitle>
          </S.ModalHeader>
          <S.NftStatusBody>
            <S.GeneratingOrb>
              <Sparkles size={42} />
            </S.GeneratingOrb>
            <S.NftStatusTitle>AI 생성과 민팅을 진행하고 있습니다.</S.NftStatusTitle>
          </S.NftStatusBody>
        </S.NftStatusCard>
      </S.ModalOverlay>
    );
  }

  return (
    <S.ModalOverlay onClick={onClose}>
      <S.NftStatusCard onClick={(event) => event.stopPropagation()}>
        <S.ModalHeader>
          <S.ModalTitle>가치 증표 NFT 기록</S.ModalTitle>
          <S.ModalCloseButton type="button" onClick={onClose}>
            <X size={18} />
          </S.ModalCloseButton>
        </S.ModalHeader>
        <S.NftStatusBody>
          <S.SuccessOrb>
            <CheckCheck size={42} />
          </S.SuccessOrb>
          <S.NftSuccessTitle>발급이 완료되었어요</S.NftSuccessTitle>
          <S.NftSuccessDescription>
            {completedMemberCount}명의 멤버가 함께 NFT를 확인할 수 있어요.
            <br />
            아래 카드에서 AI가 생성한 결과를 미리 볼 수 있습니다.
          </S.NftSuccessDescription>

          <S.NftPreviewCard>
            <S.NftPreviewImage>
              {nftImagePreview ? (
                <Image
                  src={nftImagePreview}
                  alt="NFT card preview"
                  width={230}
                  height={260}
                  unoptimized
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              ) : (
                <S.NftPreviewFallback>
                  <ImageIcon size={28} />
                </S.NftPreviewFallback>
              )}
              <S.NftTokenChip>{nftTokenId ? `#${nftTokenId}` : 'Minted'}</S.NftTokenChip>
            </S.NftPreviewImage>
            <S.NftPreviewBody>
              <S.NftPreviewTitle>{nftTitle || walletName}</S.NftPreviewTitle>
              <S.NftPreviewText>{nftDescription}</S.NftPreviewText>
              <S.NftPreviewMeta>
                <span>{achievedAmountText}</span>
                <span>{nftIssuedAt ?? issueDateText}</span>
              </S.NftPreviewMeta>
            </S.NftPreviewBody>
          </S.NftPreviewCard>
        </S.NftStatusBody>

        <S.ModalActions>
          <S.SecondaryButton type="button" onClick={onClose}>
            닫기
          </S.SecondaryButton>
          <S.PrimaryButton type="button" onClick={onViewNft}>
            가치 증표 NFT 보러 가기
          </S.PrimaryButton>
        </S.ModalActions>
      </S.NftStatusCard>
    </S.ModalOverlay>
  );
};

interface TerminateVaultModalProps {
  isOpen: boolean;
  isAdmin: boolean;
  hasVoted: boolean;
  voteCount: number;
  totalCount: number;
  onClose: () => void;
  onToggleVote: () => void;
  onProceed: () => void;
}

export const TerminateVaultModal = ({
  isOpen,
  isAdmin,
  hasVoted,
  voteCount,
  totalCount,
  onClose,
  onToggleVote,
  onProceed,
}: TerminateVaultModalProps) => {
  if (!isOpen) {
    return null;
  }

  const progress = totalCount > 0 ? Math.min((voteCount / totalCount) * 100, 100) : 0;
  const canProceed = isAdmin && voteCount > totalCount / 2;

  return (
    <S.ModalOverlay onClick={onClose}>
      <S.TerminateModalCard onClick={(event) => event.stopPropagation()}>
        <S.ModalHeader>
          <S.TerminateModalTitle>중도 해지</S.TerminateModalTitle>
          <S.ModalCloseButton type="button" onClick={onClose}>
            <X size={20} />
          </S.ModalCloseButton>
        </S.ModalHeader>

        <S.TerminateDescription>
          중도 해지를 위해서는 구성원 과반수의 동의가 필요합니다.
        </S.TerminateDescription>

        <S.TerminateVotePanel>
          <S.TerminateVoteHeader>
            <span>현재 찬성 투표</span>
            <strong>
              {voteCount} / {totalCount}명
            </strong>
          </S.TerminateVoteHeader>
          <S.TerminateVoteTrack>
            <S.TerminateVoteFill $rate={progress} />
          </S.TerminateVoteTrack>
        </S.TerminateVotePanel>

        <S.TerminateActionRow>
          <S.TerminateGhostButton
            type="button"
            onClick={onToggleVote}
            $active={hasVoted}
            style={isAdmin ? undefined : { gridColumn: '1 / -1' }}
          >
            {hasVoted ? '찬성 취소하기' : '해지에 찬성하기'}
          </S.TerminateGhostButton>
          {isAdmin ? (
            <S.TerminatePrimaryButton type="button" onClick={onProceed} disabled={!canProceed}>
              해지하기
            </S.TerminatePrimaryButton>
          ) : null}
        </S.TerminateActionRow>
      </S.TerminateModalCard>
    </S.ModalOverlay>
  );
};

interface TerminateConfirmModalProps {
  isOpen: boolean;
  balanceText: string;
  ownerName?: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const TerminateConfirmModal = ({
  isOpen,
  balanceText,
  ownerName = '',
  onClose,
  onConfirm,
}: TerminateConfirmModalProps) => {
  if (!isOpen) {
    return null;
  }

  return (
    <S.ModalOverlay onClick={onClose}>
      <S.TerminateConfirmCard onClick={(event) => event.stopPropagation()}>
        <S.ModalHeader>
          <S.TerminateModalTitle>중도 해지</S.TerminateModalTitle>
          <S.ModalCloseButton type="button" onClick={onClose}>
            <X size={20} />
          </S.ModalCloseButton>
        </S.ModalHeader>

        <S.TerminateConfirmIcon>
          <AlertTriangle size={34} />
        </S.TerminateConfirmIcon>

        <S.TerminateConfirmHeading>정말 해지를 진행하시겠습니까?</S.TerminateConfirmHeading>
        <S.TerminateConfirmText>
          현재 금고 자산 <strong>{balanceText}</strong>은
          <br />
          {ownerName}님의 지갑으로 출금되며 금고 복구가 불가능합니다.
        </S.TerminateConfirmText>

        <S.TerminateActionRow>
          <S.TerminateGhostButton type="button" onClick={onClose}>
            뒤로 가기
          </S.TerminateGhostButton>
          <S.TerminatePrimaryButton type="button" onClick={onConfirm}>
            최종 확정
          </S.TerminatePrimaryButton>
        </S.TerminateActionRow>
      </S.TerminateConfirmCard>
    </S.ModalOverlay>
  );
};

interface DelegateAdminModalProps {
  isOpen: boolean;
  memberQuery: string;
  members: Array<{ id: string; name: string }>;
  selectedMemberId: string | null;
  onClose: () => void;
  onQueryChange: (value: string) => void;
  onSelect: (memberId: string) => void;
  onNext: () => void;
}

export const DelegateAdminModal = ({
  isOpen,
  memberQuery,
  members,
  selectedMemberId,
  onClose,
  onQueryChange,
  onSelect,
  onNext,
}: DelegateAdminModalProps) => {
  if (!isOpen) {
    return null;
  }

  return (
    <S.ModalOverlay onClick={onClose}>
      <S.DelegateModalCard onClick={(event) => event.stopPropagation()}>
        <S.ModalHeader>
          <S.TerminateModalTitle>관리자 권한 위임</S.TerminateModalTitle>
          <S.ModalCloseButton type="button" onClick={onClose}>
            <X size={20} />
          </S.ModalCloseButton>
        </S.ModalHeader>

        <S.TerminateDescription>
          금고를 나가기 전에{' '}
          <strong style={{ color: '#d14530' }}>1명에게 관리자 권한을 위임</strong>
          해야 합니다.
        </S.TerminateDescription>

        <S.DelegateSearchBox>
          <Search size={18} />
          <input
            value={memberQuery}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="멤버 검색..."
          />
        </S.DelegateSearchBox>

        <S.ModalSectionTitle style={{ marginTop: '1rem' }}>공동 계좌 멤버</S.ModalSectionTitle>
        <S.DelegateList>
          {members.map((member) => {
            const isSelected = selectedMemberId === member.id;

            return (
              <S.DelegateItem
                key={member.id}
                type="button"
                $selected={isSelected}
                onClick={() => onSelect(member.id)}
              >
                <S.DelegateCheck $selected={isSelected}>
                  {isSelected ? <Check size={14} /> : null}
                </S.DelegateCheck>
                <S.DelegateAvatar>
                  <User size={20} />
                </S.DelegateAvatar>
                <S.DelegateName>{member.name}</S.DelegateName>
              </S.DelegateItem>
            );
          })}
        </S.DelegateList>

        <S.TerminateActionRow>
          <S.TerminateGhostButton type="button" onClick={onClose}>
            취소
          </S.TerminateGhostButton>
          <S.TerminatePrimaryButton type="button" onClick={onNext} disabled={!selectedMemberId}>
            권한 위임 후 다음
          </S.TerminatePrimaryButton>
        </S.TerminateActionRow>
      </S.DelegateModalCard>
    </S.ModalOverlay>
  );
};

interface LeaveVaultModalProps {
  isOpen: boolean;
  isAdmin: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const LeaveVaultModal = ({ isOpen, isAdmin, onClose, onConfirm }: LeaveVaultModalProps) => {
  if (!isOpen) {
    return null;
  }

  return (
    <S.ModalOverlay onClick={onClose}>
      <S.LeaveModalCard onClick={(event) => event.stopPropagation()}>
        <S.ModalHeader>
          <S.TerminateModalTitle>나가기</S.TerminateModalTitle>
          <S.ModalCloseButton type="button" onClick={onClose}>
            <X size={20} />
          </S.ModalCloseButton>
        </S.ModalHeader>

        <S.LeaveModalIcon>
          <LogOut size={30} />
        </S.LeaveModalIcon>
        <S.TerminateConfirmHeading style={{ fontSize: '1.55rem', marginTop: '0.9rem' }}>
          금고에서 나가시겠습니까?
        </S.TerminateConfirmHeading>
        <S.TerminateConfirmText style={{ fontSize: '0.95rem' }}>
          한 번 나가면 금고에 다시 초대받기 전까지
          <br />
          수동 내역을 확인할 수 없습니다.
        </S.TerminateConfirmText>

        <S.LeaveWarningBox>
          <strong>입금 금액 반환 불가 안내</strong>
          <p>
            계좌를 나갈 경우, 지금까지 입금한 모든 금액은 반환되지 않으며 금고 자산으로 그대로
            남습니다. 이에 동의하셔야 합니다.
          </p>
        </S.LeaveWarningBox>

        <S.TerminateActionRow>
          <S.TerminateGhostButton type="button" onClick={onClose}>
            {isAdmin ? '취소하고 유지하기' : '취소하고 유지하기'}
          </S.TerminateGhostButton>
          <S.TerminatePrimaryButton type="button" onClick={onConfirm}>
            동의하고 나가기
          </S.TerminatePrimaryButton>
        </S.TerminateActionRow>
      </S.LeaveModalCard>
    </S.ModalOverlay>
  );
};
