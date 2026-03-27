'use client';

import { AlertTriangle, LogOut, Plus, Shield, User, Users, X } from 'lucide-react';

import * as S from '../page.style';
import type { WalletMember } from '../types';

interface WorthMembersSectionProps {
  members: WalletMember[];
  walletThreshold: string;
  isAdmin: boolean;
  onDeleteMember: (memberId: string) => void;
  onOpenInviteModal: () => void;
  onOpenSettings: () => void;
  onOpenTerminateModal: () => void;
  onOpenLeaveModal: () => void;
}

const WorthMembersSection = ({
  members,
  walletThreshold,
  isAdmin,
  onDeleteMember,
  onOpenInviteModal,
  onOpenSettings,
  onOpenTerminateModal,
  onOpenLeaveModal,
}: WorthMembersSectionProps) => {
  return (
    <>
      <S.Card>
        <S.SectionHeader>
          <S.SectionTitle>
            <Users size={20} /> 참여 중인 구성원 ({members.length}명)
          </S.SectionTitle>
          <S.AddMemberButton type="button" onClick={onOpenInviteModal}>
            <Plus size={16} /> 멤버 수정
          </S.AddMemberButton>
        </S.SectionHeader>

        <S.MemberScrollArea>
          <S.MemberGrid>
            {members.map((member) => (
              <S.MemberItem key={member.id}>
                {!member.isMe && (
                  <S.DeleteButton className="delete-icon" onClick={() => onDeleteMember(member.id)}>
                    <X size={14} strokeWidth={3} />
                  </S.DeleteButton>
                )}
                <S.Avatar>
                  <User size={24} />
                </S.Avatar>
                <S.MemberName>{member.name}</S.MemberName>
                <S.MemberTag>{member.tag}</S.MemberTag>
              </S.MemberItem>
            ))}
          </S.MemberGrid>
        </S.MemberScrollArea>

        <S.MemberDangerZone>
          <S.MemberDangerButton type="button" onClick={onOpenTerminateModal}>
            <AlertTriangle size={16} />
            {isAdmin ? '금고 중도 해지 및 자산 분배' : '중도 해지 찬성하기'}
          </S.MemberDangerButton>
          <S.MemberDangerButton type="button" onClick={onOpenLeaveModal}>
            <LogOut size={16} />
            계좌에서 나가기
          </S.MemberDangerButton>
        </S.MemberDangerZone>
      </S.Card>

      <S.Card>
        <S.SectionHeader>
          <S.SectionTitle>
            <Shield size={20} /> 승인 권한
          </S.SectionTitle>
          <S.InlineSettingsButton type="button" onClick={onOpenSettings}>
            수정
          </S.InlineSettingsButton>
        </S.SectionHeader>
        <S.InfoList>
          <p>
            내 권한: <strong style={{ color: '#166534' }}>ADMIN</strong>
          </p>
          <p>최소 승인 인원: {walletThreshold || '-'}명</p>
          <p style={{ color: '#9CA3AF' }}>
            출금 요청에는 전체 {members.length}명 중 최소 {walletThreshold || '-'}명의 동의가
            필요합니다.
          </p>
          <p style={{ color: '#DC2626', fontWeight: 600, marginTop: '8px' }}>
            현재 서명 대기 중인 요청이 1건 있습니다.
          </p>
        </S.InfoList>
      </S.Card>
    </>
  );
};

export default WorthMembersSection;
