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
  isAdmin: boolean;
  onOpenSettings: () => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
  isDepositSubmitting?: boolean;
  isWithdrawSubmitting?: boolean;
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
  status,
  isAdmin,
  onOpenSettings,
  onOpenDeposit,
  onOpenWithdraw,
  isDepositSubmitting = false,
  isWithdrawSubmitting = false,
}: WorthOverviewCardProps) => {
  const tone = VAULT_THEME[type];
  const isClosed = status === 'CLOSED';
  const progressMeta = getVaultProgressMeta({
    type,
    progressRate,
    goalAmount,
    targetDate,
    startDate,
  });
  const showProgressBar = shouldShowProgressBar(type);

  return (
    <S.Card $closed={isClosed}>
      <S.HeaderSection>
        <S.BadgeGroup>
          <S.ToneBadge $bg={tone.bg} $color={tone.text}>
            {tone.label}
          </S.ToneBadge>
          <S.Badge>{connectionName}</S.Badge>
          {isClosed ? <S.ClosedStateBadge>이용 완료</S.ClosedStateBadge> : null}
        </S.BadgeGroup>

        <S.WalletSettingsRow>
          <div>
            <S.Title>{walletName}</S.Title>
            <S.BalanceLabel>{isClosed ? '최종 정산 기준 금액' : '현재 적립 금액'}</S.BalanceLabel>
          </div>
          {!isClosed && isAdmin ? (
            <S.OverviewActionGroup>
              <S.SettingsButton type="button" onClick={onOpenSettings}>
                <Settings2 size={16} />
                금고 설정
              </S.SettingsButton>
            </S.OverviewActionGroup>
          ) : null}
        </S.WalletSettingsRow>

        <S.Balance>{formatCurrency(balance)}</S.Balance>

        {isClosed ? (
          <S.ClosedHeroPanel>
            <S.ClosedHeroTitle>마감된 금고입니다</S.ClosedHeroTitle>
            <S.ClosedHeroDescription>
              금고 종료와 자산 분배가 완료되어 입금, 출금, 멤버 수정, 계좌 나가기 같은 작업은 더
              이상 진행할 수 없습니다.
            </S.ClosedHeroDescription>
          </S.ClosedHeroPanel>
        ) : (
          <S.ButtonGroup>
            <S.ActionButton type="button" onClick={onOpenDeposit} disabled={isDepositSubmitting}>
              <ArrowDownLeft size={18} /> {isDepositSubmitting ? '서명 중...' : '입금하기'}
            </S.ActionButton>
            <S.ActionButton
              type="button"
              $outline
              onClick={onOpenWithdraw}
              disabled={isWithdrawSubmitting}
            >
              <ArrowUpRight size={18} /> {isWithdrawSubmitting ? '서명 중...' : '출금하기'}
            </S.ActionButton>
          </S.ButtonGroup>
        )}
      </S.HeaderSection>

      <S.ProgressWrapper $closed={isClosed}>
        <S.ProgressHeader>
          <span>{showProgressBar ? '진행 현황' : '운영 기간'}</span>
          <span>{isClosed ? '종료됨' : ''}</span>
        </S.ProgressHeader>

        {showProgressBar ? (
          <S.ProgressBarBg>
            <S.ProgressFill $rate={progressRate} $gradient={isClosed ? '#cbd5e1' : tone.gradient} />
          </S.ProgressBarBg>
        ) : null}

        <S.ProgressHeader
          style={{
            marginTop: showProgressBar ? '0.75rem' : '0.2rem',
            marginBottom: 0,
            alignItems: 'baseline',
          }}
        >
          <span style={{ color: isClosed ? '#64748b' : tone.text, fontWeight: 700 }}>
            {progressMeta.left}
          </span>
          <span>{progressMeta.right}</span>
        </S.ProgressHeader>
      </S.ProgressWrapper>
    </S.Card>
  );
};

export default WorthOverviewCard;
