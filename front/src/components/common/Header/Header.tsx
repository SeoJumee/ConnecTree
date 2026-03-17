'use client';

import { useRouter, usePathname } from 'next/navigation';
import { Shrub, BookOpen, Wallet, AudioLines } from 'lucide-react';
import * as S from './Header.style';

const iconComponents = {
  forest: Shrub,
  story: BookOpen,
  worth: Wallet,
  echo: AudioLines,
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
