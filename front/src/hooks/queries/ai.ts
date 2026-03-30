import axios, { type AxiosError } from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';

import { aiService } from '@/services/ai.service';
import type {
  AiOpeningGeneratePayload,
  NftGeneratePayload,
  NftMintPayload,
} from '@/types/ai';
import type { ApiResponse } from '@/types/common';

export const MONTHLY_AI_REPORT_QUERY_KEY = ['ai', 'reports', 'monthly'];

export const useMonthlyAiReportQuery = (enabled = true) =>
  useQuery({
    queryKey: MONTHLY_AI_REPORT_QUERY_KEY,
    queryFn: aiService.getMonthlyReport,
    enabled,
  });

export const useCreateAiWritingSessionMutation = () =>
  useMutation({
    mutationFn: aiService.createWritingSession,
  });

export const useGenerateAiOpeningMutation = () =>
  useMutation({
    mutationFn: (payload: AiOpeningGeneratePayload) => aiService.generateOpening(payload),
  });

export const useGenerateNftCandidateMutation = () =>
  useMutation({
    mutationFn: (payload: NftGeneratePayload) => aiService.generateNftCandidate(payload),
    onError: (error: AxiosError<ApiResponse<null>> | Error) => {
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data?.message || 'NFT 후보 생성에 실패했습니다.'
        : error.message;

      toast.error(errorMessage);
    },
  });

export const useMintNftMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: NftMintPayload) => aiService.mintNft(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contents'] });
      queryClient.invalidateQueries({ queryKey: ['vaults'] });
    },
    onError: (error: AxiosError<ApiResponse<null>> | Error) => {
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data?.message || 'NFT 민팅에 실패했습니다.'
        : error.message;

      toast.error(errorMessage);
    },
  });
};

export const useGenerateNftSummaryMutation = () =>
  useMutation({
    mutationFn: (valueTokenId: string) => aiService.generateNftSummary(valueTokenId),
    onError: (error: AxiosError<ApiResponse<null>> | Error) => {
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data?.message || 'NFT 요약 생성에 실패했습니다.'
        : error.message;

      toast.error(errorMessage);
    },
  });
