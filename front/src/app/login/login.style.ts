'use client';

import styled from 'styled-components';
import Link from 'next/link';

export const PageWrapper = styled.div`
  min-height: calc(100vh - 80px);
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: ${({ theme }) => theme.colors.bgColor};
  padding: 20px;
`;

export const Container = styled.div`
  width: 100%;
  max-width: 420px;
  padding: 40px 32px;
  display: flex;
  flex-direction: column;
  align-items: center;
  background-color: ${({ theme }) => theme.colors.white};
  border-radius: 24px;
  box-shadow: 0px 8px 30px rgba(0, 0, 0, 0.04);
`;

export const Title = styled.h2`
  ${({ theme }) => theme.typography.h2}
  color: ${({ theme }) => theme.colors.gray900};
  margin: 20px 0;
`;

export const Form = styled.form`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

export const InputGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

export const Label = styled.label`
  ${({ theme }) => theme.typography.button}
  color: ${({ theme }) => theme.colors.gray800};
`;

export const InputWrapper = styled.div`
  position: relative;
  display: flex;
  align-items: center;

  svg {
    position: absolute;
    color: ${({ theme }) => theme.colors.gray400};
  }

  svg:first-child {
    left: 16px;
  }

  svg:last-child {
    right: 16px;
    cursor: pointer;
  }
`;

export const Input = styled.input`
  width: 100%;
  height: 48px;
  padding: 0 45px;
  border: 1px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 12px;
  background-color: ${({ theme }) => theme.colors.white};
  ${({ theme }) => theme.typography.body2}
  color: ${({ theme }) => theme.colors.gray900};
  outline: none;
  transition: border-color 0.2s;

  &::placeholder {
    color: ${({ theme }) => theme.colors.gray400};
  }

  &:focus {
    border-color: ${({ theme }) => theme.colors.green900};
  }
`;

export const FindAccountLink = styled(Link)`
  margin-top: 4px;
  margin-bottom: 8px;
  width: 100%;
  text-align: right;
  ${({ theme }) => theme.typography.body2}
  color: ${({ theme }) => theme.colors.gray600};
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;

export const MainButton = styled.button`
  width: 100%;
  height: 52px;
  background-color: ${({ theme }) => theme.colors.green900};
  color: ${({ theme }) => theme.colors.white};
  border: none;
  border-radius: 12px;
  ${({ theme }) => theme.typography.h6}
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background-color: ${({ theme }) => theme.colors.green950};
  }

  &:disabled {
    background-color: ${({ theme }) => theme.colors.gray300};
    color: ${({ theme }) => theme.colors.gray500};
    cursor: not-allowed;

    &:hover {
      background-color: ${({ theme }) => theme.colors.gray300};
    }
  }
`;
export const Divider = styled.div`
  display: flex;
  align-items: center;
  text-align: center;
  color: ${({ theme }) => theme.colors.gray400};
  ${({ theme }) => theme.typography.body2}
  margin: 24px 0;

  &::before,
  &::after {
    content: '';
    flex: 1;
    border-bottom: 1px solid ${({ theme }) => theme.colors.gray200};
  }

  &::before {
    margin-right: 15px;
  }

  &::after {
    margin-left: 15px;
  }
`;

export const SocialButton = styled.button`
  width: 100%;
  height: 52px;
  background-color: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.colors.gray800};
  border: 1px solid ${({ theme }) => theme.colors.gray200};
  border-radius: 12px;
  ${({ theme }) => theme.typography.button}
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background-color: ${({ theme }) => theme.colors.gray50};
  }
`;

export const FooterText = styled.div`
  margin-top: 24px;
  ${({ theme }) => theme.typography.body2}
  color: ${({ theme }) => theme.colors.gray600};

  a {
    color: ${({ theme }) => theme.colors.greengray700};
    font-weight: ${({ theme }) => theme.fontWeight.bold};
    cursor: pointer;
    margin-left: 8px;

    &:hover {
      text-decoration: underline;
    }
  }
`;
