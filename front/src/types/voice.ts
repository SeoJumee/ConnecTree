export interface MyVoiceModel {
  id: string;
  status: 'PROCESSING' | 'READY' | 'FAILED';
  created_at: string;
  updated_at: string;
}

export interface TrainVoiceResponse {
  model_id?: string;
  profile_id?: string;
  status: 'INCOMPLETE' | 'PROCESSING' | 'READY' | 'FAILED';
}

export interface AvailableVoiceModel {
  id: string;
  owner_nickname: string;
  owner_profile_image: string | null;
  is_mine: boolean;
  status: 'PROCESSING' | 'READY' | 'FAILED';
}

export interface VoiceAsset {
  id: string;
  voice_url: string;
  duration_ms: number | null;
  created_at: string;
}

export interface GenerateTtsPayload {
  voice_profile_id: string;
  text: string;
  content_id?: string;
}

export interface VoicePermissionPayload {
  user_id: string;
}
