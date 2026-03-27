import styled from 'styled-components';
import Link from 'next/link';

export const NavOuter = styled.div`
  position: sticky;
  top: 0;
  z-index: 100;
  width: 100%;
  min-width: 768px;
  background-color: #ffffff;
  border-bottom: 1px solid ${({ theme }) => theme.colors.gray300};
`;

export const Nav = styled.nav`
  display: flex;
  align-items: center;
  justify-content: space-between;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0.75rem 6rem;

  @media (max-width: 1024px) {
    padding: 0.75rem 3rem;
  }

  @media (max-width: 768px) {
    padding: 0.75rem 1.5rem;
  }
`;

export const LogoWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 0.25rem;
  cursor: pointer;
  flex-shrink: 0;

  img {
    transform: translateY(-4px);
  }
`;

export const NavLinks = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.5rem;
  flex: 1;

  @media (max-width: 1024px) {
    gap: 0.5rem;
  }
`;

export const MenuItem = styled.div`
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.5rem;
  cursor: pointer;
  white-space: nowrap;
`;

export const IconWrapper = styled.div<{ $isActive: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.375rem;
  border-radius: 0.5rem;
  transition: background-color 200ms;
  background-color: ${({ $isActive, theme }) => ($isActive ? theme.colors.green50 : 'transparent')};

  ${MenuItem}:hover & {
    background-color: ${({ $isActive }) => ($isActive ? '#f0fdf4' : '#f9fafb')};
  }
`;

export const MenuIconWrapper = styled.div`
  width: 14px;
  height: 14px;
  display: flex;
  align-items: center;
  justify-content: center;

  svg {
    width: 100%;
    height: 100%;
  }
`;

export const MenuLabel = styled.span<{ $isActive: boolean }>`
  font-size: 15px;
  transition: color 200ms;
  color: ${({ $isActive, theme }) => ($isActive ? theme.colors.green900 : theme.colors.gray400)};
  font-weight: ${({ $isActive }) => ($isActive ? 700 : 500)};
  white-space: nowrap;
`;

export const AuthButtons = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-shrink: 0;
`;

export const LoginButton = styled(Link)`
  padding: 0.5rem 1.25rem;
  background-color: ${({ theme }) => theme.colors.green800};
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  border-radius: 0.5rem;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 200ms;
  white-space: nowrap;

  &:hover {
    background-color: ${({ theme }) => theme.colors.green900};
  }
`;

export const SignupButton = styled(Link)`
  padding: 0.5rem 1.25rem;
  background-color: ${({ theme }) => theme.colors.gray100};
  color: ${({ theme }) => theme.colors.gray700};
  font-size: 12px;
  font-weight: 700;
  border-radius: 0.5rem;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 200ms;
  white-space: nowrap;

  &:hover {
    background-color: #e5e7eb;
  }
`;

export const ProfileLink = styled(Link)<{ $isActive?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;

  background-color: ${({ theme }) => theme.colors.gray200};

  border: 2px solid
    ${({ theme, $isActive }) => ($isActive ? theme.colors.green800 : theme.colors.gray200)};

  text-decoration: none;
  transition: all 0.2s ease-in-out;
  overflow: hidden;

  &:hover {
    background-color: ${({ theme, $isActive }) => ($isActive ? theme.colors.gray200 : '#e5e7eb')};
    transform: scale(1.05);
  }

  &:active {
    transform: scale(0.95);
  }

  svg {
    display: block;
  }
`;

export const ProfileAvatar = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
`;
