import api from '@/api/instance';
import type { ApiResponse } from '@/types/common';
import type {
  AvailableVoiceModel,
  GenerateTtsPayload,
  MyVoiceModel,
  TrainVoiceResponse,
  VoiceAsset,
  VoicePermissionPayload,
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

  async trainVoice(files: File[]) {
    const formData = new FormData();

    files.forEach((file) => formData.append('files', file));

    const attachedFiles = formData.getAll('files');

    if (typeof window !== 'undefined') {
      console.log(
        '[voices/train] files',
        files.map((file, index) => ({
          index,
          name: file.name,
          type: file.type,
          size: file.size,
        })),
      );
      console.log(
        '[voices/train] formData files',
        attachedFiles.map((file, index) => {
          if (file instanceof File) {
            return {
              index,
              name: file.name,
              type: file.type,
              size: file.size,
            };
          }

          return {
            index,
            value: String(file),
          };
        }),
      );
    }

    if (attachedFiles.length !== files.length) {
      throw new Error('Failed to attach recorded voice files.');
    }

    const { data } = await api.post<ApiResponse<TrainVoiceResponse>>('/voices/train/', formData, {
      headers: {
        'Content-Type': undefined,
      },
    });

    if (!data.data) {
      throw new Error('Failed to start voice training.');
    }

    if (data.data.status === 'FAILED') {
      throw new Error('음성 프로필 준비에 실패했습니다. 녹음 파일을 다시 확인한 뒤 다시 시도해 주세요.');
    }

    return data.data;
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

  async grantPermission(payload: VoicePermissionPayload) {
    await api.post<ApiResponse<null>>('/voices/my-model/permissions/', payload);
  },

  async revokePermission(userId: string) {
    await api.delete<ApiResponse<null>>(`/voices/my-model/permissions/${userId}/`);
  },
};
