'use client';

import { scryptAsync } from '@noble/hashes/scrypt';
import type { Hex } from 'viem';
import { bytesToHex, hexToBytes, keccak256 } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

import type {
  WalletEncryptedKeystore,
  WalletKeystorePbkdf2Params,
  WalletKeystoreScryptParams,
  WalletSigningMaterialResponse,
} from '@/types/wallet';

const normalizeHex = (value: string): Hex => (value.startsWith('0x') ? value : `0x${value}`) as Hex;

const toBrowserBytes = (value: Uint8Array | ArrayLike<number>) => Uint8Array.from(value);

const getBrowserSubtleCrypto = () => {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('브라우저 암호화 기능을 사용할 수 없습니다.');
  }

  return window.crypto.subtle;
};

const getPbkdf2Hash = (prf: string) => {
  switch (prf.toLowerCase()) {
    case 'hmac-sha256':
      return 'SHA-256';
    case 'hmac-sha384':
      return 'SHA-384';
    case 'hmac-sha512':
      return 'SHA-512';
    default:
      throw new Error(`지원하지 않는 PBKDF2 PRF입니다: ${prf}`);
  }
};

const isPbkdf2Params = (
  params: WalletKeystorePbkdf2Params | WalletKeystoreScryptParams,
): params is WalletKeystorePbkdf2Params =>
  'c' in params && 'prf' in params;

const isScryptParams = (
  params: WalletKeystorePbkdf2Params | WalletKeystoreScryptParams,
): params is WalletKeystoreScryptParams => 'n' in params && 'r' in params && 'p' in params;

const deriveKeyBytes = async (
  password: string,
  encryptedKeystore: WalletEncryptedKeystore,
) => {
  const { crypto } = encryptedKeystore;

  if (crypto.kdf.toLowerCase() === 'pbkdf2') {
    if (!isPbkdf2Params(crypto.kdfparams)) {
      throw new Error('keystore PBKDF2 파라미터 형식이 올바르지 않습니다.');
    }

    const subtle = getBrowserSubtleCrypto();
    const passwordKey = await subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveBits'],
    );

    const derivedBits = await subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: toBrowserBytes(hexToBytes(normalizeHex(crypto.kdfparams.salt))),
        iterations: crypto.kdfparams.c,
        hash: getPbkdf2Hash(crypto.kdfparams.prf),
      },
      passwordKey,
      crypto.kdfparams.dklen * 8,
    );

    return new Uint8Array(derivedBits);
  }

  if (crypto.kdf.toLowerCase() === 'scrypt') {
    if (!isScryptParams(crypto.kdfparams)) {
      throw new Error('keystore scrypt 파라미터 형식이 올바르지 않습니다.');
    }

    return toBrowserBytes(
      await scryptAsync(
        new TextEncoder().encode(password),
        toBrowserBytes(hexToBytes(normalizeHex(crypto.kdfparams.salt))),
        {
          N: crypto.kdfparams.n,
          r: crypto.kdfparams.r,
          p: crypto.kdfparams.p,
          dkLen: crypto.kdfparams.dklen,
        },
      ),
    );
  }

  throw new Error(`지원하지 않는 keystore KDF입니다: ${crypto.kdf}`);
};

const verifyKeystoreMac = (
  derivedKeyBytes: Uint8Array,
  ciphertextBytes: Uint8Array,
  expectedMac: string,
) => {
  const macPayload = new Uint8Array(derivedKeyBytes.slice(16, 32).length + ciphertextBytes.length);
  macPayload.set(derivedKeyBytes.slice(16, 32), 0);
  macPayload.set(ciphertextBytes, derivedKeyBytes.slice(16, 32).length);

  const actualMac = keccak256(bytesToHex(macPayload));

  if (actualMac.toLowerCase() !== normalizeHex(expectedMac).toLowerCase()) {
    throw new Error('비밀번호가 올바르지 않습니다.');
  }
};

export const decryptKeystorePrivateKey = async (
  encryptedKeystore: WalletEncryptedKeystore,
  password: string,
): Promise<Hex> => {
  const { crypto } = encryptedKeystore;

  if (crypto.cipher.toLowerCase() !== 'aes-128-ctr') {
    throw new Error(`지원하지 않는 keystore cipher입니다: ${crypto.cipher}`);
  }

  const derivedKeyBytes = await deriveKeyBytes(password, encryptedKeystore);
  const cipherTextBytes = toBrowserBytes(hexToBytes(normalizeHex(crypto.ciphertext)));

  verifyKeystoreMac(derivedKeyBytes, cipherTextBytes, crypto.mac);

  const subtle = getBrowserSubtleCrypto();
  const aesKey = await subtle.importKey(
    'raw',
    derivedKeyBytes.slice(0, 16),
    { name: 'AES-CTR' },
    false,
    ['decrypt'],
  );

  const decryptedKey = await subtle.decrypt(
    {
      name: 'AES-CTR',
      counter: toBrowserBytes(hexToBytes(normalizeHex(crypto.cipherparams.iv))),
      length: 128,
    },
    aesKey,
    cipherTextBytes,
  );

  return bytesToHex(new Uint8Array(decryptedKey));
};

export const signUserOpHashWithPassword = async ({
  signingMaterial,
  password,
  userOpHash,
}: {
  signingMaterial: WalletSigningMaterialResponse;
  password: string;
  userOpHash: Hex;
}) => {
  // 서버는 signer 주소와 keystore만 주고, 실제 개인키 복호화와 서명은 브라우저에서만 수행한다.
  const privateKey = await decryptKeystorePrivateKey(signingMaterial.encrypted_keystore, password);
  const account = privateKeyToAccount(privateKey);

  if (account.address.toLowerCase() !== signingMaterial.signer_address.toLowerCase()) {
    throw new Error('복호화된 서명 계정이 서버 정보와 일치하지 않습니다.');
  }

  return account.signMessage({
    message: {
      raw: userOpHash,
    },
  });
};
