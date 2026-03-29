import type {
  DeleteMyProfilePayload,
  UpdateMyProfilePayload,
  UserProfile,
} from '@/app/profile/types';
import { profileService } from '@/services/profile.service';
import { getErrorMessage } from '@/utils/error';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import { toast } from 'react-toastify';

const MY_PROFILE_QUERY_KEY = ['myProfile'];
const MY_WALLET_QUERY_KEY = ['myWallet'];

type UpdateMyProfileMutationOptions = {
  showSuccessToast?: boolean;
  showErrorToast?: boolean;
  successMessage?: string;
  errorMessage?: string;
};

export const useMyProfileQuery = (enabled = true) =>
  useQuery({
    queryKey: MY_PROFILE_QUERY_KEY,
    queryFn: profileService.getMyProfile,
    enabled,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

export const useMyWalletQuery = (enabled = true) =>
  useQuery({
    queryKey: MY_WALLET_QUERY_KEY,
    queryFn: profileService.getMyWallet,
    enabled,
    retry: false,
  });

export const useUpdateMyProfileMutation = (
  options: UpdateMyProfileMutationOptions = {},
) => {
  const queryClient = useQueryClient();
  const {
    showSuccessToast = true,
    showErrorToast = true,
    successMessage = '프로필이 수정되었습니다.',
    errorMessage = '프로필 수정에 실패했습니다.',
  } = options;

  return useMutation({
    mutationFn: (payload: UpdateMyProfilePayload) => profileService.updateMyProfile(payload),
    onSuccess: (updatedProfile: UserProfile) => {
      queryClient.setQueryData(MY_PROFILE_QUERY_KEY, updatedProfile);

      if (showSuccessToast) {
        toast.success(successMessage);
      }
    },
    onError: (error: AxiosError) => {
      if (showErrorToast) {
        toast.error(getErrorMessage(error, errorMessage));
      }
    },
  });
};

export const useDeleteMyProfileMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: DeleteMyProfilePayload) => profileService.deleteMyProfile(payload),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: MY_PROFILE_QUERY_KEY });
      queryClient.removeQueries({ queryKey: MY_WALLET_QUERY_KEY });
      toast.success('회원 탈퇴가 완료되었습니다.');
    },
    onError: (error: AxiosError) => {
      toast.error(getErrorMessage(error, '회원 탈퇴에 실패했습니다.'));
    },
  });
};
