import api from '@/api/instance';
import type {
  DeleteMyProfilePayload,
  DeleteMyProfileResult,
  PersonalWallet,
  UpdateMyProfilePayload,
  UserProfile,
} from '@/app/profile/types';
import type { ApiResponse } from '@/types/common';

const toAbsoluteProfileImageUrl = (profileImage: string | null) => {
  if (!profileImage) {
    return null;
  }

  if (/^https?:\/\//i.test(profileImage)) {
    return profileImage;
  }

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

  if (!baseUrl) {
    return profileImage;
  }

  return new URL(profileImage, `${baseUrl}/`).toString();
};

const normalizeUserProfile = (profile: UserProfile): UserProfile => ({
  ...profile,
  profile_image: toAbsoluteProfileImageUrl(profile.profile_image),
});

export const profileService = {
  getMyProfile: async () => {
    const { data } = await api.get<ApiResponse<UserProfile>>('/users/me/');

    if (!data.data) {
      throw new Error('Failed to fetch profile data.');
    }

    return normalizeUserProfile(data.data);
  },

  getMyWallet: async () => {
    const { data } = await api.get<ApiResponse<PersonalWallet>>('/users/me/wallet/');

    if (!data.data) {
      throw new Error('Failed to fetch wallet data.');
    }

    return data.data;
  },

  updateMyProfile: async (payload: UpdateMyProfilePayload) => {
    const formData = new FormData();

    if (payload.nickname !== undefined) {
      formData.append('nickname', payload.nickname);
    }

    if (payload.tree_type !== undefined && payload.tree_type !== null) {
      formData.append('tree_type', String(payload.tree_type));
    }

    if (payload.tree_color !== undefined && payload.tree_color !== null) {
      formData.append('tree_color', payload.tree_color);
    }

    if (payload.profile_image !== undefined && payload.profile_image) {
      formData.append('profile_image', payload.profile_image);
    }

    const { data } = await api.patch<ApiResponse<UserProfile>>('/users/me/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    if (!data.data) {
      throw new Error('Failed to update profile data.');
    }

    return normalizeUserProfile(data.data);
  },

  deleteMyProfile: async (payload: DeleteMyProfilePayload) => {
    const { data } = await api.delete<ApiResponse<DeleteMyProfileResult>>('/users/me/', {
      data: payload,
    });

    if (!data.data) {
      throw new Error('Failed to delete profile.');
    }

    return data.data;
  },
};
