'use client';

import api from '@/api/instance';
import { useSessionKeyStore } from '@/stores/session-key.store';
import type { ApiResponse } from '@/types/common';
import type {
  ApproveTransactionWithSessionKeyPayload,
  ApproveTransactionWithSessionKeyRequest,
  RegisterSessionKeyPayload,
  RegisterSessionKeyRequest,
  RegisterSessionKeyResponse,
  SessionKeyPair,
} from '@/types/session';
import type { Address, Hex } from 'viem';
import { generatePrivateKey, privateKeyToAccount, signMessage } from 'viem/accounts';

const createEphemeralSessionKeyPair = (): SessionKeyPair => {
  // 세션 키는 브라우저 메모리에만 보관할 임시 키이므로 매번 새로 생성합니다.
  const sessionPrivateKey = generatePrivateKey();
  const sessionAccount = privateKeyToAccount(sessionPrivateKey);

  return {
    sessionPrivateKey,
    sessionAddress: sessionAccount.address,
  };
};

const getRequiredSessionPrivateKey = (): Hex => {
  const sessionPrivateKey = useSessionKeyStore.getState().sessionPrivateKey;

  if (!sessionPrivateKey) {
    throw new Error('세션이 만료되었습니다. 다시 로그인해 주세요.');
  }

  return sessionPrivateKey;
};

const signUserOperationHash = async (userOpHash: Hex): Promise<Hex> => {
  const sessionPrivateKey = getRequiredSessionPrivateKey();

  // 스토어에는 private key 원문만 보관하고, 실제 서명 시점에만 계정을 복원합니다.
  const sessionAccount = privateKeyToAccount(sessionPrivateKey);

  // raw hex를 그대로 넣어 UserOperation 해시 자체에 대해 EIP-191 개인 서명을 수행합니다.
  const signature = await signMessage({
    privateKey: sessionPrivateKey,
    message: { raw: userOpHash },
  });

  // 계정 복원은 개인키가 정상인지 검증하는 역할도 겸합니다.
  if (!sessionAccount.address) {
    throw new Error('세션 키 계정을 복원하지 못했습니다.');
  }

  return signature;
};

export const sessionService = {
  createEphemeralSessionKeyPair,

  async registerSessionKey({
    password,
    durationHours = 1,
  }: RegisterSessionKeyPayload): Promise<RegisterSessionKeyResponse> {
    const { sessionPrivateKey, sessionAddress } = createEphemeralSessionKeyPair();

    const payload: RegisterSessionKeyRequest = {
      password,
      session_key_address: sessionAddress,
      duration_hours: durationHours,
    };

    // 현재 백엔드는 /wallets/authorize/ 엔드포인트를 제공하므로 실제 서버 스펙에 맞춰 호출합니다.
    const { data } = await api.post<ApiResponse<RegisterSessionKeyResponse>>(
      '/wallets/authorize/',
      payload,
    );

    if (!data.data) {
      throw new Error(data.message || '세션 키 등록에 실패했습니다.');
    }

    // 서버에는 주소만 보내고, 개인키는 성공 이후에도 브라우저 메모리에만 저장합니다.
    useSessionKeyStore.getState().setSessionKey({
      sessionPrivateKey,
      sessionAddress,
    });

    return data.data;
  },

  async approveTransactionWithSessionKey({
    txId,
    userOpHash,
  }: ApproveTransactionWithSessionKeyPayload) {
    const signature = await signUserOperationHash(userOpHash);

    const payload: ApproveTransactionWithSessionKeyRequest = {
      signature,
    };

    const { data } = await api.post<ApiResponse<unknown>>(
      `/vaults/transactions/${txId}/approve/`,
      payload,
    );

    if (data.status !== 'success') {
      throw new Error(data.message || '트랜잭션 승인에 실패했습니다.');
    }

    return data.data;
  },

  async signUserOperationHash(userOpHash: Hex): Promise<Hex> {
    return signUserOperationHash(userOpHash);
  },

  clearSessionKey() {
    useSessionKeyStore.getState().clearSessionKey();
  },

  getSessionAddress(): Address | null {
    return useSessionKeyStore.getState().sessionAddress;
  },
};
