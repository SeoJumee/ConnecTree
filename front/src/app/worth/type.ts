export type WalletType = 'AMOUNT' | 'DATE' | 'FREE';
export type AccountStatus = 'NFT_AVAILABLE' | 'NFT_ISSUED' | 'TERMINATED' | 'IN_PROGRESS';

export interface AccountData {
  id: number;
  type: WalletType;
  groupName: string;
  title: string;
  balance: number;
  goalAmount?: number;
  targetDate?: string;
  startDate: string;
  status: AccountStatus;
  progressRate: number;
  participantCount: number;
}
