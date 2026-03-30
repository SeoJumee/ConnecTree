'use client';

import axios, { type AxiosError } from 'axios';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';

import { walletTransferService } from '@/services/wallet-transfer.service';
import type { ApiResponse } from '@/types/common';
import type { PersonalTransferSendPayload } from '@/types/vault';
import { VAULTS_QUERY_KEY } from './vault';

export const useSendPersonalTransferMutation = (vaultId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: PersonalTransferSendPayload) => walletTransferService.send(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VAULTS_QUERY_KEY });
      if (vaultId) {
        queryClient.invalidateQueries({ queryKey: [...VAULTS_QUERY_KEY, vaultId] });
        queryClient.invalidateQueries({ queryKey: [...VAULTS_QUERY_KEY, vaultId, 'transactions'] });
      }
      toast.success('입금 요청을 전송했습니다.');
    },
    onError: (error: AxiosError<ApiResponse<null>> | Error) => {
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data?.message || '입금 요청 전송에 실패했습니다.'
        : error.message;

      toast.error(errorMessage);
    },
  });
};
