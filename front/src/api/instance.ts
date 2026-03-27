import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('accessToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const { response } = error;

    // 커스텀 에러 코드 추출
    const errorCode = response?.data?.error_code;

    // 1. 에러 코드를 활용하는 명시적 예외 처리

    // 1-1. 로그인 실패 ("로그인 정보가 올바르지 않습니다.")
    if (errorCode === 'INVALID_CREDENTIALS') {
      return Promise.reject(error);
    }

    // 1-2. 회원탈퇴 등에서 비밀번호가 틀린 경우
    if (errorCode === 'INVALID_PASSWORD') {
      return Promise.reject(error);
    }

    // 1-3. 리프레시 토큰 자체가 유효하지 않은 경우 (PUT /auth/tokens 실패 시)
    if (errorCode === 'INVALID_TOKEN') {
      if (typeof window !== 'undefined') {
        alert('세션이 만료되었습니다. 다시 로그인해주세요.');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }

    // 2. 일반적인 401 에러 (액세스 토큰 만료) -> 토큰 갱신 로직 실행
    if (response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');

        if (!refreshToken) {
          localStorage.removeItem('accessToken');
          if (typeof window !== 'undefined') window.location.href = '/login';
          return Promise.reject(new Error('리프레시 토큰이 없습니다.'));
        }

        const res = await axios.put(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/tokens/`, {
          refresh_token: refreshToken,
        });

        const newAccessToken = res.data.data.access_token;
        localStorage.setItem('accessToken', newAccessToken);

        // 원래 요청 헤더 업데이트 후 재실행
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // 리프레시 요청 자체가 실패한 경우
        if (typeof window !== 'undefined') {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
