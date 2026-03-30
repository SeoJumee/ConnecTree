import api from '@/api/instance';
import type { ApiResponse } from '@/types/common';
import type {
  ContentDetail,
  ContentDetailResponse,
  ContentListResponse,
  ContentPermission,
  ContentPermissionUpdatePayload,
  ContentReadLog,
  CreateContentPayload,
  MediaUploadResult,
  MerkleProofResponse,
  ToggleFavoriteResponse,
  UpcomingCapsule,
  UpdateContentPayload,
  ValueTokenResponse,
} from '@/types/content';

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

const normalizeContentDetail = (content: ContentDetailResponse): ContentDetail => ({
  id: content.id,
  type: content.type,
  title: content.title,
  author: {
    id: content.author?.id ?? '',
    nickname: content.author?.nickname ?? '알 수 없음',
  },
  visibility: content.visibility ?? 'PRIVATE',
  status: content.status ?? 'ACTIVE',
  connection_name: content.connection_name ?? null,
  is_favorited: content.is_favorited ?? false,
  created_at: content.created_at ?? new Date(0).toISOString(),
  body_md: content.body_md ?? null,
  cid: content.cid ?? null,
  merkle_root: content.merkle_root ?? null,
  onchain_sync_status: content.onchain_sync_status ?? 'PENDING',
  open_at: content.open_at ?? null,
  media: (content.media ?? []).map((item) => ({
    ...item,
    file_url: toAbsoluteUrl(item.file_url) ?? item.file_url,
  })),
  permissions: (content.permissions ?? []).map((permission) => ({
    user_id: permission.user_id,
    nickname: permission.nickname ?? undefined,
    role: permission.role,
  })),
  voice_url: toAbsoluteUrl(content.voice_url ?? null),
  has_tts: content.has_tts ?? false,
});

const normalizeContentListItem = (item: ContentListResponse['items'][number]) => ({
  ...item,
  thumbnail_url: toAbsoluteUrl(item.thumbnail_url ?? null),
});

export const contentService = {
  async list(params?: Record<string, string | number | boolean | undefined>) {
    const { data } = await api.get<ApiResponse<ContentListResponse>>('/contents/', {
      params,
    });

    if (!data.data) {
      throw new Error('Failed to fetch contents.');
    }

    return {
      ...data.data,
      items: data.data.items.map(normalizeContentListItem),
    };
  },

  async getById(id: string) {
    const { data } = await api.get<ApiResponse<ContentDetailResponse>>(`/contents/${id}/`);

    if (!data.data) {
      throw new Error('Failed to fetch content detail.');
    }

    return normalizeContentDetail(data.data);
  },

  async create(payload: CreateContentPayload) {
    const { data } = await api.post<ApiResponse<{ id: string } & Record<string, unknown>>>(
      '/contents/',
      payload,
    );

    if (!data.data) {
      throw new Error('Failed to create content.');
    }

    return data.data;
  },

  async update(id: string, payload: UpdateContentPayload) {
    const { data } = await api.patch<ApiResponse<Record<string, unknown>>>(
      `/contents/${id}/`,
      payload,
    );

    if (!data.data) {
      throw new Error('Failed to update content.');
    }

    return data.data;
  },

  async remove(id: string) {
    const { data } = await api.delete<ApiResponse<{ deleted: boolean }>>(`/contents/${id}/`);
    return data.data ?? { deleted: false };
  },

  async uploadMedia(id: string, files: File[], sortOrders?: number[]) {
    const formData = new FormData();

    files.forEach((file) => formData.append('files', file));
    sortOrders?.forEach((order) => formData.append('sort_order', String(order)));

    const { data } = await api.post<ApiResponse<MediaUploadResult[]>>(
      `/contents/${id}/media/`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );

    return (data.data ?? []).map((item) => ({
      ...item,
      file_url: toAbsoluteUrl(item.file_url) ?? item.file_url,
    }));
  },

  async removeMedia(id: string, mediaId: string) {
    const { data } = await api.delete<ApiResponse<{ deleted: boolean }>>(
      `/contents/${id}/media/${mediaId}/`,
    );
    return data.data ?? { deleted: false };
  },

  async getPermissions(id: string) {
    const { data } = await api.get<ApiResponse<ContentPermission[]>>(
      `/contents/${id}/permissions/`,
    );
    return data.data ?? [];
  },

  async upsertPermissions(id: string, permissions: Array<{ user_id: string; role: ContentPermission['role'] }>) {
    const { data } = await api.post<ApiResponse<ContentPermissionUpdatePayload[]>>(
      `/contents/${id}/permissions/`,
      {
        permissions: permissions.map((permission) => ({
          user_id: permission.user_id,
          role: permission.role,
          action: 'add',
        })),
      },
    );
    return data.data ?? [];
  },

  async removePermission(id: string, userId: string) {
    const { data } = await api.post<ApiResponse<ContentPermissionUpdatePayload[]>>(
      `/contents/${id}/permissions/`,
      {
        permissions: [
          {
            user_id: userId,
            action: 'remove',
          },
        ],
      },
    );
    return data.data ?? [];
  },

  async createReadLog(id: string) {
    const { data } = await api.post<ApiResponse<ContentReadLog>>(`/contents/${id}/read-logs/`);
    if (!data.data) {
      throw new Error('Failed to create read log.');
    }
    return data.data;
  },

  async listUpcomingCapsules(days = 30) {
    const { data } = await api.get<ApiResponse<UpcomingCapsule[]>>(
      '/contents/capsules/upcoming/',
      {
        params: { days },
      },
    );
    return data.data ?? [];
  },

  async requestNft(id: string) {
    const { data } = await api.post<ApiResponse<ValueTokenResponse>>(`/contents/${id}/nft/`);
    if (!data.data) {
      throw new Error('Failed to request NFT mint.');
    }
    return data.data;
  },

  async toggleFavorite(id: string) {
    const { data } = await api.post<ApiResponse<ToggleFavoriteResponse>>(
      `/contents/${id}/favorite/`,
    );
    if (!data.data) {
      throw new Error('Failed to toggle favorite.');
    }
    return data.data;
  },

  async getMerkleProof(id: string) {
    const { data } = await api.get<ApiResponse<MerkleProofResponse>>(
      `/contents/${id}/merkle-proof/`,
    );
    if (!data.data) {
      throw new Error('Failed to fetch merkle proof.');
    }
    return data.data;
  },

  async getTtsAudio(id: string): Promise<string> {
    const response = await api.post(`/contents/${id}/tts/`, null, {
      responseType: 'blob',
    });
    return URL.createObjectURL(response.data as Blob);
  },
};
