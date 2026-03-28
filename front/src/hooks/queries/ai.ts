import { useQuery } from '@tanstack/react-query';

import { aiService } from '@/services/ai.service';

export const MONTHLY_AI_REPORT_QUERY_KEY = ['ai', 'reports', 'monthly'];

export const useMonthlyAiReportQuery = (enabled = true) =>
  useQuery({
    queryKey: MONTHLY_AI_REPORT_QUERY_KEY,
    queryFn: aiService.getMonthlyReport,
    enabled,
  });
