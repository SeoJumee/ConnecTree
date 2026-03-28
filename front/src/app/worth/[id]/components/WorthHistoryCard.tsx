'use client';

import { ArrowDownLeft, ArrowUpRight, Clock, Lock } from 'lucide-react';

import type { VaultStatus } from '@/types/vault';

import * as S from '../page.style';
import type { HistoryItem } from '../types';

interface WorthHistoryCardProps {
  historyData: HistoryItem[];
  status: VaultStatus;
  onOpenHistory: () => void;
}

const WorthHistoryCard = ({ historyData, status, onOpenHistory }: WorthHistoryCardProps) => {
  const isClosed = status === 'CLOSED';

  return (
    <S.Card $closed={isClosed} style={{ display: 'flex', flexDirection: 'column' }}>
      <S.SectionTitle style={{ marginBottom: '1.5rem' }}>
        <Clock size={20} /> 거래 및 승인 내역
      </S.SectionTitle>

      {isClosed ? (
        <S.ClosedSectionNotice style={{ marginBottom: '1rem' }}>
          <Lock size={16} />
          입출금 요청과 추가 승인은 진행할 수 없고, 기록 조회만 가능합니다.
        </S.ClosedSectionNotice>
      ) : null}

      <S.TimelineContainer>
        {historyData.map((item, idx) => (
          <S.TimelineItem key={item.id}>
            {idx !== historyData.length - 1 ? <S.ConnectLine /> : null}

            <S.TimelineIconContainer>
              <S.StatusIconWrapper $type={item.type}>
                {item.type === 'deposit' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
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
                  {item.status === 'pending' && item.neededSign ? (
                    <S.StatusBadge>
                      {isClosed ? '처리 종료' : `승인 대기 중 ${item.neededSign}`}
                    </S.StatusBadge>
                  ) : null}
                </div>
                <S.Amount $type={item.type}>{item.amount}</S.Amount>
              </div>
              <S.UserTime>
                {item.user} · {item.time}
              </S.UserTime>
              {!isClosed && item.status === 'pending' ? (
                <S.ApproveButton>동의하기</S.ApproveButton>
              ) : null}
            </S.HistoryContent>
          </S.TimelineItem>
        ))}
      </S.TimelineContainer>

      <S.FullWidthButton type="button" onClick={onOpenHistory}>
        전체 내역 보기
      </S.FullWidthButton>
    </S.Card>
  );
};

export default WorthHistoryCard;
