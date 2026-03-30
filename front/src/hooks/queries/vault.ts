import axios, { type AxiosError } from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';

import { vaultService } from '@/services/vault.service';
import type { ApiResponse } from '@/types/common';
import type {
  VaultCreatePayload,
  VaultDetailResponse,
  VaultListFilterParams,
  VaultStatusUpdatePayload,
  VaultTransactionApprovePayload,
  VaultTransferProposePayload,
} from '@/types/vault';

export const VAULTS_QUERY_KEY = ['vaults'];

export const useVaultListQuery = (enabled = true) =>
  useQuery({
    queryKey: VAULTS_QUERY_KEY,
    queryFn: () => vaultService.list(),
    enabled,
  });

export const useVaultFilteredListQuery = (
  params: VaultListFilterParams,
  enabled = true,
) =>
  useQuery({
    queryKey: [...VAULTS_QUERY_KEY, 'filter', params],
    queryFn: () => vaultService.listFiltered(params),
    enabled,
  });

export const useVaultDetailQuery = (vaultId: string | null) =>
  useQuery<VaultDetailResponse>({
    queryKey: [...VAULTS_QUERY_KEY, vaultId],
    queryFn: () =>
      vaultId ? vaultService.getById(vaultId) : Promise.reject(new Error('missing id')),
    enabled: Boolean(vaultId),
  });

export const useVaultTransactionsQuery = (vaultId: string | null) =>
  useQuery({
    queryKey: [...VAULTS_QUERY_KEY, vaultId, 'transactions'],
    queryFn: () =>
      vaultId ? vaultService.listTransactions(vaultId) : Promise.reject(new Error('missing id')),
    enabled: Boolean(vaultId),
  });

export const useProposeVaultTransferMutation = (vaultId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: VaultTransferProposePayload) => {
      if (!vaultId) {
        return Promise.reject(new Error('missing id'));
      }

      return vaultService.proposeTransfer(vaultId, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VAULTS_QUERY_KEY });
      if (vaultId) {
        queryClient.invalidateQueries({ queryKey: [...VAULTS_QUERY_KEY, vaultId] });
        queryClient.invalidateQueries({ queryKey: [...VAULTS_QUERY_KEY, vaultId, 'transactions'] });
      }
      toast.success('출금 요청을 등록했습니다.');
    },
    onError: (error: AxiosError<ApiResponse<null>> | Error) => {
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data?.message || '출금 요청 등록에 실패했습니다.'
        : error.message;

      toast.error(errorMessage);
    },
  });
};

export const useApproveVaultTransactionMutation = (vaultId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      txId,
      payload,
    }: {
      txId: string;
      payload: VaultTransactionApprovePayload;
    }) => vaultService.approveTransaction(txId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VAULTS_QUERY_KEY });
      if (vaultId) {
        queryClient.invalidateQueries({ queryKey: [...VAULTS_QUERY_KEY, vaultId] });
        queryClient.invalidateQueries({ queryKey: [...VAULTS_QUERY_KEY, vaultId, 'transactions'] });
      }
      toast.success('거래 승인 서명을 등록했습니다.');
    },
    onError: (error: AxiosError<ApiResponse<null>> | Error) => {
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data?.message || '거래 승인에 실패했습니다.'
        : error.message;

      toast.error(errorMessage);
    },
  });
};

export const useCreateVaultMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: VaultCreatePayload) => vaultService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VAULTS_QUERY_KEY });
      toast.success('금고가 생성되었습니다.');
    },
    onError: (error: AxiosError<ApiResponse<null>> | Error) => {
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data?.message || '금고 생성에 실패했습니다.'
        : error.message;

      toast.error(errorMessage);
    },
  });
};

export const useUpdateVaultStatusMutation = (vaultId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: VaultStatusUpdatePayload) => {
      if (!vaultId) {
        return Promise.reject(new Error('missing id'));
      }

      return vaultService.updateStatus(vaultId, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VAULTS_QUERY_KEY });
      if (vaultId) {
        queryClient.invalidateQueries({ queryKey: [...VAULTS_QUERY_KEY, vaultId] });
      }
      toast.success('금고 상태를 변경했습니다.');
    },
    onError: (error: AxiosError<ApiResponse<null>> | Error) => {
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data?.message || '금고 상태 변경에 실패했습니다.'
        : error.message;

      toast.error(errorMessage);
    },
  });
};

export const useUpdateVaultNameMutation = (vaultId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (vaultName: string) => {
      if (!vaultId) {
        return Promise.reject(new Error('missing id'));
      }

      return vaultService.updateName(vaultId, vaultName);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VAULTS_QUERY_KEY });
      if (vaultId) {
        queryClient.invalidateQueries({ queryKey: [...VAULTS_QUERY_KEY, vaultId] });
      }
      toast.success('금고 이름을 변경했습니다.');
    },
    onError: (error: AxiosError<ApiResponse<null>> | Error) => {
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data?.message || '금고 이름 변경에 실패했습니다.'
        : error.message;

      toast.error(errorMessage);
    },
  });
};

export const useUpdateVaultThresholdMutation = (vaultId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (threshold: number) => {
      if (!vaultId) {
        return Promise.reject(new Error('missing id'));
      }

      return vaultService.updateThreshold(vaultId, threshold);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VAULTS_QUERY_KEY });
      if (vaultId) {
        queryClient.invalidateQueries({ queryKey: [...VAULTS_QUERY_KEY, vaultId] });
      }
      toast.success('최소 승인 수를 변경했습니다.');
    },
    onError: (error: AxiosError<ApiResponse<null>> | Error) => {
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data?.message || '최소 승인 수 변경에 실패했습니다.'
        : error.message;

      toast.error(errorMessage);
    },
  });
};

export const useAddVaultMemberMutation = (vaultId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userIds: string[]) => {
      if (!vaultId) {
        return Promise.reject(new Error('missing id'));
      }

      return vaultService.addMember(vaultId, userIds);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VAULTS_QUERY_KEY });
      if (vaultId) {
        queryClient.invalidateQueries({ queryKey: [...VAULTS_QUERY_KEY, vaultId] });
      }
    },
    onError: (error: AxiosError<ApiResponse<null>> | Error) => {
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data?.message || '멤버 추가에 실패했습니다.'
        : error.message;

      toast.error(errorMessage);
    },
  });
};

export const useRemoveVaultMemberMutation = (vaultId: string | null) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => {
      if (!vaultId) {
        return Promise.reject(new Error('missing id'));
      }

      return vaultService.removeMember(vaultId, userId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: VAULTS_QUERY_KEY });
      if (vaultId) {
        queryClient.invalidateQueries({ queryKey: [...VAULTS_QUERY_KEY, vaultId] });
      }
    },
    onError: (error: AxiosError<ApiResponse<null>> | Error) => {
      const errorMessage = axios.isAxiosError(error)
        ? error.response?.data?.message || '멤버 제거에 실패했습니다.'
        : error.message;

      toast.error(errorMessage);
    },
  });
};
