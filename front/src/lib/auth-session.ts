import { queryClient } from './queryClient';

export const AUTH_SESSION_EVENT = 'auth-session-changed';

const dispatchAuthSessionChanged = () => {
  if (typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(new Event(AUTH_SESSION_EVENT));
};

export const setAuthSession = ({
  accessToken,
  refreshToken,
}: {
  accessToken: string;
  refreshToken: string;
}) => {
  if (typeof window === 'undefined') {
    return;
  }

  queryClient.clear();
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
  dispatchAuthSessionChanged();
};

export const clearAuthSession = () => {
  if (typeof window === 'undefined') {
    return;
  }

  queryClient.clear();
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  dispatchAuthSessionChanged();
};
