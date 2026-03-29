export interface WalletKeystoreCipherParams {
  iv: string;
}

export interface WalletKeystoreKdfParams {
  c: number;
  dklen: number;
  prf: string;
  salt: string;
}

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
