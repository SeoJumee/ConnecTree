export interface ConnectionListItem {
  id: string;
  name: string;
  role: string | null;
  member_count: number;
  created_at: string;
}

export interface ConnectionMember {
  user_id: string;
  nickname: string;
  profile_image: string | null;
  role: string;
  joined_at: string;
}

export interface ConnectionMembersResponse {
  total: number;
  items: ConnectionMember[];
}
