import api from '@/api/instance';
import type { MonthlyAiReport } from '@/app/profile/types';
import type {
  AiOpeningGeneratePayload,
  AiOpeningGenerateResponse,
  AiWritingSessionResponse,
  NftGeneratePayload,
  NftGenerateResponse,
  NftMintPayload,
  NftMintResponse,
  NftSummaryResponse,
} from '@/types/ai';
import type { ApiResponse } from '@/types/common';

const isWrappedResponse = <T>(value: T | ApiResponse<T>): value is ApiResponse<T> =>
  typeof value === 'object' && value !== null && 'status' in value;

const toAbsoluteUrl = (value: string | null) => {
  if (!value) {
    return value;
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!baseUrl) {
    return value;
  }

  return new URL(value, `${baseUrl}/`).toString();
};

export const aiService = {
  async createWritingSession() {
    const { data } = await api.post<AiWritingSessionResponse | ApiResponse<AiWritingSessionResponse>>(
      '/ai/sessions/',
    );

    const payload = isWrappedResponse(data) ? data.data : data;

    if (!payload) {
      throw new Error('AI 글쓰기 세션을 생성하지 못했습니다.');
    }

    return payload;
  },

  async generateOpening(payload: AiOpeningGeneratePayload) {
    const { data } = await api.post<
      AiOpeningGenerateResponse | ApiResponse<AiOpeningGenerateResponse>
    >(`/ai/sessions/${payload.sessionId}/generate-opening/`, {
      answers: payload.answers,
    });

    const responsePayload = isWrappedResponse(data) ? data.data : data;

    if (!responsePayload) {
      throw new Error('AI 오프닝 문장을 생성하지 못했습니다.');
    }

    return responsePayload;
  },

  async getMonthlyReport() {
    const { data } = await api.get<MonthlyAiReport | ApiResponse<MonthlyAiReport>>(
      '/ai/reports/monthly/',
    );

    const payload = isWrappedResponse(data) ? data.data : data;

    if (!payload) {
      throw new Error('?붽컙 AI 由ы룷?몃? 遺덈윭?ㅼ? 紐삵뻽?듬땲??');
    }

    return payload;
  },

  async generateNftCandidate(payload: NftGeneratePayload) {
    const formData = new FormData();
    formData.append('vault_id', payload.vault_id);
    formData.append('photo', payload.photo);

    if (payload.description?.trim()) {
      formData.append('description', payload.description.trim());
    }

    const { data } = await api.post<ApiResponse<NftGenerateResponse>>(
      '/contents/nft/generate/',
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );

    if (!data.data) {
      throw new Error(data.message || 'NFT 후보 생성에 실패했습니다.');
    }

    return {
      ...data.data,
      ai_image_url: toAbsoluteUrl(data.data.ai_image_url) ?? data.data.ai_image_url,
    };
  },

  async mintNft(payload: NftMintPayload) {
    const { data } = await api.post<ApiResponse<NftMintResponse>>('/contents/nft/mint/', payload);

    if (!data.data) {
      throw new Error(data.message || 'NFT 민팅에 실패했습니다.');
    }

    return data.data;
  },

  async generateNftSummary(valueTokenId: string) {
    const { data } = await api.post<NftSummaryResponse | ApiResponse<NftSummaryResponse>>(
      `/ai/nft-summary/${valueTokenId}/`,
    );

    const payload = isWrappedResponse(data) ? data.data : data;

    if (!payload) {
      throw new Error('NFT AI 요약 생성에 실패했습니다.');
    }

    return payload;
  },
};
