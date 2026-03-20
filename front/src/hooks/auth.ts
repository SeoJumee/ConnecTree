import { authService, checkUsernameService, LoginService } from '@/services/auth.service';
import { LoginRequest, SignUpRequest } from '@/types/auth.type';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';

export const useSignUpMutation = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: SignUpRequest) => authService.signUp(payload),

    onSuccess: (response) => {
      toast.success('회원가입이 완료되었습니다.');
      router.push('/login');
    },

    onError: (error) => {
      const serverMessage = error.message;
      const errorMessage = serverMessage || '회원가입에 실패했습니다.';

      toast.error(errorMessage);
    },
  });
};

export const useLoginMutation = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: LoginRequest) => LoginService.login(payload),

    onSuccess: (response) => {
      toast.success('로그인이 완료되었습니다.');
      router.push('/');
    },

    onError: (error) => {
      const serverMessage = error.message;
      const errorMessage = serverMessage || '로그인에 실패했습니다.';

      toast.error(errorMessage);
    },
  });
};

export const useCheckUsernameMutation = () => {
  return useMutation({
    mutationFn: (username: string) => checkUsernameService.checkUsername(username),

    onSuccess: (response) => {
      toast.success(response.message);
    },

    onError: (error) => {
      toast.error('사용할 수 없는 아이디입니다.');
    },
  });
};
