// src/utils/error.ts
import { AxiosError } from 'axios';

export const getErrorMessage = (error: AxiosError<any>, defaultMessage: string): string => {
  const errorData = error.response?.data;

  if (!errorData || typeof errorData !== 'object') return defaultMessage;

  // 1. 필드별 에러 우선 (예: {"password1": ["..."]})
  const errorKeys = Object.keys(errorData).filter(
    (key) => !['status', 'error_code', 'message', 'data'].includes(key),
  );

  if (errorKeys.length > 0) {
    const firstValue = errorData[errorKeys[0]];
    if (Array.isArray(firstValue) && firstValue.length > 0) return firstValue[0];
    if (typeof firstValue === 'string') return firstValue;
  }

  // 2. 공통 응답 규격의 message 처리
  if (errorData.message) return errorData.message;

  return defaultMessage;
};
