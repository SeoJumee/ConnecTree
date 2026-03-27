'use client';

import { ArrowDownLeft, ArrowUpRight, Settings2 } from 'lucide-react';

import * as S from '../page.style';

interface WorthOverviewCardProps {
  connectionName: string;
  walletName: string;
  onOpenSettings: () => void;
}

const WorthOverviewCard = ({
  connectionName,
  walletName,
  onOpenSettings,
}: WorthOverviewCardProps) => {
  return (
    <S.Card>
      <S.HeaderSection>
        <S.BadgeGroup>
          <S.Badge $isPrimary>금액형</S.Badge>
          <S.Badge>{connectionName}</S.Badge>
        </S.BadgeGroup>

        <S.WalletSettingsRow>
          <div>
            <S.Title>{walletName}</S.Title>
            <S.BalanceLabel>현재 총 적립 금액</S.BalanceLabel>
          </div>
          <S.SettingsButton type="button" onClick={onOpenSettings}>
            <Settings2 size={16} />
            지갑 설정
          </S.SettingsButton>
        </S.WalletSettingsRow>

        <S.Balance>₩2,200,000</S.Balance>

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
          <span>목표 금액 5,000,000원</span>
          <span style={{ color: '#16a34a', fontWeight: 700 }}>100% 달성</span>
        </S.ProgressHeader>
        <S.ProgressBarBg>
          <S.ProgressFill $rate={100} />
        </S.ProgressBarBg>
      </S.ProgressWrapper>
    </S.Card>
  );
};

export default WorthOverviewCard;
