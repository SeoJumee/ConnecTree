'use client';

import type { ChangeEvent } from 'react';
import React, { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';

import { CenteredPageWrapper } from '@/components/common/common.style';
import { useMyProfileQuery } from '@/hooks/queries/profile';
import { useConnectionMembersQuery, useConnectionsQuery } from '@/hooks/queries/story';
import {
  useAddVaultMemberMutation,
  useVaultDetailQuery,
  useRemoveVaultMemberMutation,
  useUpdateVaultNameMutation,
  useUpdateVaultStatusMutation,
  useUpdateVaultThresholdMutation,
  useVaultTransactionsQuery,
} from '@/hooks/queries/vault';
import {
  mapTransactionToWorthItem,
  mapVaultToWorthAccount,
  type VaultListMemberResponse,
} from '@/types/vault';
import { canIssueNft } from '@/utils/wallet';

import { fallbackMembers, INITIAL_NFT_DESCRIPTION } from './constants';
import {
  DelegateAdminModal,
  LeaveVaultModal,
  MemberInviteModal,
  NftIssueModal,
  TerminateConfirmModal,
  TerminateVaultModal,
  WalletSettingsModal,
} from './components/WorthDetailModals';
import WorthDetailHeader from './components/WorthDetailHeader';
import WorthHistoryCard from './components/WorthHistoryCard';
import WorthMembersSection from './components/WorthMembersSection';
import WorthOverviewCard from './components/WorthOverviewCard';
import * as S from './page.style';
import type { NftModalStep, WalletMember } from './types';

const mapVaultMembersToWalletMembers = (
  vaultMembers: VaultListMemberResponse[],
  currentUserId: string | null,
): WalletMember[] =>
  vaultMembers.map((member) => ({
    id: member.user,
    name: member.nickname,
    tag: member.role,
    isMe: member.user === currentUserId,
  }));

const AccountDetailPage = () => {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const vaultId = typeof params?.id === 'string' ? params.id : null;

  const { data: myProfile } = useMyProfileQuery();
  const { data: connections = [] } = useConnectionsQuery();
  const { data: vaultResponse, isLoading: isVaultLoading } = useVaultDetailQuery(vaultId);
  const { data: transactions = [] } = useVaultTransactionsQuery(vaultId);
  const updateVaultNameMutation = useUpdateVaultNameMutation(vaultId);
  const updateVaultThresholdMutation = useUpdateVaultThresholdMutation(vaultId);
  const addVaultMemberMutation = useAddVaultMemberMutation(vaultId);
  const removeVaultMemberMutation = useRemoveVaultMemberMutation(vaultId);
  const updateVaultStatusMutation = useUpdateVaultStatusMutation(vaultId);

  const worthAccount = useMemo(
    () => (vaultResponse ? mapVaultToWorthAccount(vaultResponse) : null),
    [vaultResponse],
  );

  const matchedConnection = useMemo(
    () => connections.find((connection) => connection.name === vaultResponse?.groupName) ?? null,
    [connections, vaultResponse?.groupName],
  );
  const { data: connectionMembers } = useConnectionMembersQuery(matchedConnection?.id ?? null);

  const [memberOverrides, setMemberOverrides] = useState<WalletMember[] | null>(null);
  const [isWalletSettingsOpen, setIsWalletSettingsOpen] = useState(false);
  const [isMemberInviteOpen, setIsMemberInviteOpen] = useState(false);
  const [walletNameDraft, setWalletNameDraft] = useState<string | null>(null);
  const [walletThresholdDraft, setWalletThresholdDraft] = useState<string | null>(null);
  const [memberQuery, setMemberQuery] = useState('');
  const [pendingMemberIds, setPendingMemberIds] = useState<string[]>([]);
  const [nftModalStep, setNftModalStep] = useState<NftModalStep>(null);
  const [isTerminateModalOpen, setIsTerminateModalOpen] = useState(false);
  const [isTerminateConfirmOpen, setIsTerminateConfirmOpen] = useState(false);
  const [isDelegateAdminModalOpen, setIsDelegateAdminModalOpen] = useState(false);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [hasTerminateVoted, setHasTerminateVoted] = useState(false);
  const [delegateMemberQuery, setDelegateMemberQuery] = useState('');
  const [selectedDelegateMemberId, setSelectedDelegateMemberId] = useState<string | null>(null);
  const [nftDescription, setNftDescription] = useState(INITIAL_NFT_DESCRIPTION);
  const [nftImageName, setNftImageName] = useState('');
  const [nftImagePreview, setNftImagePreview] = useState('');

  const currentUserId = myProfile?.id ?? null;
  const vaultMembers = vaultResponse?.members ?? [];
  const connectionName = worthAccount?.groupName ?? '모임';
  const groupMembers = useMemo(
    () => (connectionMembers?.items ?? []).filter((member) => member.user_id !== currentUserId),
    [connectionMembers?.items, currentUserId],
  );

  const baseMembers = (() => {
    if (!vaultMembers.length) {
      return fallbackMembers;
    }

    return mapVaultMembersToWalletMembers(vaultMembers, currentUserId);
  })();

  const members = memberOverrides ?? baseMembers;
  const displayedWalletName = worthAccount?.title ?? '공동 금고';
  const displayedWalletThreshold = String(worthAccount?.threshold || 1);
  const walletName = walletNameDraft ?? displayedWalletName;
  const walletThreshold = walletThresholdDraft ?? displayedWalletThreshold;

  const filteredGroupMembers = useMemo(() => {
    const normalizedQuery = memberQuery.trim().toLowerCase();

    if (!normalizedQuery) {
      return groupMembers;
    }

    return groupMembers.filter((member) => member.nickname.toLowerCase().includes(normalizedQuery));
  }, [groupMembers, memberQuery]);

  const delegateCandidates = useMemo(() => {
    const normalizedQuery = delegateMemberQuery.trim().toLowerCase();
    const candidates = members.filter((member) => !member.isMe);

    if (!normalizedQuery) {
      return candidates;
    }

    return candidates.filter((member) => member.name.toLowerCase().includes(normalizedQuery));
  }, [delegateMemberQuery, members]);

  const approvalThreshold = Number(walletThreshold || worthAccount?.threshold || 1);

  const historyItems = useMemo(
    () =>
      transactions.map((transaction) => mapTransactionToWorthItem(transaction, approvalThreshold)),
    [approvalThreshold, transactions],
  );

  const openInviteModal = () => {
    setPendingMemberIds(members.filter((member) => !member.isMe).map((member) => member.id));
    setMemberQuery('');
    setIsMemberInviteOpen(true);
  };

  const openWalletSettingsModal = () => {
    setWalletNameDraft(displayedWalletName);
    setWalletThresholdDraft(displayedWalletThreshold);
    setIsWalletSettingsOpen(true);
  };

  const closeWalletSettingsModal = () => {
    setIsWalletSettingsOpen(false);
    setWalletNameDraft(null);
    setWalletThresholdDraft(null);
  };

  const handleDeleteMember = async (memberId: string) => {
    try {
      const updatedVault = await removeVaultMemberMutation.mutateAsync(memberId);
      setMemberOverrides(
        updatedVault.members?.length
          ? mapVaultMembersToWalletMembers(updatedVault.members, currentUserId)
          : null,
      );
      toast.success('멤버를 삭제했습니다.');
    } catch {
      // Error toast is handled in the mutation.
    }
  };

  const handleWalletThresholdChange = (value: string) => {
    if (value === '' || /^\d+$/.test(value)) {
      setWalletThresholdDraft(value);
    }
  };

  const handleSaveWalletSettings = async () => {
    const originalWalletName = worthAccount?.title?.trim() ?? '';
    const trimmedWalletName = walletName.trim();
    const originalThreshold = Number(worthAccount?.threshold ?? 1);

    if (!trimmedWalletName) {
      toast.error('금고 이름을 입력해주세요.');
      return;
    }

    if (!walletThreshold.trim()) {
      toast.error('최소 승인 수를 입력해주세요.');
      return;
    }

    const parsedThreshold = Number(walletThreshold);
    if (!Number.isInteger(parsedThreshold) || parsedThreshold < 1) {
      toast.error('최소 승인 수는 1 이상의 숫자여야 합니다.');
      return;
    }

    if (parsedThreshold > members.length) {
      toast.error('최소 승인 수는 현재 멤버 수를 넘을 수 없습니다.');
      return;
    }

    const requests = [];

    if (trimmedWalletName !== originalWalletName) {
      requests.push(updateVaultNameMutation.mutateAsync(trimmedWalletName));
    }

    if (parsedThreshold !== originalThreshold) {
      requests.push(updateVaultThresholdMutation.mutateAsync(parsedThreshold));
    }

    if (!requests.length) {
      closeWalletSettingsModal();
      return;
    }

    try {
      await Promise.all(requests);
      closeWalletSettingsModal();
    } catch {
      // Error toast is handled in the mutation.
    }
  };

  const handleTogglePendingMember = (memberId: string) => {
    setPendingMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId],
    );
  };

  const handleApplyMemberSelection = async () => {
    if (!groupMembers.length) {
      toast.error('추가 가능한 모임 멤버가 없습니다.');
      return;
    }

    const currentMemberIds = new Set(
      members.filter((member) => !member.isMe).map((member) => member.id),
    );
    const nextMemberIds = new Set(pendingMemberIds);

    const memberIdsToAdd = Array.from(nextMemberIds).filter(
      (memberId) => !currentMemberIds.has(memberId),
    );
    const memberIdsToRemove = Array.from(currentMemberIds).filter(
      (memberId) => !nextMemberIds.has(memberId),
    );

    try {
      const results = await Promise.all([
        ...(memberIdsToAdd.length ? [addVaultMemberMutation.mutateAsync(memberIdsToAdd)] : []),
        ...memberIdsToRemove.map((memberId) => removeVaultMemberMutation.mutateAsync(memberId)),
      ]);

      const latestVault = results.at(-1);
      setMemberOverrides(
        latestVault?.members?.length
          ? mapVaultMembersToWalletMembers(latestVault.members, currentUserId)
          : null,
      );
      toast.success('멤버 구성을 변경했습니다.');
      setIsMemberInviteOpen(false);
    } catch {
      // Error toast is handled in the mutation.
    }
  };

  const handleNftImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setNftImageName(file.name);

    if (typeof window !== 'undefined') {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setNftImagePreview(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateNft = async () => {
    if (!nftDescription.trim()) {
      toast.error('설명을 입력해주세요.');
      return;
    }

    setNftModalStep('generating');

    await new Promise((resolve) => {
      window.setTimeout(resolve, 1800);
    });

    setNftModalStep('success');
  };

  const completedMemberCount = Math.max(members.length - 1, 1);
  const showNftBanner = worthAccount
    ? canIssueNft(worthAccount.type, worthAccount.status, worthAccount.progressRate)
    : false;
  const currentUserRole =
    vaultMembers.find((member) => member.user === currentUserId)?.role ??
    members.find((member) => member.isMe)?.tag ??
    '-';
  const isAdmin = currentUserRole === 'ADMIN';
  const pendingApprovalCount = transactions.filter((transaction) => transaction.status === 'PENDING').length;
  const terminateVoteCount = Math.min(1 + (hasTerminateVoted ? 1 : 0), members.length);

  if (isVaultLoading || !worthAccount) {
    return (
      <CenteredPageWrapper>
        <S.Container>금고 정보를 불러오는 중입니다.</S.Container>
      </CenteredPageWrapper>
    );
  }

  return (
    <CenteredPageWrapper>
      <S.Container>
        <WorthDetailHeader
          onBack={() => router.back()}
          onOpenNftModal={() => setNftModalStep('form')}
          showNftBanner={showNftBanner}
        />

        <WorthOverviewCard
          connectionName={connectionName}
          walletName={displayedWalletName}
          balance={worthAccount.balance}
          goalAmount={worthAccount.goalAmount}
          progressRate={worthAccount.progressRate}
          startDate={worthAccount.startDate}
          targetDate={worthAccount.targetDate}
          type={worthAccount.type}
          status={worthAccount.status}
          isAdmin={isAdmin}
          onOpenSettings={openWalletSettingsModal}
        />

        <S.ContentGrid>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <WorthMembersSection
              members={members}
              walletThreshold={walletThreshold}
              currentUserRole={currentUserRole}
              pendingApprovalCount={pendingApprovalCount}
              isAdmin={isAdmin}
              status={worthAccount.status}
              onDeleteMember={handleDeleteMember}
              onOpenInviteModal={openInviteModal}
              onOpenSettings={openWalletSettingsModal}
              onOpenTerminateModal={() => setIsTerminateModalOpen(true)}
              onOpenLeaveModal={() => {
                if (isAdmin) {
                  setDelegateMemberQuery('');
                  setSelectedDelegateMemberId(members.find((member) => !member.isMe)?.id ?? null);
                  setIsDelegateAdminModalOpen(true);
                  return;
                }

                setIsLeaveModalOpen(true);
              }}
            />
          </div>

          <WorthHistoryCard
            historyData={historyItems.slice(0, 4)}
            status={worthAccount.status}
            onOpenHistory={() => router.push(`/worth/${worthAccount.id}/history`)}
          />
        </S.ContentGrid>

        <WalletSettingsModal
          isOpen={isWalletSettingsOpen}
          walletName={walletName}
          walletThreshold={walletThreshold}
          onClose={closeWalletSettingsModal}
          onSave={() => void handleSaveWalletSettings()}
          onWalletNameChange={(value) => setWalletNameDraft(value)}
          onWalletThresholdChange={handleWalletThresholdChange}
        />

        <MemberInviteModal
          isOpen={isMemberInviteOpen}
          connectionName={connectionName}
          memberQuery={memberQuery}
          pendingMemberIds={pendingMemberIds}
          groupMembers={groupMembers}
          filteredGroupMembers={filteredGroupMembers}
          onClose={() => setIsMemberInviteOpen(false)}
          onApply={() => void handleApplyMemberSelection()}
          onMemberQueryChange={setMemberQuery}
          onToggleMember={handleTogglePendingMember}
        />

        <NftIssueModal
          step={nftModalStep}
          walletName={walletName}
          connectionName={connectionName}
          nftDescription={nftDescription}
          nftImageName={nftImageName}
          nftImagePreview={nftImagePreview}
          completedMemberCount={completedMemberCount}
          onClose={() => setNftModalStep(null)}
          onCreate={handleCreateNft}
          onDescriptionChange={setNftDescription}
          onImageChange={handleNftImageChange}
          onViewNft={() => {
            toast.info('NFT 보기 기능은 아직 연결되지 않았습니다.');
          }}
        />

        <TerminateVaultModal
          isOpen={isTerminateModalOpen}
          isAdmin={isAdmin}
          hasVoted={hasTerminateVoted}
          voteCount={terminateVoteCount}
          totalCount={members.length}
          onClose={() => setIsTerminateModalOpen(false)}
          onToggleVote={() => setHasTerminateVoted((prev) => !prev)}
          onProceed={() => {
            setIsTerminateModalOpen(false);
            setIsTerminateConfirmOpen(true);
          }}
        />

        <TerminateConfirmModal
          isOpen={isTerminateConfirmOpen}
          balanceText={worthAccount.balance.toLocaleString('ko-KR', {
            style: 'currency',
            currency: 'KRW',
          })}
          ownerName={members.find((member) => member.isMe)?.name ?? '관리자'}
          onClose={() => setIsTerminateConfirmOpen(false)}
          onConfirm={() => {
            void updateVaultStatusMutation
              .mutateAsync({ status: 'CLOSED' })
              .then(() => {
                setIsTerminateConfirmOpen(false);
                setIsTerminateModalOpen(false);
              })
              .catch(() => {
                // Error toast is handled in the mutation.
              });
          }}
        />

        <DelegateAdminModal
          isOpen={isDelegateAdminModalOpen}
          memberQuery={delegateMemberQuery}
          members={delegateCandidates.map((member) => ({ id: member.id, name: member.name }))}
          selectedMemberId={selectedDelegateMemberId}
          onClose={() => {
            setIsDelegateAdminModalOpen(false);
            setDelegateMemberQuery('');
          }}
          onQueryChange={setDelegateMemberQuery}
          onSelect={setSelectedDelegateMemberId}
          onNext={() => {
            setIsDelegateAdminModalOpen(false);
            setIsLeaveModalOpen(true);
          }}
        />

        <LeaveVaultModal
          isOpen={isLeaveModalOpen}
          isAdmin={isAdmin}
          onClose={() => setIsLeaveModalOpen(false)}
          onConfirm={() => {
            setIsLeaveModalOpen(false);
            toast.info('계좌 나가기 API는 아직 연결되지 않았습니다.');
          }}
        />
      </S.Container>
    </CenteredPageWrapper>
  );
};

export default AccountDetailPage;
