'use client';

import React, { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, Clock } from 'lucide-react';

import { CenteredPageWrapper } from '@/components/common/common.style';
import { useVaultDetailQuery, useVaultTransactionsQuery } from '@/hooks/queries/vault';
import { mapTransactionToWorthItem } from '@/types/vault';

import { BackButton, Badge, Container, SectionTitle } from '../page.style';
import * as S from './page.style';

const tabs = ['전체 내역', '입금 내역', '출금 내역', '승인 대기'];

const TransactionHistoryPage = () => {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const vaultId = typeof params?.id === 'string' ? params.id : null;

  const { data: vault } = useVaultDetailQuery(vaultId);
  const { data: transactions = [], isLoading } = useVaultTransactionsQuery(vaultId);
  const [activeTab, setActiveTab] = useState('전체 내역');

  const historyItems = useMemo(() => {
    if (!vault) {
      return [];
    }

    return transactions.map((transaction) =>
      mapTransactionToWorthItem(transaction, Number(vault.threshold || 1)),
    );
  }, [transactions, vault]);

  const filteredHistory = useMemo(() => {
    switch (activeTab) {
      case '입금 내역':
        return historyItems.filter((item) => item.type === 'deposit');
      case '출금 내역':
        return historyItems.filter((item) => item.type === 'withdraw');
      case '승인 대기':
        return historyItems.filter((item) => item.status === 'pending');
      default:
        return historyItems;
    }
  }, [activeTab, historyItems]);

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

        {isLoading ? (
          <S.HistorySub>거래 내역을 불러오는 중입니다.</S.HistorySub>
        ) : filteredHistory.length ? (
          <S.HistoryList>
            {filteredHistory.map((item) => (
              <S.HistoryCard key={item.id}>
                <S.HistoryLeft>
                  <S.IconWrapper $type={item.type}>
                    {item.type === 'deposit' ? <ArrowDownLeft size={24} /> : <ArrowUpRight size={24} />}
                  </S.IconWrapper>
                  <S.HistoryInfo>
                    <S.HistoryTitle>
                      {item.title}
                      {item.status === 'pending' && item.neededSign ? (
                        <Badge $isPrimary>승인 대기 {item.neededSign}</Badge>
                      ) : null}
                    </S.HistoryTitle>
                    <S.HistorySub>
                      {item.user} · {item.time}
                    </S.HistorySub>
                  </S.HistoryInfo>
                </S.HistoryLeft>

                <S.HistoryRight>
                  <S.Amount $type={item.type}>{item.amount}</S.Amount>
                  {item.status === 'pending' ? <S.ActionBadge>동의하기</S.ActionBadge> : null}
                </S.HistoryRight>
              </S.HistoryCard>
            ))}
          </S.HistoryList>
        ) : (
          <S.HistorySub>표시할 거래 내역이 없습니다.</S.HistorySub>
        )}
      </Container>
    </CenteredPageWrapper>
  );
};

export default TransactionHistoryPage;
