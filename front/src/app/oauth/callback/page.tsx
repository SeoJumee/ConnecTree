'use client';

import { Suspense, useEffect } from 'react';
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
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);

      toast.success('로그인이 완료되었습니다.');
      router.push('/');
    } else {
      toast.error('로그인 정보를 가져오지 못했습니다.');
      router.push('/login');
    }
  }, [searchParams, router]);

  return <Suspense fallback={<div>로그인 처리 중...</div>}></Suspense>;
};

export default OAuthCallback;
