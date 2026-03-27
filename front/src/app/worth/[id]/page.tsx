'use client';

import type { ChangeEvent } from 'react';
import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';

import { CenteredPageWrapper } from '@/components/common/common.style';
import { useMyProfileQuery } from '@/hooks/queries/profile';
import { useConnectionMembersQuery, useConnectionsQuery } from '@/hooks/queries/story';

import { fallbackMembers, historyData, INITIAL_NFT_DESCRIPTION } from './constants';
import {
  MemberInviteModal,
  NftIssueModal,
  WalletSettingsModal,
} from './components/WorthDetailModals';
import WorthDetailHeader from './components/WorthDetailHeader';
import WorthHistoryCard from './components/WorthHistoryCard';
import WorthMembersSection from './components/WorthMembersSection';
import WorthOverviewCard from './components/WorthOverviewCard';
import * as S from './page.style';
import type { NftModalStep, WalletMember } from './types';

const AccountDetailPage = () => {
  const router = useRouter();
  const { data: myProfile } = useMyProfileQuery();
  const { data: connections = [] } = useConnectionsQuery();
  const currentConnection = connections[0] ?? null;
  const currentConnectionId = currentConnection?.id ?? null;
  const { data: connectionMembers } = useConnectionMembersQuery(currentConnectionId);

  const [members, setMembers] = useState<WalletMember[]>(fallbackMembers);
  const [isWalletSettingsOpen, setIsWalletSettingsOpen] = useState(false);
  const [isMemberInviteOpen, setIsMemberInviteOpen] = useState(false);
  const [walletName, setWalletName] = useState('2026 우리들의 첫 가족여행');
  const [walletThreshold, setWalletThreshold] = useState('2');
  const [memberQuery, setMemberQuery] = useState('');
  const [pendingMemberIds, setPendingMemberIds] = useState<string[]>([]);
  const [nftModalStep, setNftModalStep] = useState<NftModalStep>(null);
  const [nftDescription, setNftDescription] = useState(INITIAL_NFT_DESCRIPTION);
  const [nftImageName, setNftImageName] = useState('');
  const [nftImagePreview, setNftImagePreview] = useState('');

  const currentUserId = myProfile?.id ?? null;
  const connectionName = currentConnection?.name ?? '가족';
  const groupMembers = useMemo(
    () => (connectionMembers?.items ?? []).filter((member) => member.user_id !== currentUserId),
    [connectionMembers?.items, currentUserId],
  );

  const filteredGroupMembers = useMemo(() => {
    const normalizedQuery = memberQuery.trim().toLowerCase();

    if (!normalizedQuery) {
      return groupMembers;
    }

    return groupMembers.filter((member) => member.nickname.toLowerCase().includes(normalizedQuery));
  }, [groupMembers, memberQuery]);

  const openInviteModal = () => {
    setPendingMemberIds(members.filter((member) => !member.isMe).map((member) => member.id));
    setMemberQuery('');
    setIsMemberInviteOpen(true);
  };

  const handleDeleteMember = (memberId: string) => {
    setMembers((prev) => prev.filter((member) => member.id !== memberId));
  };

  const handleWalletThresholdChange = (value: string) => {
    if (value === '' || /^\d+$/.test(value)) {
      setWalletThreshold(value);
    }
  };

  const handleSaveWalletSettings = () => {
    const trimmedWalletName = walletName.trim();

    if (!trimmedWalletName) {
      toast.error('지갑 이름을 입력해주세요.');
      return;
    }

    if (!walletThreshold.trim()) {
      toast.error('최소 승인 수를 입력해주세요.');
      return;
    }

    if (!/^\d+$/.test(walletThreshold) || Number(walletThreshold) < 1) {
      toast.error('최소 승인 수는 1 이상의 숫자로 입력해주세요.');
      return;
    }

    toast.success('지갑 설정이 반영되었어요. API 연결 전이라 화면에만 적용됩니다.');
    setIsWalletSettingsOpen(false);
  };

  const handleTogglePendingMember = (memberId: string) => {
    setPendingMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId],
    );
  };

  const handleApplyMemberSelection = () => {
    if (!groupMembers.length) {
      toast.error('초대 가능한 모임 멤버가 없습니다.');
      return;
    }

    const myMember = members.find((member) => member.isMe) ?? fallbackMembers[0];
    const selectedGroupMembers = groupMembers
      .filter((member) => pendingMemberIds.includes(member.user_id))
      .map<WalletMember>((member) => ({
        id: member.user_id,
        name: member.nickname,
        tag: connectionName,
        isMe: false,
      }));

    setMembers([myMember, ...selectedGroupMembers]);
    toast.success('멤버 구성이 반영되었어요. API 연결 전이라 화면에만 적용됩니다.');
    setIsMemberInviteOpen(false);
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

  return (
    <CenteredPageWrapper>
      <S.Container>
        <WorthDetailHeader
          onBack={() => router.back()}
          onOpenNftModal={() => setNftModalStep('form')}
        />

        <WorthOverviewCard
          connectionName={connectionName}
          walletName={walletName}
          onOpenSettings={() => setIsWalletSettingsOpen(true)}
        />

        <S.ContentGrid>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <WorthMembersSection
              members={members}
              walletThreshold={walletThreshold}
              onDeleteMember={handleDeleteMember}
              onOpenInviteModal={openInviteModal}
              onOpenSettings={() => setIsWalletSettingsOpen(true)}
            />
          </div>

          <WorthHistoryCard
            historyData={historyData}
            onOpenHistory={() => router.push('/worth/1/history')}
          />
        </S.ContentGrid>

        <WalletSettingsModal
          isOpen={isWalletSettingsOpen}
          walletName={walletName}
          walletThreshold={walletThreshold}
          onClose={() => setIsWalletSettingsOpen(false)}
          onSave={handleSaveWalletSettings}
          onWalletNameChange={setWalletName}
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
          onApply={handleApplyMemberSelection}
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
            toast.info('NFT 보기 화면은 아직 연결되지 않았습니다.');
          }}
        />
      </S.Container>
    </CenteredPageWrapper>
  );
};

export default AccountDetailPage;
