export interface VaultCreatePayload {
  connection_id: string;
  vault_name: string;
  member_ids: string[];
  threshold: number;
  target_date?: string | null;
  target_amount?: string | number | null;
}

export interface Vault {
  id: string;
  vault_name: string;
  connection: unknown;
  threshold: number;
  target_date: string | null;
  target_amount: string | null;
  [key: string]: unknown;
}
