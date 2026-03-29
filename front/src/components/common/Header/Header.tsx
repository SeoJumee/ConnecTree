'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Shrub, BookOpen, Wallet, AudioLines, User } from 'lucide-react';
import logo from '@/assets/logos/logo.png';
import * as S from './Header.style';
import theme from '@/app/theme';
import { useMyProfileQuery } from '@/hooks/queries/profile';
import { AUTH_SESSION_EVENT } from '@/lib/auth-session';

const iconComponents = {
  forest: Shrub,
  story: BookOpen,
  worth: Wallet,
  echo: AudioLines,
};

const Header = () => {
  const pathname = usePathname();

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const { data: profile } = useMyProfileQuery(isMounted && isLoggedIn);

  const syncLoginState = useEffectEvent(() => {
    const token = localStorage.getItem('accessToken');
    const hasToken = !!token && token !== 'undefined' && token !== 'null';
    setIsLoggedIn(hasToken);
  });
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    const timer = setTimeout(() => {
      syncLoginState();
    }, 0);

    return () => clearTimeout(timer);
  }, [pathname, isMounted]);

  useEffect(() => {
    if (!isMounted) return;

    window.addEventListener(AUTH_SESSION_EVENT, syncLoginState);
    return () => window.removeEventListener(AUTH_SESSION_EVENT, syncLoginState);
  }, [isMounted]);

  const isProfileActive = pathname === '/profile';

  const menuItems = [
    { id: 'forest' as const, href: '/', label: '관계의 숲' },
    { id: 'story' as const, href: '/story', label: '우리의 이야기' },
    { id: 'worth' as const, href: '/worth', label: '같이의 가치' },
    { id: 'echo' as const, href: '/echo', label: '추억의 메아리' },
  ];

  return (
    <S.NavOuter>
      <S.Nav>
        <Link href="/" style={{ textDecoration: 'none' }}>
          <S.LogoWrapper>
            <Image src={logo} alt="ConnecTree" height={28} priority />
          </S.LogoWrapper>
        </Link>

        <S.NavLinks>
          {menuItems.map((item) => {
            const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            const Icon = iconComponents[item.id];

            return (
              <Link key={item.id} href={item.href} style={{ textDecoration: 'none' }}>
                <S.MenuItem>
                  <S.IconWrapper $isActive={isActive}>
                    <S.MenuIconWrapper>
                      <Icon color={isActive ? theme.colors.green900 : theme.colors.gray400} />
                    </S.MenuIconWrapper>
                  </S.IconWrapper>
                  <S.MenuLabel $isActive={isActive}>{item.label}</S.MenuLabel>
                </S.MenuItem>
              </Link>
            );
          })}
        </S.NavLinks>

        {isMounted &&
          (isLoggedIn ? (
            <S.ProfileLink href="/profile" $isActive={isProfileActive}>
              {profile?.profile_image ? (
                <S.ProfileAvatar src={profile.profile_image} alt={profile.nickname || 'Profile'} />
              ) : (
                <User size={24} color={theme.colors.gray500} strokeWidth={2} />
              )}
            </S.ProfileLink>
          ) : (
            <S.AuthButtons>
              <S.LoginButton href="/login">로그인</S.LoginButton>
              <S.SignupButton href="/signup">회원가입</S.SignupButton>
            </S.AuthButtons>
          ))}
      </S.Nav>
    </S.NavOuter>
  );
};

export default Header;
