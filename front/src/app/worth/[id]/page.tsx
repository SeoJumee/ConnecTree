'use client';

import type { ChangeEvent } from 'react';
import React, { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { isAddress } from 'viem';

import { CenteredPageWrapper } from '@/components/common/common.style';
import {
  useGenerateNftCandidateMutation,
  useGenerateNftSummaryMutation,
  useMintNftMutation,
} from '@/hooks/queries/ai';
import { useMyProfileQuery } from '@/hooks/queries/profile';
import { useConnectionMembersQuery, useConnectionsQuery } from '@/hooks/queries/story';
import {
  useAddVaultMemberMutation,
  useApproveVaultTransactionMutation,
  useProposeVaultTransferMutation,
  useRemoveVaultMemberMutation,
  useUpdateVaultNameMutation,
  useUpdateVaultStatusMutation,
  useUpdateVaultThresholdMutation,
  useVaultDetailQuery,
  useVaultTransactionsQuery,
} from '@/hooks/queries/vault';
import { useSendPersonalTransferMutation } from '@/hooks/queries/wallet-transfer';
import { signUserOpHashWithPassword } from '@/lib/local-wallet-signing';
import { vaultService } from '@/services/vault.service';
import { walletService } from '@/services/wallet.service';
import { walletTransferService } from '@/services/wallet-transfer.service';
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
  TransferRequestModal,
  WalletSettingsModal,
} from './components/WorthDetailModals';
import WorthDetailHeader from './components/WorthDetailHeader';
import WorthHistoryCard from './components/WorthHistoryCard';
import WorthMembersSection from './components/WorthMembersSection';
import WorthOverviewCard from './components/WorthOverviewCard';
import * as S from './page.style';
import type { NftModalStep, WalletMember } from './types';

type TransactionSigningSource = Array<{
  id: string;
  user_op_hash?: string | null;
  user_op_data?: {
    userOpHash?: string | null;
    hash?: string | null;
  } | null;
}>;

const extractUserOpHash = (transactionId: string, transactions: TransactionSigningSource) => {
  const targetTransaction = transactions.find((transaction) => transaction.id === transactionId);

  return (
    targetTransaction?.user_op_hash ??
    targetTransaction?.user_op_data?.userOpHash ??
    targetTransaction?.user_op_data?.hash ??
    null
  );
};

const requestSigningPassword = () => {
  if (typeof window === 'undefined') {
    throw new Error('브라우저 환경에서만 서명할 수 있습니다.');
  }

  const password = window.prompt('UserOperation 서명을 위해 로그인 비밀번호를 입력해 주세요.');

  if (password === null) {
    throw new Error('서명을 취소했습니다.');
  }

  if (!password) {
    throw new Error('비밀번호를 입력해 주세요.');
  }

  return password;
};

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

const buildWalletMemberOverrides = (
  currentMembers: WalletMember[],
  selectedMemberIds: string[],
  groupMembers: Array<{ user_id: string; nickname: string }>,
): WalletMember[] => {
  const currentUser = currentMembers.find((member) => member.isMe) ?? null;
  const nextMembers = selectedMemberIds
    .map((memberId) => {
      const existingMember = currentMembers.find(
        (member) => member.id === memberId && !member.isMe,
      );
      if (existingMember) {
        return existingMember;
      }

      const groupMember = groupMembers.find((member) => member.user_id === memberId);
      if (!groupMember) {
        return null;
      }

      return {
        id: groupMember.user_id,
        name: groupMember.nickname,
        tag: 'MEMBER',
        isMe: false,
      } satisfies WalletMember;
    })
    .filter((member): member is WalletMember => member !== null);

  return currentUser ? [currentUser, ...nextMembers] : nextMembers;
};

const formatNftIssuedDate = (value: Date) =>
  new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(value);

const formatAmountText = (amount: number) => `₩${amount.toLocaleString('ko-KR')}`;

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
  const proposeVaultTransferMutation = useProposeVaultTransferMutation(vaultId);
  const approveVaultTransactionMutation = useApproveVaultTransactionMutation(vaultId);
  const sendPersonalTransferMutation = useSendPersonalTransferMutation(vaultId);
  const generateNftCandidateMutation = useGenerateNftCandidateMutation();
  const mintNftMutation = useMintNftMutation();
  const generateNftSummaryMutation = useGenerateNftSummaryMutation();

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
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositDescription, setDepositDescription] = useState('');
  const [withdrawToAddress, setWithdrawToAddress] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawDescription, setWithdrawDescription] = useState('');
  const [nftTitle, setNftTitle] = useState('');
  const [nftDescription, setNftDescription] = useState(INITIAL_NFT_DESCRIPTION);
  const [nftImageName, setNftImageName] = useState('');
  const [nftImagePreview, setNftImagePreview] = useState('');
  const [nftImageFile, setNftImageFile] = useState<File | null>(null);
  const [mintedContentId, setMintedContentId] = useState<string | null>(null);
  const [mintedNftTokenId, setMintedNftTokenId] = useState<string | null>(null);
  const [nftIssuedAt, setNftIssuedAt] = useState<string | null>(null);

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
  const isNftIssued = Boolean(worthAccount?.nftIssued || mintedContentId);

  const historyItems = useMemo(
    () =>
      transactions.map((transaction) => mapTransactionToWorthItem(transaction, approvalThreshold)),
    [approvalThreshold, transactions],
  );

  const signUserOperationHash = async (userOpHash: `0x${string}`) => {
    const password = requestSigningPassword();
    const signingMaterial = await walletService.getSigningMaterial();

    return signUserOpHashWithPassword({
      signingMaterial,
      password,
      userOpHash,
    });
  };

  const handleApproveTransaction = async (transactionId: string) => {
    const userOpHash = extractUserOpHash(transactionId, transactions);

    if (!userOpHash) {
      toast.error('현재 거래 응답에 userOpHash가 없어 승인 서명을 진행할 수 없습니다.');
      return;
    }

    try {
      const signature = await signUserOperationHash(userOpHash as `0x${string}`);

      await approveVaultTransactionMutation.mutateAsync({
        txId: transactionId,
        payload: {
          signature,
        },
      });
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      }
    }
  };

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

  const openDepositModal = () => {
    setDepositAmount('');
    setDepositDescription('');
    setIsDepositModalOpen(true);
  };

  const openWithdrawModal = () => {
    setWithdrawToAddress('');
    setWithdrawAmount('');
    setWithdrawDescription('');
    setIsWithdrawModalOpen(true);
  };

  const openNftModal = () => {
    setMintedContentId(null);
    setMintedNftTokenId(null);
    setNftIssuedAt(null);
    setNftTitle('');
    setNftDescription(INITIAL_NFT_DESCRIPTION);
    setNftImageName('');
    setNftImagePreview('');
    setNftImageFile(null);
    setNftModalStep('form');
  };

  const closeWalletSettingsModal = () => {
    setIsWalletSettingsOpen(false);
    setWalletNameDraft(null);
    setWalletThresholdDraft(null);
  };

  const handleSubmitDeposit = async () => {
    const vaultAddress = worthAccount?.vaultAddress;

    if (!vaultAddress || !isAddress(vaultAddress)) {
      toast.error('입금 대상 금고 주소를 찾을 수 없습니다.');
      return;
    }

    const trimmedAmount = depositAmount.trim();
    const trimmedDescription = depositDescription.trim();

    if (!trimmedAmount || !/^\d+$/.test(trimmedAmount) || Number(trimmedAmount) <= 0) {
      toast.error('금액은 0보다 큰 정수로 입력해 주세요.');
      return;
    }

    try {
      const userOperation = await walletTransferService.getUserOperation({
        to_address: vaultAddress,
        amount: trimmedAmount,
      });

      const signature = await signUserOperationHash(userOperation.userOpHash);

      await sendPersonalTransferMutation.mutateAsync({
        to_address: vaultAddress,
        amount: trimmedAmount,
        user_op_data: {
          ...userOperation,
          signature,
        },
      });

      if (trimmedDescription) {
        toast.info(`메모: ${trimmedDescription}`);
      }

      setIsDepositModalOpen(false);
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      }
    }
  };

  const handleSubmitWithdraw = async () => {
    if (!vaultId) {
      toast.error('금고 정보를 찾을 수 없습니다.');
      return;
    }

    const trimmedAddress = withdrawToAddress.trim();
    const trimmedAmount = withdrawAmount.trim();
    const trimmedDescription = withdrawDescription.trim();

    if (!isAddress(trimmedAddress)) {
      toast.error('올바른 받는 주소를 입력해 주세요.');
      return;
    }

    if (!trimmedAmount || !/^\d+$/.test(trimmedAmount) || Number(trimmedAmount) <= 0) {
      toast.error('금액은 0보다 큰 정수로 입력해 주세요.');
      return;
    }

    try {
      const userOperation = await vaultService.getTransferUserOperation(vaultId, {
        to_address: trimmedAddress,
        amount: trimmedAmount,
      });

      const signature = await signUserOperationHash(userOperation.userOpHash);

      await proposeVaultTransferMutation.mutateAsync({
        to_address: trimmedAddress,
        amount: trimmedAmount,
        description: trimmedDescription,
        user_op_data: {
          ...userOperation,
          signature,
        },
      });

      setIsWithdrawModalOpen(false);
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      }
    }
  };

  const handleDeleteMember = async (memberId: string) => {
    try {
      await removeVaultMemberMutation.mutateAsync(memberId);
      setMemberOverrides((prev) => (prev ?? members).filter((member) => member.id !== memberId));
      toast.success('멤버를 제거했습니다.');
    } catch {
      // handled in mutation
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
      toast.error('금고 이름을 입력해 주세요.');
      return;
    }

    if (!walletThreshold.trim()) {
      toast.error('최소 승인 인원을 입력해 주세요.');
      return;
    }

    const parsedThreshold = Number(walletThreshold);
    if (!Number.isInteger(parsedThreshold) || parsedThreshold < 1) {
      toast.error('최소 승인 인원은 1 이상의 숫자여야 합니다.');
      return;
    }

    if (parsedThreshold > members.length) {
      toast.error('최소 승인 인원은 현재 멤버 수를 넘을 수 없습니다.');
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
      // handled in mutation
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
    const nextMembers = buildWalletMemberOverrides(members, pendingMemberIds, groupMembers);

    try {
      await Promise.all([
        ...(memberIdsToAdd.length ? [addVaultMemberMutation.mutateAsync(memberIdsToAdd)] : []),
        ...memberIdsToRemove.map((memberId) => removeVaultMemberMutation.mutateAsync(memberId)),
      ]);
      setMemberOverrides(nextMembers);
      toast.success('멤버 구성을 변경했습니다.');
      setIsMemberInviteOpen(false);
    } catch {
      // handled in mutation
    }
  };

  const handleNftImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setNftImageFile(file);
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
    if (!vaultId) {
      toast.error('금고 정보를 찾을 수 없습니다.');
      return;
    }

    if (!nftImageFile) {
      toast.error('NFT로 만들 사진을 업로드해 주세요.');
      return;
    }

    if (!nftDescription.trim()) {
      toast.error('설명을 입력해 주세요.');
      return;
    }

    setNftModalStep('generating');

    try {
      const generatedCandidate = await generateNftCandidateMutation.mutateAsync({
        vault_id: vaultId,
        photo: nftImageFile,
        description: nftDescription.trim(),
      });

      setNftTitle(generatedCandidate.ai_title);
      setNftDescription(generatedCandidate.ai_description);
      setNftImagePreview(generatedCandidate.ai_image_url);

      const mintedNft = await mintNftMutation.mutateAsync({
        vault_id: vaultId,
        title: generatedCandidate.ai_title,
        image_url: generatedCandidate.ai_image_url,
        description: generatedCandidate.ai_description,
      });

      setMintedContentId(mintedNft.content_id);
      setMintedNftTokenId(mintedNft.nft_token_id);
      setNftIssuedAt(formatNftIssuedDate(new Date()));

      try {
        const nftSummary = await generateNftSummaryMutation.mutateAsync(mintedNft.value_token_id);
        setNftDescription(nftSummary.summary);
      } catch {
        // ignore summary failures
      }

      setNftModalStep('success');
      toast.success('NFT 발급이 완료되었습니다.');
    } catch {
      setNftModalStep('form');
    }
  };

  const completedMemberCount = Math.max(members.length - 1, 1);
  const currentUserRole =
    vaultMembers.find((member) => member.user === currentUserId)?.role ??
    members.find((member) => member.isMe)?.tag ??
    '-';
  const isAdmin = currentUserRole === 'ADMIN';
  const showNftBanner =
    isAdmin && worthAccount
      ? canIssueNft(worthAccount.type, worthAccount.status, worthAccount.progressRate, isNftIssued)
      : false;
  const pendingApprovalCount = transactions.filter(
    (transaction) => transaction.status === 'PENDING',
  ).length;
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
          onOpenNftModal={openNftModal}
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
          onOpenDeposit={openDepositModal}
          onOpenWithdraw={openWithdrawModal}
          isDepositSubmitting={sendPersonalTransferMutation.isPending}
          isWithdrawSubmitting={proposeVaultTransferMutation.isPending}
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
            approvingTransactionId={approveVaultTransactionMutation.variables?.txId ?? null}
            onApprove={(transactionId) => void handleApproveTransaction(transactionId)}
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

        <TransferRequestModal
          isOpen={isDepositModalOpen}
          title="입금하기"
          descriptionText="개인 AA 지갑에서 현재 금고 주소로 송금합니다."
          submitLabel="비밀번호로 서명하고 입금하기"
          toAddress={worthAccount.vaultAddress ?? ''}
          amount={depositAmount}
          description={depositDescription}
          isSubmitting={sendPersonalTransferMutation.isPending}
          lockAddress
          onClose={() => setIsDepositModalOpen(false)}
          onSubmit={() => void handleSubmitDeposit()}
          onToAddressChange={() => undefined}
          onAmountChange={setDepositAmount}
          onDescriptionChange={setDepositDescription}
        />

        <TransferRequestModal
          isOpen={isWithdrawModalOpen}
          title="출금 요청"
          descriptionText="금고 UserOperation을 받아 로컬 keystore로 서명한 뒤 출금 제안을 등록합니다."
          submitLabel="비밀번호로 서명하고 출금 요청하기"
          toAddress={withdrawToAddress}
          amount={withdrawAmount}
          description={withdrawDescription}
          isSubmitting={proposeVaultTransferMutation.isPending}
          onClose={() => setIsWithdrawModalOpen(false)}
          onSubmit={() => void handleSubmitWithdraw()}
          onToAddressChange={setWithdrawToAddress}
          onAmountChange={setWithdrawAmount}
          onDescriptionChange={setWithdrawDescription}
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
          walletName={displayedWalletName}
          connectionName={connectionName}
          nftTitle={nftTitle}
          nftDescription={nftDescription}
          nftImageName={nftImageName}
          nftImagePreview={nftImagePreview}
          nftTokenId={mintedNftTokenId}
          nftIssuedAt={nftIssuedAt}
          achievedAmountText={formatAmountText(worthAccount.balance)}
          issueDateText={formatNftIssuedDate(new Date())}
          completedMemberCount={completedMemberCount}
          onClose={() => setNftModalStep(null)}
          onCreate={handleCreateNft}
          onDescriptionChange={setNftDescription}
          onImageChange={handleNftImageChange}
          onViewNft={() => {
            if (!mintedContentId) {
              toast.info('아직 확인할 NFT 상세 정보가 없습니다.');
              return;
            }

            router.push(`/story/${mintedContentId}`);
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
                // handled in mutation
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
