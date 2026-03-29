import type { VaultStatus, VaultType, WorthAccount } from '@/types/vault';

export const VAULT_THEME = {
  AMOUNT: {
    label: '금액형',
    text: '#6B46C1',
    bg: '#F3E8FF',
    gradient: 'linear-gradient(90deg, #AB00F5 0%, #3400AC 100%)',
  },
  DATE: {
    label: '날짜형',
    text: '#2F9E44',
    bg: '#ECFDF3',
    gradient: 'linear-gradient(90deg, #7BE495 0%, #3BB85A 100%)',
  },
  FREE: {
    label: '자유형',
    text: '#C77700',
    bg: '#FFF3D6',
    gradient: 'transparent',
  },
} as const;

export const formatCurrency = (amount: number): string => `₩ ${amount.toLocaleString('ko-KR')}`;

export const formatDotDate = (date: string): string => date.replace(/-/g, '.');

export const getDDay = (startDate: string): string => {
  const start = new Date(startDate);
  const today = new Date();
  const diffTime = today.getTime() - start.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  return diffDays >= 0 ? `D+${diffDays}` : `D${diffDays}`;
};

export const canIssueNft = (
  type: VaultType,
  status: VaultStatus,
  progressRate: number,
  nftIssued = false,
): boolean => type !== 'FREE' && status === 'ACTIVE' && progressRate >= 100 && !nftIssued;

export const getVaultStatusBadge = (
  type: VaultType,
  status: VaultStatus,
  progressRate: number,
  nftIssued = false,
) => {
  if (status === 'CLOSED') {
    return {
      label: '해지 완료',
      color: '#A0AEC0',
    };
  }

  if (nftIssued) {
    return {
      label: 'NFT 발급 완료',
      color: '#64748B',
    };
  }

  if (canIssueNft(type, status, progressRate, nftIssued)) {
    return {
      label: 'NFT 발급 가능',
      color: '#C2410C',
    };
  }

  return null;
};

export const shouldShowProgressBar = (type: VaultType) => type !== 'FREE';

export const getVaultProgressMeta = (
  account: Pick<WorthAccount, 'type' | 'progressRate' | 'goalAmount' | 'targetDate' | 'startDate'>,
) => {
  if (account.type === 'FREE') {
    return {
      left: getDDay(account.startDate),
      right: `시작일 ${formatDotDate(account.startDate)}.`,
    };
  }

  if (account.type === 'DATE') {
    return {
      left: `${Math.round(account.progressRate)}% 달성`,
      right: account.targetDate ? `목표일 ${formatDotDate(account.targetDate)}.` : '',
    };
  }

  return {
    left: `${Math.round(account.progressRate)}% 달성`,
    right: account.goalAmount ? `목표 ${formatCurrency(account.goalAmount)}` : '',
  };
};
