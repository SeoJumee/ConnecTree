import api from '@/api/instance';
import type { ApiResponse } from '@/types/common';
import type {
  ConnectionListItem,
  ConnectionMembersResponse,
} from '@/types/connection';

export const connectionService = {
  async list() {
    const { data } = await api.get<ApiResponse<ConnectionListItem[]>>('/connections');
    return data.data ?? [];
  },

  async getMembers(connectionId: string, page = 1, size = 50) {
    const { data } = await api.get<ApiResponse<ConnectionMembersResponse>>(
      `/connections/${connectionId}/members`,
      {
        params: { page, size },
      },
    );
    return data.data ?? { total: 0, items: [] };
  },
};
