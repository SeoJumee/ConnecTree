import api from '@/api/instance';
import type { ApiResponse } from '@/types/common';
import type { WalletSigningMaterialResponse } from '@/types/wallet';

export const walletService = {
  async getSigningMaterial() {
    const { data } = await api.get<ApiResponse<WalletSigningMaterialResponse>>(
      '/wallets/me/signing-material/',
    );

    if (!data.data) {
      throw new Error(data.message || '서명 정보를 불러오지 못했습니다.');
    }

    return data.data;
  },
};
