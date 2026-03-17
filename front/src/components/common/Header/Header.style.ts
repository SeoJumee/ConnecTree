import styled from 'styled-components';

export const Nav = styled.nav`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 2rem;
  background-color: #ffffff;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  border-bottom: 1px solid #f3f4f6;
`;

export const LogoWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 0.25rem;
  cursor: pointer;
`;

export const LogoText = styled.span`
  font-size: 1.5rem;
  font-weight: 800;
  color: ${({ theme }) => theme.colors.green950};
  font-family: var(--font-jalnan2), sans-serif;
`;

export const LogoTWrapper = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
`;

export const LogoT = styled.div`
  font-size: 1.5rem;
  font-weight: 800;
  color: ${({ theme }) => theme.colors.green950};
  font-family: var(--font-jalnan2), sans-serif;
`;

export const LogoIconSvg = styled.div`
  position: absolute;
  top: -4px;
  right: -8px;
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;

  svg {
    width: 100%;
    height: 100%;
  }
`;

export const LogoTreeText = styled(LogoText)`
  margin-left: 0.25rem;
`;

export const NavLinks = styled.div`
  display: flex;
  align-items: center;
  gap: 1.5rem;
`;

export const MenuItem = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.25rem 0.5rem;
  cursor: pointer;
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
  width: 18px;
  height: 18px;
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
  white-space: nowrap;
  transition: color 200ms;
  color: ${({ $isActive, theme }) => ($isActive ? theme.colors.green900 : theme.colors.gray400)};
  font-weight: ${({ $isActive }) => ($isActive ? 700 : 500)};
`;

export const AuthButtons = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
`;

export const LoginButton = styled.button`
  padding: 0.5rem 1.25rem;
  background-color: #22c55e;
  color: #ffffff;
  font-weight: 700;
  border-radius: 0.5rem;
  border: none;
  cursor: pointer;
  transition: background-color 200ms;

  &:hover {
    background-color: #1eb054;
  }
`;

export const SignupButton = styled.button`
  padding: 0.5rem 1.25rem;
  background-color: #f4f4f4;
  color: #374151;
  font-weight: 700;
  border-radius: 0.5rem;
  border: none;
  cursor: pointer;
  transition: background-color 200ms;

  &:hover {
    background-color: #e5e7eb;
  }
`;
