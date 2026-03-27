'use client';

import { ArrowDownLeft, ArrowUpRight, Settings2 } from 'lucide-react';

import type { VaultStatus, VaultType } from '@/types/vault';
import {
  formatCurrency,
  getVaultProgressMeta,
  shouldShowProgressBar,
  VAULT_THEME,
} from '@/utils/wallet';

import * as S from '../page.style';

interface WorthOverviewCardProps {
  connectionName: string;
  walletName: string;
  balance: number;
  goalAmount?: number;
  progressRate: number;
  startDate: string;
  targetDate?: string;
  type: VaultType;
  status: VaultStatus;
  onOpenSettings: () => void;
}

const WorthOverviewCard = ({
  connectionName,
  walletName,
  balance,
  goalAmount,
  progressRate,
  startDate,
  targetDate,
  type,
  onOpenSettings,
}: WorthOverviewCardProps) => {
  const tone = VAULT_THEME[type];
  const progressMeta = getVaultProgressMeta({
    type,
    progressRate,
    goalAmount,
    targetDate,
    startDate,
  });
  const showProgressBar = shouldShowProgressBar(type);

  return (
    <S.Card>
      <S.HeaderSection>
        <S.BadgeGroup>
          <S.ToneBadge $bg={tone.bg} $color={tone.text}>
            {tone.label}
          </S.ToneBadge>
          <S.Badge>{connectionName}</S.Badge>
        </S.BadgeGroup>

        <S.WalletSettingsRow>
          <div>
            <S.Title>{walletName}</S.Title>
            <S.BalanceLabel>현재 적립 금액</S.BalanceLabel>
          </div>
          <S.SettingsButton type="button" onClick={onOpenSettings}>
            <Settings2 size={16} />
            금고 설정
          </S.SettingsButton>
        </S.WalletSettingsRow>

        <S.Balance>{formatCurrency(balance)}</S.Balance>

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
          <span>{showProgressBar ? '진행 현황' : '운영 기간'}</span>
          <span />
        </S.ProgressHeader>

        {showProgressBar ? (
          <S.ProgressBarBg>
            <S.ProgressFill $rate={progressRate} $gradient={tone.gradient} />
          </S.ProgressBarBg>
        ) : null}

        <S.ProgressHeader
          style={{
            marginTop: showProgressBar ? '0.75rem' : '0.2rem',
            marginBottom: 0,
            alignItems: 'baseline',
          }}
        >
          <span style={{ color: tone.text, fontWeight: 700 }}>{progressMeta.left}</span>
          <span>{progressMeta.right}</span>
        </S.ProgressHeader>
      </S.ProgressWrapper>
    </S.Card>
  );
};

export default WorthOverviewCard;
