'use client';

import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AUTH_SESSION_EVENT } from '@/lib/auth-session';

const PUBLIC_EXACT_PATHS = new Set(['/']);
const PUBLIC_PREFIX_PATHS = ['/login', '/signup', '/find-account', '/oauth'];

const hasAccessToken = () => {
  if (typeof window === 'undefined') {
    return false;
  }

  const token = localStorage.getItem('accessToken');
  return !!token && token !== 'undefined' && token !== 'null';
};

const isPublicPath = (pathname: string) =>
  PUBLIC_EXACT_PATHS.has(pathname) ||
  PUBLIC_PREFIX_PATHS.some((publicPath) => pathname.startsWith(publicPath));

type AuthGuardProps = {
  children: React.ReactNode;
};

const AuthGuard = ({ children }: AuthGuardProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const isPublicRoute = useMemo(() => isPublicPath(pathname), [pathname]);

  const syncAuthState = useEffectEvent(() => {
    setIsLoggedIn(hasAccessToken());
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      syncAuthState();
      setIsReady(true);
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    const timer = setTimeout(() => {
      syncAuthState();
    }, 0);

    return () => clearTimeout(timer);
  }, [isReady, pathname]);

  useEffect(() => {
    if (!isReady || isPublicRoute || isLoggedIn) {
      return;
    }

    router.replace('/login');
  }, [isLoggedIn, isPublicRoute, isReady, router]);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    window.addEventListener(AUTH_SESSION_EVENT, syncAuthState);
    return () => window.removeEventListener(AUTH_SESSION_EVENT, syncAuthState);
  }, [isReady]);

  if (!isReady) {
    return isPublicRoute ? <>{children}</> : null;
  }

  if (!isPublicRoute && !isLoggedIn) {
    return null;
  }

  return <>{children}</>;
};

export default AuthGuard;
