'use client';

import { ArrowDownLeft, ArrowUpRight, Clock } from 'lucide-react';

import * as S from '../page.style';
import type { HistoryItem } from '../types';

interface WorthHistoryCardProps {
  historyData: HistoryItem[];
  onOpenHistory: () => void;
}

const WorthHistoryCard = ({ historyData, onOpenHistory }: WorthHistoryCardProps) => {
  return (
    <S.Card style={{ display: 'flex', flexDirection: 'column' }}>
      <S.SectionTitle style={{ marginBottom: '1.5rem' }}>
        <Clock size={20} /> 거래 및 승인 내역
      </S.SectionTitle>

      <S.TimelineContainer>
        {historyData.map((item, idx) => (
          <S.TimelineItem key={item.id}>
            {idx !== historyData.length - 1 && <S.ConnectLine />}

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
                    <S.StatusBadge>승인 대기 중 {item.neededSign}</S.StatusBadge>
                  ) : null}
                </div>
                <S.Amount $type={item.type}>{item.amount}</S.Amount>
              </div>
              <S.UserTime>
                {item.user} · {item.time}
              </S.UserTime>
              {item.status === 'pending' ? <S.ApproveButton>동의하기</S.ApproveButton> : null}
            </S.HistoryContent>
          </S.TimelineItem>
        ))}
      </S.TimelineContainer>

      <S.FullWidthButton onClick={onOpenHistory}>전체 내역 보기</S.FullWidthButton>
    </S.Card>
  );
};

export default WorthHistoryCard;
