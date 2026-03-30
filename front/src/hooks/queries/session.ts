'use client';

import axios, { type AxiosError } from 'axios';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';

import { sessionService } from '@/services/session.service';
import { useSessionKeyStore } from '@/stores/session-key.store';
import type { ApiResponse } from '@/types/common';
import type {
  ApproveTransactionWithSessionKeyPayload,
  RegisterSessionKeyPayload,
} from '@/types/session';
import { getErrorMessage } from '@/utils/error';
import { VAULTS_QUERY_KEY } from './vault';

export const SESSION_KEY_QUERY_KEY = ['session-key'];

export const useRegisterSessionKeyMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: RegisterSessionKeyPayload) => sessionService.registerSessionKey(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SESSION_KEY_QUERY_KEY });
      toast.success('세션 키를 등록했습니다.');
    },
    onError: (error: AxiosError<ApiResponse<null>> | Error) => {
      const errorMessage = axios.isAxiosError(error)
        ? getErrorMessage(error, '세션 키 등록에 실패했습니다.')
        : error.message;

      useSessionKeyStore.getState().clearSessionKey();
      toast.error(errorMessage);
    },
  });
};

export const useApproveTransactionWithSessionKeyMutation = (vaultId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ApproveTransactionWithSessionKeyPayload) =>
      sessionService.approveTransactionWithSessionKey(payload),
    onSuccess: () => {
      if (vaultId) {
        queryClient.invalidateQueries({ queryKey: [...VAULTS_QUERY_KEY, vaultId, 'transactions'] });
      }
      toast.success('세션 키로 트랜잭션 승인을 완료했습니다.');
    },
    onError: (error: AxiosError<ApiResponse<null>> | Error) => {
      const errorMessage = axios.isAxiosError(error)
        ? getErrorMessage(error, '트랜잭션 승인에 실패했습니다.')
        : error.message;

      toast.error(errorMessage);
    },
  });
};
