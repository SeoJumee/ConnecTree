export interface NftGeneratePayload {
  vault_id: string;
  photo: File;
  description?: string;
}

export interface NftGenerateResponse {
  ai_title: string;
  ai_image_url: string;
  ai_description: string;
}

export interface NftMintPayload {
  vault_id: string;
  title: string;
  image_url: string;
  description: string;
}

export interface NftMintResponse {
  content_id: string;
  value_token_id: string;
  nft_token_id: string | null;
  contract_address: string | null;
  cid: string;
  status: string;
}

export interface NftSummaryResponse {
  value_token_id: string;
  summary: string;
}

export interface AiWritingQuestion {
  id: string;
  order: number;
  text: string;
  answer_text: string | null;
  status: 'PENDING' | 'ANSWERED';
}

export interface AiWritingSessionResponse {
  session_id: string;
  source_type: string;
  questions: AiWritingQuestion[];
}

export interface AiOpeningAnswerItem {
  order: number;
  answer: string;
}

export interface AiOpeningGeneratePayload {
  sessionId: string;
  answers: AiOpeningAnswerItem[];
}

export interface AiOpeningGenerateResponse {
  session_id: string;
  opening_sentence: string;
}
