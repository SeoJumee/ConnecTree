import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { AxiosError } from 'axios';
import { getErrorMessage } from '@/utils/error';
import { LoginRequest, SignUpRequest } from '@/types/auth.type';
import { authService, checkUsernameService, LoginService } from '@/services/auth.service';

export const useSignUpMutation = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: SignUpRequest) => authService.signUp(payload),
    onSuccess: (response) => {
      toast.success(response.message || '회원가입이 완료되었습니다.');
      router.push('/login');
    },
    onError: (error: AxiosError<any>) => {
      toast.error(getErrorMessage(error, '회원가입에 실패했습니다.'));
    },
  });
};

export const useLoginMutation = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: LoginRequest) => LoginService.login(payload),
    onSuccess: (response) => {
      const accessToken = response.data?.access_token;
      const refreshToken = response.data?.refresh_token;

      if (accessToken && refreshToken) {
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
      }

      toast.success(response.message || '로그인이 완료되었습니다.');
      router.push('/');
    },
    onError: (error: AxiosError<any>) => {
      const errorData = error.response?.data;
      if (errorData?.error_code === 'INVALID_CREDENTIALS') {
        return toast.error('아이디 또는 비밀번호가 일치하지 않습니다.');
      }

      toast.error(getErrorMessage(error, '로그인에 실패했습니다.'));
    },
  });
};

export const useCheckUsernameMutation = () => {
  return useMutation({
    mutationFn: (payload: { username: string }) => checkUsernameService.checkUsername(payload),
    onSuccess: (response) => {
      toast.success(response.message || '사용 가능한 아이디입니다.');
    },
    onError: (error: AxiosError<any>) => {
      toast.error(getErrorMessage(error, '사용할 수 없는 아이디입니다.'));
    },
  });
};
