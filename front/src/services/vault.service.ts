import api from '@/api/instance';
import type { ApiResponse } from '@/types/common';
import type {
  VaultCreatePayload,
  VaultDetailResponse,
  VaultListFilterParams,
  VaultResponse,
  VaultStatusUpdatePayload,
  VaultTransactionApprovePayload,
  VaultTransferProposePayload,
  VaultTransferUserOpParams,
  VaultTransactionResponse,
  VaultUserOperationData,
} from '@/types/vault';

const validateVaultCreatePayload = (payload: VaultCreatePayload) => {
  const hasTargetDate = Boolean(payload.target_date);
  const hasTargetAmount =
    payload.target_amount !== undefined &&
    payload.target_amount !== null &&
    `${payload.target_amount}`.trim() !== '';

  if (hasTargetDate && hasTargetAmount) {
    throw new Error('목표 금액과 목표 날짜는 동시에 설정할 수 없습니다.');
  }

  if (payload.threshold < 1) {
    throw new Error('최소 승인 수는 1 이상이어야 합니다.');
  }

  if (payload.threshold > payload.member_ids.length) {
    throw new Error('최소 승인 수는 참여 멤버 수를 초과할 수 없습니다.');
  }
};

export const vaultService = {
  async list() {
    const { data } = await api.get<ApiResponse<VaultResponse[]>>('/vaults/');
    return data.data ?? [];
  },

  async listFiltered(params: VaultListFilterParams) {
    const { data } = await api.get<ApiResponse<VaultResponse[]>>('/vaults/filter/', {
      params,
    });

    return data.data ?? [];
  },

  async getById(vaultId: string) {
    const { data } = await api.get<ApiResponse<VaultDetailResponse>>(`/vaults/${vaultId}/`);

    if (!data.data) {
      throw new Error(data.message || '금고 상세 정보를 불러오지 못했습니다.');
    }

    return data.data;
  },

  async listTransactions(vaultId: string) {
    const { data } = await api.get<ApiResponse<VaultTransactionResponse[]>>(
      `/vaults/${vaultId}/transactions/`,
    );
    return data.data ?? [];
  },

  async getTransferUserOperation(vaultId: string, params: VaultTransferUserOpParams) {
    const { data } = await api.get<ApiResponse<VaultUserOperationData>>(
      `/vaults/${vaultId}/user-op/`,
      {
        params,
      },
    );

    if (!data.data) {
      throw new Error(data.message || '송금 서명용 데이터를 불러오지 못했습니다.');
    }

    return data.data;
  },

  async proposeTransfer(vaultId: string, payload: VaultTransferProposePayload) {
    const { data } = await api.post<ApiResponse<VaultTransactionResponse>>(
      `/vaults/${vaultId}/propose/`,
      payload,
    );

    if (!data.data) {
      throw new Error(data.message || '출금 요청 등록에 실패했습니다.');
    }

    return data.data;
  },

  async approveTransaction(txId: string, payload: VaultTransactionApprovePayload) {
    const { data } = await api.post<ApiResponse<VaultTransactionResponse>>(
      `/vaults/transactions/${txId}/approve/`,
      payload,
    );

    if (!data.data) {
      throw new Error(data.message || '거래 승인에 실패했습니다.');
    }

    return data.data;
  },

  async create(payload: VaultCreatePayload) {
    validateVaultCreatePayload(payload);

    const { data } = await api.post<ApiResponse<VaultResponse>>('/vaults/', payload);

    if (!data.data) {
      throw new Error(data.message || '금고 생성에 실패했습니다.');
    }

    return data.data;
  },

  async updateStatus(vaultId: string, payload: VaultStatusUpdatePayload) {
    const { data } = await api.patch<ApiResponse<string>>(`/vaults/${vaultId}/`, payload);

    if (data.status !== 'success') {
      throw new Error(data.message || '금고 상태 변경에 실패했습니다.');
    }

    return data.data ?? data.message;
  },

  async updateName(vaultId: string, vault_name: string) {
    const { data } = await api.patch<ApiResponse<VaultResponse>>(`/vaults/${vaultId}/`, {
      vault_name,
    });

    if (!data.data) {
      throw new Error(data.message || '금고 이름 변경에 실패했습니다.');
    }

    return data.data;
  },

  async updateThreshold(vaultId: string, threshold: number) {
    const { data } = await api.patch<ApiResponse<VaultResponse>>(`/vaults/${vaultId}/`, {
      threshold,
    });

    if (!data.data) {
      throw new Error(data.message || '최소 승인 수 변경에 실패했습니다.');
    }

    return data.data;
  },

  async addMember(vaultId: string, user_ids: string[]) {
    const { data } = await api.post<ApiResponse<VaultResponse>>(`/vaults/${vaultId}/`, {
      user_ids,
    });

    if (!data.data) {
      throw new Error(data.message || '멤버 추가에 실패했습니다.');
    }

    return data.data;
  },

  async removeMember(vaultId: string, user_id: string) {
    const { data } = await api.delete<ApiResponse<VaultResponse>>(`/vaults/${vaultId}/`, {
      data: { user_id },
    });

    if (!data.data) {
      throw new Error(data.message || '멤버 제거에 실패했습니다.');
    }

    return data.data;
  },
};
