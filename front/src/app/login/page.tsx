'use client';

import Image from 'next/image';
import logo from '@/assets/logos/logo.png';
import * as S from './login.style';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import GoogleIcon from '@/assets/icons/GoogleIcon';
import { ChangeEvent, SubmitEventHandler, useState } from 'react';
import { toast } from 'react-toastify';
import Link from 'next/link';
import { CenteredPageWrapper } from '@/components/common/common.style';

const Login = () => {
  const [isPwVisible, setIsPwVisible] = useState(false);
  const [formData, setFormData] = useState({
    idOrEmail: '',
    password: '',
    keepLoggedIn: false,
  });

  const isFormValid = formData.idOrEmail.length > 0 && formData.password.length > 0;

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleLogin: SubmitEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    // TODO: 로그인 API 연동
    toast.success('로그인 성공');
  };

  return (
    <CenteredPageWrapper>
      <S.Container>
        <Image src={logo} alt="ConnecTree 로고" style={{ width: '150px', height: 'auto' }} />
        <S.Title>로그인</S.Title>
        <S.Form onSubmit={handleLogin}>
          <S.InputGroup>
            <S.Label>아이디 또는 이메일</S.Label>
            <S.InputWrapper>
              <Mail size={20} strokeWidth={1.5} />
              <S.Input
                name="idOrEmail"
                type="text"
                placeholder="아이디나 이메일을 입력하세요."
                onChange={handleChange}
                value={formData.idOrEmail}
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
          <S.MainButton type="submit" disabled={!isFormValid}>
            로그인
          </S.MainButton>
        </S.Form>

        <S.Divider>또는 간편 로그인</S.Divider>

        <S.SocialButton type="button">
          <GoogleIcon />
          Google 계정으로 계속하기
        </S.SocialButton>

        <S.FooterText>
          아직 계정이 없으신가요? <Link href="/signup">회원가입 하기</Link>
        </S.FooterText>
      </S.Container>
    </CenteredPageWrapper>
  );
};

export default Login;
