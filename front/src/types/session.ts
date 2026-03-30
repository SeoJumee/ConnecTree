import type { Address, Hex } from 'viem';

export interface SessionKeyPair {
  sessionPrivateKey: Hex;
  sessionAddress: Address;
}

export interface RegisterSessionKeyPayload {
  password: string;
  durationHours?: number;
}

export interface RegisterSessionKeyRequest {
  password: string;
  session_key_address: Address;
  duration_hours?: number;
}

export interface RegisterSessionKeyResponse {
  user_op_hash: Hex;
}

export interface ApproveTransactionWithSessionKeyPayload {
  txId: string;
  userOpHash: Hex;
}

export interface ApproveTransactionWithSessionKeyRequest {
  signature: Hex;
}
