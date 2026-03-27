import api from '@/api/instance';
import {
  LoginRequest,
  loginResponseData,
  SignUpRequest,
  SignUpResponseData,
} from '@/types/auth.type';
import { ApiResponse } from '@/types/common';

export const authService = {
  signUp: async (payload: SignUpRequest) => {
    const { data } = await api.post<ApiResponse<SignUpResponseData>>(
      '/auth/registrations/',
      payload,
    );
    return data;
  },
};

export const LoginService = {
  login: async (payload: LoginRequest) => {
    const { data } = await api.post<ApiResponse<loginResponseData>>('/auth/tokens/', payload);
    return data;
  },
};

export const checkUsernameService = {
  checkUsername: async (payload: { username: string }) => {
    const { data } = await api.post('/auth/check-username/', payload);
    return data;
  },
};
