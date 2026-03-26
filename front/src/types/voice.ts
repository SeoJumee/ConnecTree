export interface MyVoiceModel {
  id: string;
  status: 'PROCESSING' | 'READY' | 'FAILED';
  created_at: string;
  updated_at: string;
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
  voice_model_id: string;
  text: string;
  content_id?: string;
}
