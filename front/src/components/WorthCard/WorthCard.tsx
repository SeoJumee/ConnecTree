'use client';

import React from 'react';

import {
  canIssueNft,
  formatCurrency,
  getVaultProgressMeta,
  getVaultStatusBadge,
  shouldShowProgressBar,
  VAULT_THEME,
} from '@/utils/wallet';

import * as S from './WorthCard.style';

interface WorthCardProps {
  account: {
    id: string | number;
    type: 'AMOUNT' | 'DATE' | 'FREE';
    groupName: string;
    title: string;
    balance: number;
    progressRate: number;
    startDate: string;
    targetDate?: string;
    goalAmount?: number;
    status: string;
    participantCount: number;
  };
  onClick?: () => void;
}

const WorthCard = ({ account, onClick }: WorthCardProps) => {
  const { type, status, title, balance, participantCount, groupName } = account;
  const tone = VAULT_THEME[type];
  const canShowNftButton = canIssueNft(
    type,
    status as 'ACTIVE' | 'FROZEN' | 'CLOSED',
    account.progressRate,
  );
  const statusBadge = getVaultStatusBadge(
    type,
    status as 'ACTIVE' | 'FROZEN' | 'CLOSED',
    account.progressRate,
  );
  const isClosed = status === 'CLOSED';
  const progressMeta = getVaultProgressMeta(account);
  const showProgressBar = shouldShowProgressBar(type);

  return (
    <S.Card $isDisabled={isClosed} onClick={onClick}>
      <S.CardHeader>
        <S.BadgeGroup>
          <S.TypeBadge $bg={tone.bg} $color={tone.text}>
            {tone.label}
          </S.TypeBadge>
          <S.GroupBadge>{groupName}</S.GroupBadge>
        </S.BadgeGroup>
        {canShowNftButton ? (
          <S.NftActionButton
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onClick?.();
            }}
          >
            NFT 발급 가능
          </S.NftActionButton>
        ) : statusBadge ? (
          <S.StatusText $color={statusBadge.color}>{statusBadge.label}</S.StatusText>
        ) : null}
      </S.CardHeader>

      <S.CardTitle $isTerminated={isClosed}>{title}</S.CardTitle>

      <S.BalanceSection>
        <S.BalanceLabel>현재 잔액</S.BalanceLabel>
        <S.BalanceAmount>{formatCurrency(balance)}</S.BalanceAmount>
      </S.BalanceSection>

      {showProgressBar ? (
        <S.ProgressBarTrack>
          <S.ProgressBarFill $gradient={tone.gradient} $progress={account.progressRate} />
        </S.ProgressBarTrack>
      ) : null}

      <S.ProgressDetails>
        <S.DetailText $color={tone.text}>{progressMeta.left}</S.DetailText>
        <S.DetailText $color="#999999">{progressMeta.right}</S.DetailText>
      </S.ProgressDetails>

      <S.CardFooter>
        <S.AvatarGroup>
          <S.Avatar />
          <S.Avatar style={{ marginLeft: '-10px' }} />
          <S.AvatarCount>+{Math.max(participantCount - 2, 0)}</S.AvatarCount>
        </S.AvatarGroup>
        <S.ArrowIcon>{'>'}</S.ArrowIcon>
      </S.CardFooter>
    </S.Card>
  );
};

export default WorthCard;
