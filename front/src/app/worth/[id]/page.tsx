'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import * as S from './page.style';
import {
  ArrowLeft,
  ArrowDownLeft,
  ArrowUpRight,
  Users,
  Shield,
  Clock,
  Plus,
  X,
  User,
} from 'lucide-react';
import { CenteredPageWrapper } from '@/components/common/common.style';

const initialMembers = [
  { id: 1, name: '서주미', tag: '나', isMe: true },
  { id: 2, name: '서주미', tag: '가족', isMe: false },
  { id: 3, name: '서주미', tag: '나', isMe: false },
  { id: 4, name: '서주미', tag: '가족', isMe: false },
  { id: 5, name: '서주미', tag: '나', isMe: false },
  { id: 6, name: '서주미', tag: '나', isMe: false },
  { id: 7, name: '서주미', tag: '나', isMe: false },
  { id: 8, name: '서주미', tag: '나', isMe: false },
];

const historyData = [
  {
    id: 1,
    type: 'withdraw',
    title: '숙소 예약금',
    user: '서주미',
    time: '방금 전',
    amount: '-50,000원',
    status: 'pending',
    neededSign: '(1/2)',
  },
  {
    id: 2,
    type: 'deposit',
    title: '3월 회비',
    user: '서주미',
    time: '방금 전',
    amount: '+50,000원',
    status: 'complete',
  },
  {
    id: 3,
    type: 'withdraw',
    title: '에어비앤비 예약',
    user: '서주미',
    time: '1일 전',
    amount: '-150,000원',
    status: 'complete',
  },
  {
    id: 4,
    type: 'deposit',
    title: '특별 회비',
    user: '서주미',
    time: '2일 전',
    amount: '+100,000원',
    status: 'complete',
  },
];

const AccountDetailPage = () => {
  const router = useRouter();
  const [members, setMembers] = useState(initialMembers);

  const handleDeleteMember = (memberId: number) => {
    setMembers(members.filter((member) => member.id !== memberId));
  };

  return (
    <CenteredPageWrapper>
      <S.Container>
        <S.BackButton onClick={() => router.back()}>
          <ArrowLeft size={18} /> 목록으로
        </S.BackButton>

        <S.Card>
          <S.HeaderSection>
            <S.BadgeGroup>
              <S.Badge $isPrimary>금액형</S.Badge>
              <S.Badge>가족</S.Badge>
            </S.BadgeGroup>
            <S.Title>2026 우리들의 첫 가족여행</S.Title>
            <S.BalanceLabel>실시간 총 예치금</S.BalanceLabel>
            <S.Balance>₩ 3,200,000</S.Balance>

            <S.ButtonGroup>
              <S.ActionButton>
                <ArrowDownLeft size={18} /> 입금하기
              </S.ActionButton>
              <S.ActionButton $outline>
                <ArrowUpRight size={18} /> 출금하기
              </S.ActionButton>
            </S.ButtonGroup>
          </S.HeaderSection>

          <S.ProgressWrapper>
            <S.ProgressHeader>
              <span>목표액 ₩ 5,000,000</span>
              <span style={{ color: '#6D28D9', fontWeight: 600 }}>64% 달성</span>
            </S.ProgressHeader>
            <S.ProgressBarBg>
              <S.ProgressFill $rate={64} />
            </S.ProgressBarBg>
          </S.ProgressWrapper>
        </S.Card>

        <S.ContentGrid>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <S.Card>
              <S.SectionHeader>
                <S.SectionTitle>
                  <Users size={20} /> 참여 중인 구성원 ({members.length}명)
                </S.SectionTitle>
                <S.AddMemberButton>
                  <Plus size={16} /> 인물 추가
                </S.AddMemberButton>
              </S.SectionHeader>

              <S.MemberScrollArea>
                <S.MemberGrid>
                  {members.map((member) => (
                    <S.MemberItem key={member.id}>
                      {!member.isMe && (
                        <S.DeleteButton
                          className="delete-icon"
                          onClick={() => handleDeleteMember(member.id)}
                        >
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
            </S.Card>

            <S.Card>
              <S.SectionTitle>
                <Shield size={20} /> 나의 권한
              </S.SectionTitle>
              <div style={{ fontSize: '14px', lineHeight: '1.6', color: '#4B5563' }}>
                <p>
                  나의 권한: <strong style={{ color: '#166534' }}>ADMIN</strong>
                </p>
                <p>최소 승인 인원: 2명</p>
                <p style={{ color: '#9CA3AF' }}>
                  출금을 위해서는 전체 4명 중 최소 2명의 동의가 필요해요.
                </p>
                <p style={{ color: '#DC2626', fontWeight: 600, marginTop: '8px' }}>
                  내 서명 대기 ⚠️ 1건의 확인이 필요합니다.
                </p>
              </div>
            </S.Card>
          </div>

          <S.Card style={{ display: 'flex', flexDirection: 'column' }}>
            <S.SectionTitle style={{ marginBottom: '1.5rem' }}>
              <Clock size={20} /> 거래 및 승인 내역
            </S.SectionTitle>

            <S.TimelineContainer>
              {historyData.map((item, idx) => (
                <S.TimelineItem key={item.id}>
                  {idx !== historyData.length - 1 && <S.ConnectLine />}

                  <S.TimelineIconContainer>
                    <S.StatusIconWrapper $type={item.type as 'deposit' | 'withdraw'}>
                      {item.type === 'deposit' ? (
                        <ArrowDownLeft size={20} />
                      ) : (
                        <ArrowUpRight size={20} />
                      )}
                    </S.StatusIconWrapper>
                  </S.TimelineIconContainer>

                  <S.HistoryContent>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: '15px' }}>
                        {item.title}
                        {item.status === 'pending' && (
                          <S.StatusBadge>동의 대기 중 {item.neededSign}</S.StatusBadge>
                        )}
                      </div>
                      <S.Amount $type={item.type as 'deposit' | 'withdraw'}>{item.amount}</S.Amount>
                    </div>
                    <S.UserTime>
                      {item.user} · {item.time}
                    </S.UserTime>
                    {item.status === 'pending' && <S.ApproveButton>동의하기</S.ApproveButton>}
                  </S.HistoryContent>
                </S.TimelineItem>
              ))}
            </S.TimelineContainer>

            <S.FullWidthButton onClick={() => router.push('/worth/1/history')}>
              전체 내역 보기
            </S.FullWidthButton>
          </S.Card>
        </S.ContentGrid>
      </S.Container>
    </CenteredPageWrapper>
  );
};

export default AccountDetailPage;
