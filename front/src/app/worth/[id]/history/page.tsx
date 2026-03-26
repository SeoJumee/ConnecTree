'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import * as S from './page.style';
import { ArrowLeft, ArrowDownLeft, ArrowUpRight, Clock } from 'lucide-react';
import { Container, BackButton, SectionTitle, Badge } from '../page.style';
import { CenteredPageWrapper } from '@/components/common/common.style';

const TransactionHistoryPage = () => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('전체 내역');

  const tabs = ['전체 내역', '입금 내역', '출금 내역', '동의 대기 중'];

  // 더미 데이터 예시
  const historyData = [
    {
      id: 1,
      type: 'withdraw',
      title: '숙소 예약금',
      user: '서주미',
      time: '방금 전',
      amount: '-50,000원',
      status: 'pending',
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
      title: '숙소 예약금',
      user: '서주미',
      time: '방금 전',
      amount: '-50,000원',
      status: 'complete',
    },
  ];

  return (
    <CenteredPageWrapper>
      <Container>
        <BackButton onClick={() => router.back()}>
          <ArrowLeft size={18} /> 이전으로
        </BackButton>

        <SectionTitle style={{ fontSize: '24px', margin: '1rem 0 2rem' }}>
          <Clock size={28} /> 전체 거래 내역
        </SectionTitle>

        <S.FilterContainer>
          {tabs.map((tab) => (
            <S.FilterTab key={tab} $active={activeTab === tab} onClick={() => setActiveTab(tab)}>
              {tab}
            </S.FilterTab>
          ))}
        </S.FilterContainer>

        <S.HistoryList>
          {historyData.map((item) => (
            <S.HistoryCard key={item.id}>
              <S.HistoryLeft>
                <S.IconWrapper $type={item.type as 'deposit' | 'withdraw'}>
                  {item.type === 'deposit' ? (
                    <ArrowDownLeft size={24} />
                  ) : (
                    <ArrowUpRight size={24} />
                  )}
                </S.IconWrapper>
                <S.HistoryInfo>
                  <S.HistoryTitle>
                    {item.title}
                    {item.status === 'pending' && <Badge $isPrimary>동의 대기 중 (1/2)</Badge>}
                  </S.HistoryTitle>
                  <S.HistorySub>
                    {item.user} · {item.time}
                  </S.HistorySub>
                </S.HistoryInfo>
              </S.HistoryLeft>

              <S.HistoryRight>
                <S.Amount $type={item.type as 'deposit' | 'withdraw'}>{item.amount}</S.Amount>
                {item.status === 'pending' && <S.ActionBadge>동의하기</S.ActionBadge>}
              </S.HistoryRight>
            </S.HistoryCard>
          ))}
        </S.HistoryList>
      </Container>
    </CenteredPageWrapper>
  );
};

export default TransactionHistoryPage;
