export interface WalletKeystoreCipherParams {
  iv: string;
}

export interface WalletKeystorePbkdf2Params {
  c: number;
  dklen: number;
  prf: string;
  salt: string;
}

export interface WalletKeystoreScryptParams {
  dklen: number;
  n: number;
  p: number;
  r: number;
  salt: string;
}

export type WalletKeystoreKdfParams = WalletKeystorePbkdf2Params | WalletKeystoreScryptParams;

export interface WalletEncryptedKeystore {
  version: number;
  id?: string;
  address?: string;
  crypto: {
    cipher: string;
    ciphertext: string;
    cipherparams: WalletKeystoreCipherParams;
    kdf: string;
    kdfparams: WalletKeystoreKdfParams;
    mac: string;
  };
}

export interface WalletSigningMaterialResponse {
  wallet_address: `0x${string}`;
  wallet_type: string;
  signer_address: `0x${string}`;
  encrypted_keystore: WalletEncryptedKeystore;
}
