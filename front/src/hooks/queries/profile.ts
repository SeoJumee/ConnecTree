import type { UpdateMyProfilePayload, UserProfile } from '@/app/profile/types';
import { profileService } from '@/services/profile.service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';

const MY_PROFILE_QUERY_KEY = ['myProfile'];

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

export const useUpdateMyProfileMutation = (
  options: UpdateMyProfileMutationOptions = {},
) => {
  const queryClient = useQueryClient();
  const {
    showSuccessToast = true,
    showErrorToast = true,
    successMessage = '프로필을 수정했습니다.',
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
    onError: () => {
      if (showErrorToast) {
        toast.error(errorMessage);
      }
    },
  });
};
