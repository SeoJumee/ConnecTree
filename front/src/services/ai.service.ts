import api from '@/api/instance';
import type { MonthlyAiReport } from '@/app/profile/types';
import type { ApiResponse } from '@/types/common';

const isWrappedResponse = (
  value: MonthlyAiReport | ApiResponse<MonthlyAiReport>,
): value is ApiResponse<MonthlyAiReport> =>
  typeof value === 'object' && value !== null && 'status' in value;

export const aiService = {
  async getMonthlyReport() {
    const { data } = await api.get<MonthlyAiReport | ApiResponse<MonthlyAiReport>>(
      '/ai/reports/monthly/',
    );

    const payload = isWrappedResponse(data) ? data.data : data;

    if (!payload) {
      throw new Error('월간 AI 리포트를 불러오지 못했습니다.');
    }

    return payload;
  },
};
