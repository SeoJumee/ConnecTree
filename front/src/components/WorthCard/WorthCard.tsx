'use client';

import React from 'react';
import * as S from './WorthCard.style';
import { formatCurrency, getDDay, STATUS_MAP, TYPE_NAME_MAP } from '@/utils/wallet';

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
  const {
    type,
    status,
    title,
    balance,
    progressRate,
    startDate,
    targetDate,
    goalAmount,
    participantCount,
    groupName,
  } = account;

  const isFreeType = type === 'FREE';
  const isTerminated = status === 'TERMINATED';
  const leftDetail = isFreeType ? getDDay(startDate) : `${progressRate}% 달성`;

  const rightDetail = () => {
    if (type === 'AMOUNT' && goalAmount) return `목표 ${formatCurrency(goalAmount)}`;
    if (type === 'DATE' && targetDate) return `목표일: ${targetDate.replace(/-/g, '.')}.`;
    if (isFreeType) return `시작일: ${startDate.replace(/-/g, '.')}.`;
    return '';
  };

  const currentStatus = STATUS_MAP[status as keyof typeof STATUS_MAP];
  const displayType = TYPE_NAME_MAP[type];

  return (
    <S.Card $isDisabled={isTerminated} onClick={onClick}>
      <S.CardHeader>
        <S.BadgeGroup>
          <S.TypeBadge $type={displayType}>{displayType}</S.TypeBadge>
          <S.GroupBadge>{groupName}</S.GroupBadge>
        </S.BadgeGroup>
        {currentStatus?.label && (
          <S.StatusText $color={currentStatus.color}>{currentStatus.label}</S.StatusText>
        )}
      </S.CardHeader>

      <S.CardTitle $isTerminated={isTerminated}>{title}</S.CardTitle>

      <S.BalanceSection>
        <S.BalanceLabel>현재 잔액</S.BalanceLabel>
        <S.BalanceAmount>{formatCurrency(balance)}</S.BalanceAmount>
      </S.BalanceSection>

      {!isFreeType && (
        <S.ProgressBarTrack>
          <S.ProgressBarFill $type={displayType as '금액형' | '날짜형'} $progress={progressRate} />
        </S.ProgressBarTrack>
      )}

      <S.ProgressDetails>
        <S.DetailText $type={displayType}>{leftDetail}</S.DetailText>
        <S.DetailText $type="자유형" style={{ color: '#999' }}>
          {rightDetail()}
        </S.DetailText>
      </S.ProgressDetails>

      <S.CardFooter>
        <S.AvatarGroup>
          <S.Avatar />
          <S.Avatar style={{ marginLeft: '-10px' }} />
          <S.AvatarCount>+{participantCount - 2}</S.AvatarCount>
        </S.AvatarGroup>
        <S.ArrowIcon>{'>'}</S.ArrowIcon>
      </S.CardFooter>
    </S.Card>
  );
};

export default WorthCard;
