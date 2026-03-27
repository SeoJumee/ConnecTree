'use client';

import React, { useMemo, useState } from 'react';
import { X, Search, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'react-toastify';

import * as S from './CreateAccountModal.style';
import { useMyProfileQuery } from '@/hooks/queries/profile';
import { useConnectionMembersQuery, useConnectionsQuery } from '@/hooks/queries/story';
import { useCreateVaultMutation } from '@/hooks/queries/vault';
import type { Vault } from '@/types/vault';

interface CreateAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (vault: Vault) => void;
}

type AccountType = 'AMOUNT' | 'DATE' | 'FREE';

const TYPE_INFO_TEXT: Record<AccountType, string> = {
  AMOUNT: '목표 금액을 정하고 달성될 때까지 함께 모으는 금고입니다.',
  DATE: '목표 날짜를 정하고 그때까지 함께 자산을 모으는 금고입니다.',
  FREE: '목표 금액과 날짜 없이 자유롭게 운영하는 금고입니다.',
};

const CreateAccountModal = ({ isOpen, onClose, onCreated }: CreateAccountModalProps) => {
  const { data: connections = [], isLoading: isConnectionsLoading } = useConnectionsQuery();
  const { data: myProfile } = useMyProfileQuery(isOpen);
  const createVaultMutation = useCreateVaultMutation();

  const [isGroupExpanded, setIsGroupExpanded] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [vaultName, setVaultName] = useState('');
  const [selectedType, setSelectedType] = useState<AccountType>('AMOUNT');
  const [targetAmount, setTargetAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [thresholdInput, setThresholdInput] = useState('');
  const [memberQuery, setMemberQuery] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

  const activeGroupId = selectedGroupId || connections[0]?.id || '';
  const { data: memberResponse, isLoading: isMembersLoading } =
    useConnectionMembersQuery(activeGroupId || null);

  const members = useMemo(() => memberResponse?.items ?? [], [memberResponse?.items]);
  const myUserId = myProfile?.id ?? null;
  const optionalMembers = useMemo(
    () => members.filter((member) => member.user_id !== myUserId),
    [members, myUserId],
  );

  const effectiveSelectedMemberIds = useMemo(() => {
    const baseIds = selectedMemberIds;

    if (!myUserId) {
      return baseIds;
    }

    return Array.from(new Set([myUserId, ...baseIds]));
  }, [myUserId, selectedMemberIds]);

  const parsedThreshold = thresholdInput === '' ? null : Number(thresholdInput);

  const filteredMembers = useMemo(() => {
    const normalizedQuery = memberQuery.trim().toLowerCase();

    if (!normalizedQuery) {
      return optionalMembers;
    }

    return optionalMembers.filter((member) => member.nickname.toLowerCase().includes(normalizedQuery));
  }, [memberQuery, optionalMembers]);

  const selectedGroup = connections.find((connection) => connection.id === activeGroupId);
  const selectedMembers = optionalMembers.filter((member) =>
    effectiveSelectedMemberIds.includes(member.user_id),
  );

  if (!isOpen) return null;

  const resetAndClose = () => {
    setIsGroupExpanded(false);
    setSelectedGroupId('');
    setVaultName('');
    setSelectedType('AMOUNT');
    setTargetAmount('');
    setTargetDate('');
    setThresholdInput('');
    setMemberQuery('');
    setSelectedMemberIds([]);
    onClose();
  };

  const handleSelectGroup = (groupId: string) => {
    setSelectedGroupId(groupId);
    setSelectedMemberIds([]);
    setThresholdInput('');
    setMemberQuery('');
  };

  const handleMemberToggle = (memberId: string) => {
    setSelectedMemberIds((prev) => {
      const next = prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId];

      return next;
    });
  };

  const handleSubmit = async () => {
    const trimmedVaultName = vaultName.trim();

    if (!activeGroupId) {
      toast.error('모임을 먼저 선택해주세요.');
      return;
    }

    if (!trimmedVaultName) {
      toast.error('금고 이름을 입력해주세요.');
      return;
    }

    if (!effectiveSelectedMemberIds.length) {
      toast.error('최소 한 명 이상의 참여 멤버를 선택해주세요.');
      return;
    }

    if (parsedThreshold === null) {
      toast.error('정족수를 입력해주세요.');
      return;
    }

    if (parsedThreshold < 1 || parsedThreshold > effectiveSelectedMemberIds.length) {
      toast.error(
        `정족수는 나를 포함한 참여 멤버 수(${effectiveSelectedMemberIds.length}명)를 초과할 수 없습니다.`,
      );
      return;
    }

    if (selectedType === 'AMOUNT' && !targetAmount.trim()) {
      toast.error('목표 금액을 입력해주세요.');
      return;
    }

    if (selectedType === 'DATE' && !targetDate) {
      toast.error('목표 날짜를 선택해주세요.');
      return;
    }

    try {
      const createdVault = await createVaultMutation.mutateAsync({
        connection_id: activeGroupId,
        vault_name: trimmedVaultName,
        member_ids: effectiveSelectedMemberIds,
        threshold: parsedThreshold,
        target_amount: selectedType === 'AMOUNT' ? targetAmount.trim() : null,
        target_date:
          selectedType === 'DATE' ? new Date(`${targetDate}T23:59:59`).toISOString() : null,
      });

      onCreated?.(createdVault);
      resetAndClose();
    } catch {
      // toast is handled in the mutation hook
    }
  };

  return (
    <S.Overlay onClick={resetAndClose}>
      <S.ModalContainer onClick={(e) => e.stopPropagation()}>
        <S.Header>
          <S.Title>공동 금고 생성</S.Title>
          <S.CloseButton onClick={resetAndClose}>
            <X size={24} />
          </S.CloseButton>
        </S.Header>

        <S.ScrollContent>
          <S.Section>
            <S.SectionHeader>
              <S.Label>1. 참여 모임 선택</S.Label>
              <S.ExpandButton onClick={() => setIsGroupExpanded(!isGroupExpanded)}>
                {isGroupExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </S.ExpandButton>
            </S.SectionHeader>

            {isConnectionsLoading ? (
              <S.InfoBox>
                <S.InfoIcon>i</S.InfoIcon>
                내가 속한 모임 목록을 불러오는 중입니다.
              </S.InfoBox>
            ) : connections.length ? (
              <S.GroupGrid $isExpanded={isGroupExpanded}>
                {connections.map((group) => (
                  <S.FilterTag
                    key={group.id}
                    $isSelected={activeGroupId === group.id}
                    onClick={() => handleSelectGroup(group.id)}
                  >
                    {group.name}
                  </S.FilterTag>
                ))}
              </S.GroupGrid>
            ) : (
              <S.InfoBox>
                <S.InfoIcon>i</S.InfoIcon>
                속한 모임이 없어 금고를 생성할 수 없습니다. 먼저 모임을 만들어주세요.
              </S.InfoBox>
            )}
          </S.Section>

          <S.Section>
            <S.Label>2. 금고 유형 선택</S.Label>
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
              <S.InfoIcon>i</S.InfoIcon>
              {TYPE_INFO_TEXT[selectedType]}
            </S.InfoBox>

            <S.InputSection>
              <S.InputWrapper>
                <label>금고 이름</label>
                <input
                  placeholder="공동 금고 이름을 입력해주세요"
                  value={vaultName}
                  onChange={(e) => setVaultName(e.target.value)}
                />
              </S.InputWrapper>

              {selectedType === 'AMOUNT' && (
                <S.InputWrapper>
                  <label>목표 금액</label>
                  <div className="with-unit">
                    <input
                      type="number"
                      min="0"
                      placeholder="목표 금액을 입력해주세요"
                      value={targetAmount}
                      onChange={(e) => setTargetAmount(e.target.value)}
                    />
                    <span>원</span>
                  </div>
                </S.InputWrapper>
              )}

              {selectedType === 'DATE' && (
                <S.InputWrapper>
                  <label>목표 날짜</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                  />
                </S.InputWrapper>
              )}

              <S.InputWrapper>
                <label>정족수(출금 동의에 필요한 최소 인원)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="정족수를 입력해주세요"
                  value={thresholdInput}
                  onChange={(e) => {
                    const nextValue = e.target.value;

                    if (nextValue === '') {
                      setThresholdInput('');
                      return;
                    }

                    if (/^\d+$/.test(nextValue)) {
                      setThresholdInput(nextValue);
                    }
                  }}
                />
              </S.InputWrapper>
            </S.InputSection>
          </S.Section>

          <S.Section>
            <S.Label>3. 참여 멤버 선택</S.Label>
            <S.SearchBox>
              <Search size={18} />
              <input
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                placeholder={
                  selectedGroup
                    ? `${selectedGroup.name} 멤버 검색`
                    : '먼저 참여 모임을 선택해주세요'
                }
                disabled={!activeGroupId || isMembersLoading}
              />
            </S.SearchBox>

            {selectedMembers.length ? (
              <S.SelectedMemberList>
                {selectedMembers.map((member) => (
                  <S.SelectedMemberChip key={member.user_id}>
                    {member.nickname}
                    <button type="button" onClick={() => handleMemberToggle(member.user_id)}>
                      <X size={14} />
                    </button>
                  </S.SelectedMemberChip>
                ))}
              </S.SelectedMemberList>
            ) : null}

            <S.MemberList>
              {isMembersLoading ? (
                <S.EmptyState>멤버 목록을 불러오는 중입니다.</S.EmptyState>
              ) : filteredMembers.length ? (
                filteredMembers.map((member) => {
                  const isSelected = effectiveSelectedMemberIds.includes(member.user_id);

                  return (
                    <S.MemberItem
                      key={member.user_id}
                      $selected={isSelected}
                      onClick={() => handleMemberToggle(member.user_id)}
                    >
                      <S.Checkbox $selected={isSelected}>
                        {isSelected && <Check size={14} />}
                      </S.Checkbox>
                      <S.Avatar />
                      <span>{member.nickname}</span>
                    </S.MemberItem>
                  );
                })
              ) : (
                <S.EmptyState>
                  {activeGroupId
                    ? '선택 가능한 멤버가 없습니다.'
                    : '먼저 참여 모임을 선택해주세요.'}
                </S.EmptyState>
              )}
            </S.MemberList>
          </S.Section>
        </S.ScrollContent>

        <S.Footer>
          <S.CancelButton onClick={resetAndClose}>취소</S.CancelButton>
          <S.SubmitButton
            onClick={() => void handleSubmit()}
            disabled={createVaultMutation.isPending || isConnectionsLoading || !connections.length}
          >
            {createVaultMutation.isPending ? '생성 중...' : '금고 생성하기'}
          </S.SubmitButton>
        </S.Footer>
      </S.ModalContainer>
    </S.Overlay>
  );
};

export default CreateAccountModal;
