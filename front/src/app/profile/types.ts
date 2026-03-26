/** 백엔드 GET /api/v1/users/me 응답 */
export interface UserProfile {
  id: string;
  username: string;
  email: string;
  nickname: string;
  profile_image: string | null;
  tree_type?: number | null;
  tree_color?: string | null;
  date_joined: string;
}

export interface UpdateMyProfilePayload {
  nickname?: string;
  profile_image?: File | null;
  tree_type?: number | null;
  tree_color?: string | null;
}

export interface AccountData {
  accountNumber: string;
  balance: number;
}

export interface RecordStats {
  photo: number;
  free: number;
  voice: number;
  ai: number;
}

export interface AiAnalysis {
  label: string;
  percentage: number;
  color: string;
}

export interface HighlightData {
  date: string;
  title: string;
  description: string;
  imageUrl: string;
}

export interface Transaction {
  id: number;
  date: string;
  time: string;
  category: string;
  amount: number;
}
