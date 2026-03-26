'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';

const OAuthCallback = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const accessToken = searchParams.get('access_token');
    const refreshToken = searchParams.get('refresh_token');
    const isNew = searchParams.get('is_new'); // 신규 유저 여부 확인

    if (accessToken && refreshToken) {
      // 1. 토큰 저장
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);

      // 2. 신규 유저 / 기존 유저 라우팅 분기
      if (isNew === 'true') {
        toast.success('환영합니다! 추가 정보를 입력해주세요.');
        // TODO: 추가 정보 입력 페이지 경로
        // router.push('/signup/detail');
        router.push('/');
      } else {
        toast.success('로그인 성공!');
        router.push('/');
      }
    } else {
      toast.error('로그인 정보를 가져오지 못했습니다.');
      router.push('/login');
    }
  }, [searchParams, router]);

  return <div>로그인 처리 중...</div>;
};

export default OAuthCallback;
