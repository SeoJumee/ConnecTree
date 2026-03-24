export interface ApiResponse<T> {
  status: 'success' | 'error';
  message: string;
  data?: T;
  error_code?: string;
}
