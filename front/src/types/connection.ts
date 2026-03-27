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
  tree_type: number | null;
  tree_color: string | null;
  role: string;
  joined_at: string;
}

export interface ConnectionMembersResponse {
  total: number;
  items: ConnectionMember[];
}

export interface ConnectionCreatePayload {
  name: string;
  members?: Array<{
    user_id: string;
    role: 'MEMBER' | 'OBSERVER';
  }>;
}

export interface ConnectionSearchUser {
  id: string;
  nickname: string;
  profile_image: string | null;
  shared_connections: Array<{
    id: string;
    name: string;
  }>;
}
