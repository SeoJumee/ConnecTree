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

export interface PersonalWalletTransaction {
  id: string;
  to_address: string;
  amount: string | number;
  nonce: number;
  type: 'INCOME' | 'EXPENSE' | 'TERMINATE' | string;
  status: string;
  tx_hash?: string | null;
  description: string;
  created_at: string;
}

export interface PersonalWallet {
  id: string;
  wallet_address: string;
  wallet_type: string;
  is_deployed: boolean;
  balance: string | number;
  network_name: string;
  network_symbol: string;
  updated_at: string;
  transactions: PersonalWalletTransaction[];
}

export interface AccountData {
  accountNumber: string;
  balance: number;
  networkName?: string;
  networkSymbol?: string;
  updatedAt?: string;
}

export interface Transaction {
  id: string;
  date: string;
  time: string;
  category: string;
  amount: number;
  rawType?: string;
  rawStatus?: string;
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
