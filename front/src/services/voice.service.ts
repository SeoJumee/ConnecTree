import api from '@/api/instance';
import type { ApiResponse } from '@/types/common';
import type {
  AvailableVoiceModel,
  GenerateTtsPayload,
  MyVoiceModel,
  VoiceAsset,
} from '@/types/voice';

const toAbsoluteUrl = (value: string | null) => {
  if (!value) {
    return null;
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

const normalizeAvailableVoiceModel = (model: AvailableVoiceModel): AvailableVoiceModel => ({
  ...model,
  owner_profile_image: toAbsoluteUrl(model.owner_profile_image),
});

const normalizeVoiceAsset = (asset: VoiceAsset): VoiceAsset => ({
  ...asset,
  voice_url: toAbsoluteUrl(asset.voice_url) ?? asset.voice_url,
});

export const voiceService = {
  async getMyVoiceModel() {
    const { data } = await api.get<ApiResponse<MyVoiceModel>>('/voices/my-model/');
    return data.data ?? null;
  },

  async listAvailableModels() {
    const { data } = await api.get<ApiResponse<AvailableVoiceModel[]>>(
      '/voices/available-models/',
    );
    return (data.data ?? []).map(normalizeAvailableVoiceModel);
  },

  async generateTts(payload: GenerateTtsPayload) {
    const { data } = await api.post<ApiResponse<VoiceAsset>>('/voices/tts/', payload);

    if (!data.data) {
      throw new Error('Failed to generate TTS asset.');
    }

    return normalizeVoiceAsset(data.data);
  },
};
