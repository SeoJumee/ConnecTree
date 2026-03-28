import type { HistoryItem, WalletMember } from './types';

export const fallbackMembers: WalletMember[] = [
  { id: 'me', name: '나', tag: 'ADMIN', isMe: true },
];

export const historyData: HistoryItem[] = [];

export const INITIAL_NFT_DESCRIPTION = '';
