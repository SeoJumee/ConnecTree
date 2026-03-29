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
    nftIssued?: boolean;
    startDate: string;
    targetDate?: string;
    goalAmount?: number;
    status: string;
    participantCount: number;
  };
  isAdmin?: boolean;
  onClick?: () => void;
}

const WorthCard = ({ account, isAdmin = false, onClick }: WorthCardProps) => {
  const { type, status, title, balance, participantCount, groupName } = account;
  const tone = VAULT_THEME[type];
  const canShowNftButton =
    isAdmin &&
    canIssueNft(
      type,
      status as 'ACTIVE' | 'FROZEN' | 'CLOSED',
      account.progressRate,
      Boolean(account.nftIssued),
    );
  const statusBadge = getVaultStatusBadge(
    type,
    status as 'ACTIVE' | 'FROZEN' | 'CLOSED',
    account.progressRate,
    Boolean(account.nftIssued),
  );
  const displayStatusBadge =
    canShowNftButton || statusBadge?.label === 'NFT 발급 가능' ? null : statusBadge;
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
        ) : displayStatusBadge ? (
          <S.StatusText $color={displayStatusBadge.color}>{displayStatusBadge.label}</S.StatusText>
        ) : null}
      </S.CardHeader>

      <S.CardTitle $isTerminated={isClosed}>{title}</S.CardTitle>

      <S.BalanceSection>
        <S.BalanceLabel>현재 모금액</S.BalanceLabel>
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
