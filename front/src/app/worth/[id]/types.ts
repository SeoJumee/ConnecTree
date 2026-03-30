import type { ConnectionMember } from '@/types/connection';

export type WalletMember = {
  id: string;
  name: string;
  tag: string;
  isMe: boolean;
};

export type NftModalStep = 'form' | 'generating' | 'success' | null;

export type HistoryItem = {
  id: string | number;
  type: 'deposit' | 'withdraw';
  title: string;
  user: string;
  time: string;
  amount: string;
  status: 'pending' | 'complete';
  neededSign?: string;
  userOpHash?: string | null;
};

export type GroupMember = ConnectionMember;
