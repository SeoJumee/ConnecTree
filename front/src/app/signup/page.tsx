'use client';

import Image from 'next/image';
import Link from 'next/link';
import logo from '@/assets/logos/logo.png';
import * as S from './signup.style';
import { User, Mail, Lock, Eye, EyeOff, Check } from 'lucide-react';
import GoogleIcon from '@/assets/icons/GoogleIcon';
import { ChangeEvent, SubmitEventHandler, useState } from 'react';
import { toast } from 'react-toastify';
import { SignupFormData } from './types';
import { useCheckUsernameMutation, useSignUpMutation } from '@/hooks/queries/auth';

const idRegex = /^[a-z][a-z0-9]{3,11}$/;
const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const pwRegex = /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[!@#$%^&*()])[a-zA-Z0-9!@#$%^&*()]{8,30}$/;
const nickRegex = /^[a-zA-Z0-9가-힣]{2,20}$/;

const validateField = (
  name: keyof SignupFormData,
  value: string,
  allData: SignupFormData,
): string => {
  if (value.length === 0) {
    const labels: Record<string, string> = {
      id: '아이디를',
      email: '이메일을',
      password: '비밀번호를',
      passwordConfirm: '비밀번호를 다시',
      nickname: '닉네임을',
    };
    return `${labels[name]} 입력해 주세요.`;
  }

  switch (name) {
    case 'id':
      return idRegex.test(value) ? '' : '영문 소문자, 숫자 4~12자를 입력해 주세요.';

    case 'email':
      return emailRegex.test(value) ? '' : '올바른 형식의 이메일을 입력해 주세요.';

    case 'password':
      return pwRegex.test(value) ? '' : '영문, 숫자, 특수문자를 포함해 8~30자로 입력해 주세요.';

    case 'passwordConfirm':
      return '';

    case 'nickname':
      return nickRegex.test(value) ? '' : '영문, 숫자, 한글로 2~20자를 입력해 주세요.';

    default:
      return '';
  }
};

const Signup = () => {
  const { mutate: signUp, isPending: isSigningUp } = useSignUpMutation();
  const { mutate: checkUsername, isPending: isCheckingUsername } = useCheckUsernameMutation();

  const [isPwVisible, setIsPwVisible] = useState(false);
  const [isPwConfirmVisible, setIsPwConfirmVisible] = useState(false);
  const [isIdChecked, setIsIdChecked] = useState(false);

  const [formData, setFormData] = useState<SignupFormData>({
    id: '',
    email: '',
    password: '',
    passwordConfirm: '',
    nickname: '',
  });

  const [errors, setErrors] = useState({
    id: '',
    email: '',
    password: '',
    passwordConfirm: '',
    nickname: '',
  });

  const isPwMismatch =
    formData.passwordConfirm.length > 0 && formData.password !== formData.passwordConfirm;

  const isFormValid =
    formData.id.length > 0 &&
    formData.email.length > 0 &&
    formData.password.length > 0 &&
    formData.passwordConfirm.length > 0 &&
    formData.nickname.length > 0 &&
    !errors.id &&
    !errors.email &&
    !errors.password &&
    !errors.nickname &&
    !isPwMismatch &&
    isIdChecked;

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const name = e.target.name as keyof SignupFormData;
    const value = e.target.value;

    setFormData((prev) => ({ ...prev, [name]: value }));

    if (name === 'id') {
      setIsIdChecked(false);
    }

    const currentData = { ...formData, [name]: value };
    const errorMessage = validateField(name, value, currentData);

    setErrors((prev) => ({ ...prev, [name]: errorMessage }));
  };

  const handleCheckId = () => {
    if (!formData.id || errors.id) {
      toast.error('올바른 형식의 아이디를 입력해 주세요.');
      return;
    }

    checkUsername(
      {
        username: formData.id,
      },
      {
        onSuccess: () => {
          setIsIdChecked(true);
        },
        onError: () => {
          setIsIdChecked(false);
        },
      },
    );
  };

  const handleSignup: SubmitEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    if (isFormValid) {
      signUp({
        username: formData.id,
        email: formData.email,
        password1: formData.password,
        password2: formData.passwordConfirm,
        nickname: formData.nickname,
      });
    }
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
        <S.Title>회원가입</S.Title>
        <S.Form onSubmit={handleSignup}>
          <S.InputGroup>
            <S.Label>아이디</S.Label>
            <S.IdWrapper>
              <S.InputWrapper style={{ flex: 1 }}>
                <User size={20} strokeWidth={1.5} />
                <S.Input
                  name="id"
                  type="text"
                  placeholder="영문 소문자, 숫자 4~12자"
                  onChange={handleChange}
                  value={formData.id}
                  maxLength={12}
                />
                {isIdChecked && <Check size={20} strokeWidth={1.5} color="#198519" />}
              </S.InputWrapper>
              <S.CheckButton
                type="button"
                onClick={handleCheckId}
                disabled={isCheckingUsername || isIdChecked || !formData.id || !!errors.id}
              >
                {isCheckingUsername ? '확인 중...' : '중복 확인'}
              </S.CheckButton>
            </S.IdWrapper>
            {errors.id && <S.ErrorMessage>{errors.id}</S.ErrorMessage>}
          </S.InputGroup>

          <S.InputGroup>
            <S.Label>이메일</S.Label>
            <S.InputWrapper>
              <Mail size={20} strokeWidth={1.5} />
              <S.Input
                name="email"
                type="email"
                placeholder="가입하실 이메일을 입력하세요."
                onChange={handleChange}
                value={formData.email}
              />
            </S.InputWrapper>
            {errors.email && <S.ErrorMessage>{errors.email}</S.ErrorMessage>}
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
            {errors.password && <S.ErrorMessage>{errors.password}</S.ErrorMessage>}
          </S.InputGroup>

          <S.InputGroup>
            <S.Label>비밀번호 확인</S.Label>
            <S.InputWrapper>
              <Lock size={20} strokeWidth={1.5} />
              <S.Input
                name="passwordConfirm"
                type={isPwConfirmVisible ? 'text' : 'password'}
                placeholder="비밀번호를 다시 한 번 입력하세요."
                onChange={handleChange}
                value={formData.passwordConfirm}
                maxLength={30}
              />
              {isPwConfirmVisible ? (
                <EyeOff
                  size={20}
                  strokeWidth={1.5}
                  onClick={() => setIsPwConfirmVisible(false)}
                  cursor="pointer"
                />
              ) : (
                <Eye
                  size={20}
                  strokeWidth={1.5}
                  onClick={() => setIsPwConfirmVisible(true)}
                  cursor="pointer"
                />
              )}
            </S.InputWrapper>
            {isPwMismatch && <S.ErrorMessage>비밀번호가 일치하지 않습니다.</S.ErrorMessage>}
            {!isPwMismatch && errors.passwordConfirm && (
              <S.ErrorMessage>{errors.passwordConfirm}</S.ErrorMessage>
            )}
          </S.InputGroup>

          <S.InputGroup>
            <S.Label>닉네임</S.Label>
            <S.InputWrapper>
              <User size={20} strokeWidth={1.5} />
              <S.Input
                name="nickname"
                type="text"
                placeholder="사용하실 닉네임을 입력하세요."
                onChange={handleChange}
                value={formData.nickname}
                maxLength={20}
              />
            </S.InputWrapper>
            {errors.nickname && <S.ErrorMessage>{errors.nickname}</S.ErrorMessage>}
          </S.InputGroup>
          <S.MainButton type="submit" disabled={!isFormValid || isSigningUp}>
            {isSigningUp ? '가입 중...' : '가입하기'}
          </S.MainButton>
        </S.Form>

        <S.Divider>또는 간편 로그인</S.Divider>

        <S.SocialButton type="button" onClick={handleGoogleLogin} disabled={isSigningUp}>
          <GoogleIcon />
          Google 계정으로 계속하기
        </S.SocialButton>

        <S.FooterText>
          이미 계정이 있으신가요? <Link href="/login">로그인 하기</Link>
        </S.FooterText>
      </S.Container>
    </S.PageWrapper>
  );
};

export default Signup;
