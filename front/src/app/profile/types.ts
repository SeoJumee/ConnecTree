export interface UserProfile {
  id: string;
  username?: string | null;
  email: string;
  nickname: string;
  profile_image: string | null;
  tree_type: number | null;
  tree_color: string | null;
  date_joined: string;
}

export interface UpdateMyProfilePayload {
  nickname?: string;
  profile_image?: File | null;
  tree_type?: number | null;
  tree_color?: string | null;
}

export interface DeleteMyProfilePayload {
  password: string;
}

export interface DeleteMyProfileResult {
  deleted: boolean;
}

export interface AccountData {
  accountNumber: string;
  balance: number;
}

export interface MonthlyAiReportHighlight {
  id: string;
  preview: string;
  created_at: string;
}

export interface MonthlyAiReport {
  year_month: string;
  total_records: number;
  dominant_emotion: string | null;
  dominant_topic: string | null;
  key_person: string | null;
  highlight_content: MonthlyAiReportHighlight | null;
}

export interface DashboardInsight {
  label: string;
  value: string;
  intensity: number;
  color: string;
}

export interface Transaction {
  id: number;
  date: string;
  time: string;
  category: string;
  amount: number;
}
