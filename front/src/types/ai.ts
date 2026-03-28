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
