'use client';

import { AlertTriangle, Lock, LogOut, Plus, Shield, User, Users, X } from 'lucide-react';

import type { VaultStatus } from '@/types/vault';

import * as S from '../page.style';
import type { WalletMember } from '../types';

interface WorthMembersSectionProps {
  members: WalletMember[];
  walletThreshold: string;
  currentUserRole: string;
  pendingApprovalCount: number;
  isAdmin: boolean;
  status: VaultStatus;
  onDeleteMember: (memberId: string) => void;
  onOpenInviteModal: () => void;
  onOpenSettings: () => void;
  onOpenTerminateModal: () => void;
  onOpenLeaveModal: () => void;
}

const WorthMembersSection = ({
  members,
  walletThreshold,
  currentUserRole,
  pendingApprovalCount,
  isAdmin,
  status,
  onDeleteMember,
  onOpenInviteModal,
  onOpenSettings,
  onOpenTerminateModal,
  onOpenLeaveModal,
}: WorthMembersSectionProps) => {
  const isClosed = status === 'CLOSED';

  return (
    <>
      <S.Card $closed={isClosed}>
        <S.SectionHeader>
          <S.SectionTitle>
            <Users size={20} /> 참여 중인 구성원 ({members.length}명)
          </S.SectionTitle>
          {!isClosed && isAdmin ? (
            <S.AddMemberButton type="button" onClick={onOpenInviteModal}>
              <Plus size={16} /> 멤버 수정
            </S.AddMemberButton>
          ) : null}
        </S.SectionHeader>

        {isClosed ? (
          <S.ClosedSectionNotice>
            <Lock size={16} />
            멤버 추가, 삭제, 권한 변경을 할 수 없습니다.
          </S.ClosedSectionNotice>
        ) : null}

        <S.MemberScrollArea>
          <S.MemberGrid>
            {members.map((member) => (
              <S.MemberItem key={member.id}>
                {!isClosed && isAdmin && !member.isMe ? (
                  <S.DeleteButton className="delete-icon" onClick={() => onDeleteMember(member.id)}>
                    <X size={14} strokeWidth={3} />
                  </S.DeleteButton>
                ) : null}
                <S.Avatar>
                  <User size={24} />
                </S.Avatar>
                <S.MemberName>{member.name}</S.MemberName>
                <S.MemberTag>{member.tag}</S.MemberTag>
              </S.MemberItem>
            ))}
          </S.MemberGrid>
        </S.MemberScrollArea>

        {!isClosed ? (
          <S.MemberDangerZone>
            <S.MemberDangerButton type="button" onClick={onOpenTerminateModal}>
              <AlertTriangle size={16} />
              해지에 찬성하기
            </S.MemberDangerButton>
            {isAdmin ? (
              <S.MemberDangerButton type="button" onClick={onOpenTerminateModal}>
                <AlertTriangle size={16} />
                금고 중도 해지 및 자산 분배
              </S.MemberDangerButton>
            ) : null}
            <S.MemberDangerButton type="button" onClick={onOpenLeaveModal}>
              <LogOut size={16} />
              계좌에서 나가기
            </S.MemberDangerButton>
          </S.MemberDangerZone>
        ) : null}
      </S.Card>

      <S.Card $closed={isClosed}>
        <S.SectionHeader>
          <S.SectionTitle>
            <Shield size={20} /> 승인 권한
          </S.SectionTitle>
          {!isClosed && isAdmin ? (
            <S.InlineSettingsButton type="button" onClick={onOpenSettings}>
              수정
            </S.InlineSettingsButton>
          ) : null}
        </S.SectionHeader>
        <S.InfoList>
          <p>
            내 권한:{' '}
            <strong style={{ color: isClosed ? '#64748b' : '#166534' }}>
              {currentUserRole || '-'}
            </strong>
          </p>
          <p>최소 승인 인원: {walletThreshold || '-'}명</p>
          <p style={{ color: '#9ca3af' }}>
            출금 요청에는 전체 {members.length}명 중 최소 {walletThreshold || '-'}명의 동의가
            필요합니다.
          </p>
          {isClosed ? (
            <p style={{ color: '#94a3b8', fontWeight: 700, marginTop: '8px' }}>
              금고 해지가 완료되어 추가 승인이나 권한 변경은 불가능합니다.
            </p>
          ) : pendingApprovalCount > 0 ? (
            <p style={{ color: '#dc2626', fontWeight: 600, marginTop: '8px' }}>
              현재 서명 대기 중인 요청이 {pendingApprovalCount}건 있습니다.
            </p>
          ) : (
            <p style={{ color: '#94a3b8', fontWeight: 600, marginTop: '8px' }}>
              현재 서명 대기 중인 요청이 없습니다.
            </p>
          )}
        </S.InfoList>
      </S.Card>
    </>
  );
};

export default WorthMembersSection;
