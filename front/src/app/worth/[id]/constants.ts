import type { HistoryItem, WalletMember } from './types';

export const fallbackMembers: WalletMember[] = [
  { id: 'me', name: '서주미', tag: '나', isMe: true },
  { id: 'm1', name: '김민수', tag: '가족', isMe: false },
  { id: 'm2', name: '이서연', tag: '친구', isMe: false },
  { id: 'm3', name: '박하영', tag: '가족', isMe: false },
];

export const historyData: HistoryItem[] = [
  {
    id: 1,
    type: 'withdraw',
    title: '숙소 예약금',
    user: '김민수',
    time: '방금 전',
    amount: '-50,000원',
    status: 'pending',
    neededSign: '(1/2)',
  },
  {
    id: 2,
    type: 'deposit',
    title: '3월 회비',
    user: '서주미',
    time: '방금 전',
    amount: '+50,000원',
    status: 'complete',
  },
  {
    id: 3,
    type: 'withdraw',
    title: '에어비앤비 예약',
    user: '박하영',
    time: '1일 전',
    amount: '-150,000원',
    status: 'complete',
  },
  {
    id: 4,
    type: 'deposit',
    title: '번개 모임비',
    user: '이서연',
    time: '2일 전',
    amount: '+100,000원',
    status: 'complete',
  },
];

export const INITIAL_NFT_DESCRIPTION =
  '우리 가족의 첫 여행을 기념하는 가치 증표예요. 함께 만든 추억과 마음을 오래오래 간직해볼게요.';
