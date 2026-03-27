import api from '@/api/instance';
import type { ApiResponse } from '@/types/common';
import type {
  ConnectionCreatePayload,
  ConnectionListItem,
  ConnectionMembersResponse,
  ConnectionSearchUser,
} from '@/types/connection';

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

export const connectionService = {
  async list() {
    const { data } = await api.get<ApiResponse<ConnectionListItem[]>>('/connections/');
    return data.data ?? [];
  },

  async create(payload: ConnectionCreatePayload) {
    const { data } = await api.post<ApiResponse<ConnectionListItem>>('/connections/', payload);
    if (!data.data) {
      throw new Error('Failed to create connection.');
    }
    return data.data;
  },

  async getMembers(connectionId: string, page = 1, size = 50) {
    const { data } = await api.get<ApiResponse<ConnectionMembersResponse>>(
      `/connections/${connectionId}/members/`,
      {
        params: { page, size },
      },
    );
    return {
      total: data.data?.total ?? 0,
      items: (data.data?.items ?? []).map((item) => ({
        ...item,
        profile_image: toAbsoluteUrl(item.profile_image),
      })),
    };
  },

  async addMembers(
    connectionId: string,
    members: Array<{ user_id: string; role: 'MEMBER' | 'OBSERVER' }>,
  ) {
    const { data } = await api.post<ApiResponse<ConnectionMembersResponse['items']>>(
      `/connections/${connectionId}/members/`,
      { members },
    );
    return (data.data ?? []).map((item) => ({
      ...item,
      profile_image: toAbsoluteUrl(item.profile_image),
    }));
  },

  async searchUserById(query: string) {
    const { data } = await api.get<ApiResponse<ConnectionSearchUser[]>>('/users/', {
      params: { q: query },
    });
    return (data.data ?? []).map((item) => ({
      ...item,
      profile_image: toAbsoluteUrl(item.profile_image),
    }));
  },
};
