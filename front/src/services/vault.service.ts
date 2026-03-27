import api from '@/api/instance';
import type { ApiResponse } from '@/types/common';
import type { Vault, VaultCreatePayload } from '@/types/vault';

const validateVaultCreatePayload = (payload: VaultCreatePayload) => {
  const hasTargetDate = Boolean(payload.target_date);
  const hasTargetAmount =
    payload.target_amount !== undefined &&
    payload.target_amount !== null &&
    `${payload.target_amount}`.trim() !== '';

  if (hasTargetDate && hasTargetAmount) {
    throw new Error(
      '목표 금액(target_amount)과 목표 날짜(target_date)를 동시에 설정할 수 없습니다.',
    );
  }

  if (payload.threshold < 1) {
    throw new Error('정족수(threshold)는 1 이상이어야 합니다.');
  }

  if (payload.threshold > payload.member_ids.length) {
    throw new Error('정족수는 멤버 수보다 클 수 없습니다.');
  }
};

export const vaultService = {
  async create(payload: VaultCreatePayload) {
    validateVaultCreatePayload(payload);

    const { data } = await api.post<ApiResponse<Vault>>('/vaults/', payload);

    if (!data.data) {
      throw new Error(data.message || '금고 생성에 실패했습니다.');
    }

    return data.data;
  },
};
