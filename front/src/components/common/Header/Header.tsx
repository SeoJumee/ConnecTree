'use client';

import { useRouter, usePathname } from 'next/navigation';
import * as S from './Header.style';

const ForestIcon = ({ color = '#999999' }: { color?: string }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path
      d="M12 22V16.828C11.9999 16.2976 11.7891 15.789 11.414 15.414L9.5 13.5"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14.5 14.5L12 17"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M17.0001 8.8C18.1627 9.46723 19.0683 10.5045 19.5726 11.7464C20.0769 12.9883 20.1508 14.3633 19.7826 15.6521C19.4143 16.9409 18.6251 18.0693 17.5409 18.8574C16.4566 19.6454 15.1397 20.0476 13.8001 20H10.0001C8.62909 19.9069 7.32281 19.3817 6.26893 18.4998C5.21505 17.6178 4.4678 16.4246 4.13451 15.0914C3.80121 13.7582 3.89902 12.3537 4.41389 11.0796C4.92876 9.80549 5.8342 8.72734 7.00015 8C7.00015 6.67392 7.52693 5.40215 8.46461 4.46447C9.40229 3.52678 10.6741 3 12.0001 3C13.3262 3 14.598 3.52678 15.5357 4.46447C16.4734 5.40215 17.0001 6.67392 17.0001 8V8.8Z"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const StoryIcon = ({ color = '#999999' }: { color?: string }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path
      d="M12 7V21"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M3 18C2.73478 18 2.48043 17.8946 2.29289 17.7071C2.10536 17.5196 2 17.2652 2 17V4C2 3.73478 2.10536 3.48043 2.29289 3.29289C2.48043 3.10536 2.73478 3 3 3H8C9.06087 3 10.0783 3.42143 10.8284 4.17157C11.5786 4.92172 12 5.93913 12 7C12 5.93913 12.4214 4.92172 13.1716 4.17157C13.9217 3.42143 14.9391 3 16 3H21C21.2652 3 21.5196 3.10536 21.7071 3.29289C21.8946 3.48043 22 3.73478 22 4V17C22 17.2652 21.8946 17.5196 21.7071 17.7071C21.5196 17.8946 21.2652 18 21 18H15C14.2044 18 13.4413 18.3161 12.8787 18.8787C12.3161 19.4413 12 20.2044 12 21C12 20.2044 11.6839 19.4413 11.1213 18.8787C10.5587 18.3161 9.79565 18 9 18H3Z"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const WorthIcon = ({ color = '#999999' }: { color?: string }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path
      d="M19 7V4C19 3.73478 18.8946 3.48043 18.7071 3.29289C18.5196 3.10536 18.2652 3 18 3H5C4.46957 3 3.96086 3.21071 3.58579 3.58579C3.21071 3.96086 3 4.46957 3 5C3 5.53043 3.21071 6.03914 3.58579 6.41421C3.96086 6.78929 4.46957 7 5 7H20C20.2652 7 20.5196 7.10536 20.7071 7.29289C20.8946 7.48043 21 7.73478 21 8V12M21 12H18C17.4696 12 16.9609 12.2107 16.5858 12.5858C16.2107 12.9609 16 13.4696 16 14C16 14.5304 16.2107 15.0391 16.5858 15.4142C16.9609 15.7893 17.4696 16 18 16H21C21.2652 16 21.5196 15.8946 21.7071 15.7071C21.8946 15.5196 22 15.2652 22 15V13C22 12.7348 21.8946 12.4804 21.7071 12.2929C21.5196 12.1054 21.2652 12 21 12Z"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M3 5V19C3 19.5304 3.21071 20.0391 3.58579 20.4142C3.96086 20.7893 4.46957 21 5 21H20C20.2652 21 20.5196 20.8946 20.7071 20.7071C20.8946 20.5196 21 20.2652 21 20V16"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const EchoIcon = ({ color = '#999999' }: { color?: string }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
    <path
      d="M2 10V13"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M6 6V17" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path
      d="M10 3V21"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14 8V15"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M18 5V18"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M22 10V13"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const iconComponents = {
  forest: ForestIcon,
  story: StoryIcon,
  worth: WorthIcon,
  echo: EchoIcon,
};

const Header = () => {
  const router = useRouter();
  const pathname = usePathname();

  const menuItems = [
    { id: 'forest' as const, href: '/forest', label: '관계의 숲' },
    { id: 'story' as const, href: '/story', label: '우리의 이야기' },
    { id: 'worth' as const, href: '/worth', label: '같이의 가치' },
    { id: 'echo' as const, href: '/echo', label: '추억의 메아리' },
  ];

  return (
    <S.Nav>
      {/* Logo Section */}
      <S.LogoWrapper onClick={() => router.push('/')}>
        <S.LogoText>ConnecTree</S.LogoText>
      </S.LogoWrapper>

      {/* Navigation Links */}
      <S.NavLinks>
        {menuItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = iconComponents[item.id];

          return (
            <S.MenuItem key={item.id} onClick={() => router.push(item.href)}>
              <S.IconWrapper $isActive={isActive}>
                <S.MenuIconWrapper>
                  <Icon color={isActive ? '#14532d' : '#999999'} />
                </S.MenuIconWrapper>
              </S.IconWrapper>
              <S.MenuLabel $isActive={isActive}>{item.label}</S.MenuLabel>
            </S.MenuItem>
          );
        })}
      </S.NavLinks>

      {/* Auth Buttons */}
      <S.AuthButtons>
        <S.LoginButton>로그인</S.LoginButton>
        <S.SignupButton>회원가입</S.SignupButton>
      </S.AuthButtons>
    </S.Nav>
  );
};

export default Header;
