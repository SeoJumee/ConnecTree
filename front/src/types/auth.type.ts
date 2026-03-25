export interface SignUpRequest {
  username: string;
  email: string;
  password1: string;
  password2: string;
  nickname: string;
}

export interface SignUpResponseData {
  detail: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface loginResponseData {
  access_token: string;
  refresh_token: string;
  user: {
    id: string;
    username: string;
    nickname: string;
  };
}
