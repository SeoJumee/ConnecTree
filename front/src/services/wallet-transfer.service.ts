import api from '@/api/instance';
import type { ApiResponse } from '@/types/common';
import type {
  PersonalTransferSendPayload,
  PersonalTransferSendResponse,
  VaultTransferUserOpParams,
  VaultUserOperationData,
} from '@/types/vault';

export const walletTransferService = {
  async getUserOperation(params: VaultTransferUserOpParams) {
    const { data } = await api.get<ApiResponse<VaultUserOperationData>>(
      '/wallets/transfer/user-op/',
      {
        params,
      },
    );

    if (!data.data) {
      throw new Error(data.message || '입금 서명용 데이터를 불러오지 못했습니다.');
    }

    return data.data;
  },

  async send(payload: PersonalTransferSendPayload) {
    const { data } = await api.post<ApiResponse<PersonalTransferSendResponse>>(
      '/wallets/transfer/send/',
      payload,
    );

    if (!data.data) {
      throw new Error(data.message || '입금 요청 전송에 실패했습니다.');
    }

    return data.data;
  },
};
