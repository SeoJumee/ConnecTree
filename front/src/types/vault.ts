export type VaultType = 'AMOUNT' | 'DATE' | 'FREE';
export type VaultStatus = 'ACTIVE' | 'FROZEN' | 'CLOSED';
export type TransactionType = 'INCOME' | 'EXPENSE' | 'TERMINATE';
export type TransactionStatus = 'PENDING' | 'READY' | 'RELAYING' | 'SUCCESS' | 'FAILED';

export interface VaultCreatePayload {
  connection_id: string;
  vault_name: string;
  member_ids: string[];
  threshold: number;
  target_date?: string | null;
  target_amount?: string | number | null;
}

export interface VaultStatusUpdatePayload {
  status: VaultStatus;
}

export interface VaultListFilterParams {
  connection_id?: string;
  sort?: 'newest' | 'oldest';
}

export interface VaultListMemberResponse {
  id: string;
  user: string;
  username: string;
  nickname: string;
  role: 'ADMIN' | 'MEMBER';
  joined_at: string;
}

export interface VaultResponse {
  id: string;
  groupName: string;
  title: string;
  balance: number;
  goalAmount?: number | null;
  targetDate?: string | null;
  startDate: string;
  status: VaultStatus;
  progressRate: number;
  participantCount: number;
  nftIssued?: boolean;
  vaultType?: string | null;
  threshold: number;
  vault_address?: string;
  members?: VaultListMemberResponse[];
}

export interface VaultDetailResponse extends VaultResponse {
  vault_address: string;
  members: VaultListMemberResponse[];
}

export interface TransactionApprovalResponse {
  id: string;
  member: string;
  member_username: string;
  signature: string;
  is_approved: boolean;
  comment?: string | null;
  created_at: string;
}

export interface VaultTransactionResponse {
  id: string;
  to_address: string;
  amount: string | number;
  nonce: number;
  type: TransactionType;
  status: TransactionStatus;
  tx_hash?: string | null;
  description: string;
  created_at: string;
  proposer: string;
  approvals: TransactionApprovalResponse[];
  user_op_hash?: string | null;
  user_op_data?: {
    userOpHash?: string | null;
    hash?: string | null;
  } | null;
}

export interface VaultUserOperationData {
  sender: `0x${string}`;
  nonce: `0x${string}`;
  initCode: `0x${string}`;
  callData: `0x${string}`;
  maxFeePerGas: `0x${string}`;
  maxPriorityFeePerGas: `0x${string}`;
  callGasLimit: `0x${string}`;
  verificationGasLimit: `0x${string}`;
  preVerificationGas: `0x${string}`;
  paymasterAndData: `0x${string}`;
  signature: `0x${string}`;
  userOpHash: `0x${string}`;
  is_deployed: boolean;
}

export interface VaultSignedUserOperationData extends VaultUserOperationData {
  signature: `0x${string}`;
}

export interface VaultTransferUserOpParams {
  to_address: string;
  amount: string | number;
}

export interface VaultTransferProposePayload extends VaultTransferUserOpParams {
  description?: string;
  user_op_data: VaultSignedUserOperationData;
}

export interface VaultTransactionApprovePayload {
  signature: `0x${string}`;
}

export interface PersonalTransferSendPayload {
  to_address: string;
  amount: string | number;
  user_op_data: VaultSignedUserOperationData;
}

export interface PersonalTransferSendResponse {
  tx_id: string;
}

export interface WorthAccount {
  id: string;
  type: VaultType;
  groupName: string;
  title: string;
  balance: number;
  progressRate: number;
  nftIssued: boolean;
  goalAmount?: number;
  targetDate?: string;
  startDate: string;
  status: VaultStatus;
  participantCount: number;
  threshold: number;
  vaultAddress?: string;
}

export interface WorthTransactionItem {
  id: string;
  type: 'deposit' | 'withdraw';
  title: string;
  user: string;
  time: string;
  amount: string;
  status: 'pending' | 'complete';
  neededSign?: string;
  createdAt: string;
  userOpHash?: string | null;
}

export const normalizeVaultType = (vault: VaultResponse | VaultDetailResponse): VaultType => {
  if (vault.goalAmount && Number(vault.goalAmount) > 0) {
    return 'AMOUNT';
  }

  if (vault.targetDate) {
    return 'DATE';
  }

  return 'FREE';
};

export const mapVaultToWorthAccount = (vault: VaultResponse | VaultDetailResponse): WorthAccount => ({
  id: vault.id,
  type: normalizeVaultType(vault),
  groupName: vault.groupName,
  title: vault.title,
  balance: Number(vault.balance ?? 0),
  progressRate: Number(vault.progressRate ?? 0),
  nftIssued: Boolean(vault.nftIssued),
  goalAmount: vault.goalAmount ? Number(vault.goalAmount) : undefined,
  targetDate: vault.targetDate ?? undefined,
  startDate: vault.startDate,
  status: vault.status,
  participantCount: Number(vault.participantCount ?? 0),
  threshold: Number(vault.threshold ?? 0),
  vaultAddress: vault.vault_address,
});

const formatRelativeDate = (isoDate: string) => {
  const createdAt = new Date(isoDate);
  const now = new Date();
  const diffMs = now.getTime() - createdAt.getTime();
  const diffMinutes = Math.max(0, Math.floor(diffMs / (1000 * 60)));

  if (diffMinutes < 1) {
    return '방금 전';
  }

  if (diffMinutes < 60) {
    return `${diffMinutes}분 전`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}시간 전`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return `${diffDays}일 전`;
  }

  return createdAt.toISOString().slice(0, 10).replace(/-/g, '.');
};

export const mapTransactionToWorthItem = (
  transaction: VaultTransactionResponse,
  threshold: number,
): WorthTransactionItem => {
  const isDeposit = transaction.type === 'INCOME';
  const approvalCount = transaction.approvals.filter((approval) => approval.is_approved).length;
  const numericAmount = Number(transaction.amount ?? 0);
  const formattedAmount = `${isDeposit ? '+' : '-'}\u20A9 ${Math.abs(numericAmount).toLocaleString()}`;

  return {
    id: transaction.id,
    type: isDeposit ? 'deposit' : 'withdraw',
    title: transaction.description?.trim() || (isDeposit ? '입금 내역' : '출금 요청'),
    user: transaction.proposer,
    time: formatRelativeDate(transaction.created_at),
    amount: formattedAmount,
    status: transaction.status === 'PENDING' ? 'pending' : 'complete',
    neededSign: transaction.status === 'PENDING' ? `(${approvalCount}/${threshold})` : undefined,
    createdAt: transaction.created_at,
    userOpHash:
      transaction.user_op_hash ?? transaction.user_op_data?.userOpHash ?? transaction.user_op_data?.hash,
  };
};
