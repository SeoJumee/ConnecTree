'use client';

import Image from 'next/image';
import logo from '@/assets/logos/logo.png';
import * as S from './login.style';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import GoogleIcon from '@/assets/icons/GoogleIcon';
import { ChangeEvent, SubmitEventHandler, useState } from 'react';
import Link from 'next/link';
import { useLoginMutation } from '@/hooks/queries/auth';

const Login = () => {
  const [isPwVisible, setIsPwVisible] = useState(false);
  const [formData, setFormData] = useState({
    id: '',
    password: '',
  });

  const { mutate: loginMutate, isPending } = useLoginMutation();

  const isFormValid = formData.id.length > 0 && formData.password.length > 0;

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleLogin: SubmitEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    if (!isFormValid) return;

    loginMutate({
      username: formData.id,
      password: formData.password,
    });
  };

  const handleGoogleLogin = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/oauth/google/`);
      const result = await response.json();

      if (result.status === 'success' && result.data?.auth_url) {
        console.log('성공', result.data.auth_url);
        window.location.href = result.data.auth_url;
      } else {
        console.error('인가 URL을 받아오지 못했습니다:', result.message);
        alert('구글 로그인 준비 중 오류가 발생했습니다.');
      }
    } catch (error) {
      console.error('구글 로그인 요청 실패:', error);
      alert('서버와 통신할 수 없습니다.');
    }
  };

  return (
    <S.PageWrapper>
      <S.Container>
        <Image
          src={logo}
          alt="ConnecTree 로고"
          style={{ width: '150px', height: 'auto' }}
          priority
        />
        <S.Title>로그인</S.Title>
        <S.Form onSubmit={handleLogin}>
          <S.InputGroup>
            <S.Label>아이디</S.Label>
            <S.InputWrapper>
              <Mail size={20} strokeWidth={1.5} />
              <S.Input
                name="id"
                type="text"
                placeholder="아이디를 입력하세요."
                onChange={handleChange}
                value={formData.id}
                disabled={isPending}
              />
            </S.InputWrapper>
          </S.InputGroup>
          <S.InputGroup>
            <S.Label>비밀번호</S.Label>
            <S.InputWrapper>
              <Lock size={20} strokeWidth={1.5} />
              <S.Input
                name="password"
                type={isPwVisible ? 'text' : 'password'}
                placeholder="비밀번호를 입력하세요."
                onChange={handleChange}
                value={formData.password}
                maxLength={30}
                disabled={isPending}
              />
              {isPwVisible ? (
                <EyeOff
                  size={20}
                  strokeWidth={1.5}
                  onClick={() => setIsPwVisible(false)}
                  cursor="pointer"
                />
              ) : (
                <Eye
                  size={20}
                  strokeWidth={1.5}
                  onClick={() => setIsPwVisible(true)}
                  cursor="pointer"
                />
              )}
            </S.InputWrapper>
          </S.InputGroup>
          <S.FindAccountLink href="/find-account">아이디/비밀번호 찾기</S.FindAccountLink>

          <S.MainButton type="submit" disabled={!isFormValid || isPending}>
            {isPending ? '로그인 중...' : '로그인'}
          </S.MainButton>
        </S.Form>

        <S.Divider>또는 간편 로그인</S.Divider>

        <S.SocialButton type="button" onClick={handleGoogleLogin} disabled={isPending}>
          <GoogleIcon />
          Google 계정으로 계속하기
        </S.SocialButton>

        <S.FooterText>
          아직 계정이 없으신가요? <Link href="/signup">회원가입 하기</Link>
        </S.FooterText>
      </S.Container>
    </S.PageWrapper>
  );
};

export default Login;
