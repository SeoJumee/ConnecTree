import api from '@/api/instance';
import type { UpdateMyProfilePayload, UserProfile } from '@/app/profile/types';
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

  updateMyProfile: async (payload: UpdateMyProfilePayload) => {
    const formData = new FormData();

    if (payload.nickname !== undefined) {
      formData.append('nickname', payload.nickname);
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
};
