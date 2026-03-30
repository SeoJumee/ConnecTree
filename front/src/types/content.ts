export type ContentType = 'RECORD' | 'MESSAGE' | 'CAPSULE' | 'NFT';
export type ContentVisibility = 'PUBLIC' | 'PRIVATE' | 'RELATIONSHIP' | 'SPECIFIC';
export type ContentStatus = 'ACTIVE' | 'LOCKED' | 'DELETED';
export type ContentRole = 'OWNER' | 'RECEIVER' | 'VIEWER';
export type ContentPermissionAction = 'add' | 'remove';
export type SyncStatus = 'PENDING' | 'SYNCED' | 'FAILED';

export interface ContentAuthor {
  id: string;
  nickname: string;
}

export interface ContentMedia {
  id: string;
  file_url: string;
  sort_order: number;
}

export interface ContentMediaResponse {
  id: string;
  file_url: string;
  sort_order: number;
}

export interface ContentPermission {
  user_id: string;
  nickname?: string;
  role?: ContentRole;
}

export interface ContentPermissionResponse {
  user_id: string;
  nickname?: string | null;
  role?: ContentRole;
}

export interface ContentPermissionUpdatePayload {
  user_id: string;
  role?: ContentRole;
  action: ContentPermissionAction;
}

export interface ContentListItem {
  id: string;
  type: ContentType;
  title: string;
  author: ContentAuthor;
  visibility: ContentVisibility;
  status: ContentStatus;
  connection_name: string | null;
  is_favorited: boolean;
  thumbnail_url?: string | null;
  has_tts: boolean;
  created_at: string;
}

export interface ContentDetail extends ContentListItem {
  body_md: string | null;
  cid: string | null;
  merkle_root: string | null;
  onchain_sync_status: SyncStatus;
  open_at: string | null;
  media: ContentMedia[];
  permissions: ContentPermission[];
  voice_url: string | null;
  has_tts: boolean;
}

export interface ContentDetailResponse {
  id: string;
  type: ContentType;
  title: string;
  body_md: string | null;
  cid: string | null;
  status: ContentStatus;
  visibility: ContentVisibility;
  merkle_root: string | null;
  onchain_sync_status: SyncStatus;
  open_at: string | null;
  author: {
    id: string;
    nickname: string;
  } | null;
  connection_name: string | null;
  media: ContentMediaResponse[];
  permissions: ContentPermissionResponse[];
  voice_url: string | null;
  has_tts: boolean;
  is_favorited: boolean;
  created_at: string;
}

export interface ContentListResponse {
  total: number;
  items: ContentListItem[];
}

export interface CreateContentPayload {
  type: ContentType;
  title: string;
  body_md: string;
  visibility?: ContentVisibility;
  connection_id?: string | null;
  open_at?: string | null;
  receiver_ids?: string[];
  permissions?: Array<{
    user_id: string;
    role: ContentRole;
  }>;
  wallet_address?: string | null;
  wallet_signature?: string | null;
  sign_message?: string | null;
}

export interface UpdateContentPayload {
  title?: string;
  body_md?: string;
  visibility?: ContentVisibility;
  open_at?: string | null;
}

export interface UpcomingCapsule {
  id: string;
  title: string;
  open_at: string;
  author: ContentAuthor;
}

export interface ContentReadLog {
  content_id: string;
  first_read_at: string;
  last_read_at: string;
}

export interface ToggleFavoriteResponse {
  is_favorited: boolean;
}

export interface MediaUploadResult {
  media_id: string;
  file_url: string;
  file_hash: string;
  sort_order: number;
}

export interface MerkleProofResponse {
  content_id: string;
  cid: string;
  merkle_root: string;
  merkle_proof: string[];
  onchain_sync_status: SyncStatus;
}

export interface ValueTokenResponse {
  value_token_id: string;
  nft_token_id: string | null;
  contract_address: string | null;
  status: string;
}
