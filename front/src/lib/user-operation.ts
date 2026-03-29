'use client';

import type { VaultUserOperationData } from '@/types/vault';
import {
  createPublicClient,
  createWalletClient,
  custom,
  http,
  type Address,
  type Hex,
} from 'viem';

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] | object }) => Promise<unknown>;
};

const FALLBACK_RPC_URL = 'https://rpc.ssafy-blockchain.com';
const FALLBACK_ENTRY_POINT_ADDRESS = '0x3E1B17DFA2C0Ea1fa77a3D05F3eBBE1784F6D28e' as Address;

const ENTRY_POINT_ADDRESS = (process.env.NEXT_PUBLIC_ENTRY_POINT_ADDRESS ??
  FALLBACK_ENTRY_POINT_ADDRESS) as Address;
const RPC_URL = process.env.NEXT_PUBLIC_BLOCKCHAIN_RPC_URL ?? FALLBACK_RPC_URL;

const entryPointAbi = [
  {
    name: 'getUserOpHash',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      {
        name: 'userOp',
        type: 'tuple',
        components: [
          { name: 'sender', type: 'address' },
          { name: 'nonce', type: 'uint256' },
          { name: 'initCode', type: 'bytes' },
          { name: 'callData', type: 'bytes' },
          { name: 'callGasLimit', type: 'uint256' },
          { name: 'verificationGasLimit', type: 'uint256' },
          { name: 'preVerificationGas', type: 'uint256' },
          { name: 'maxFeePerGas', type: 'uint256' },
          { name: 'maxPriorityFeePerGas', type: 'uint256' },
          { name: 'paymasterAndData', type: 'bytes' },
          { name: 'signature', type: 'bytes' },
        ],
      },
    ],
    outputs: [{ name: '', type: 'bytes32' }],
  },
] as const;

const getEthereumProvider = (): EthereumProvider => {
  if (typeof window === 'undefined' || !(window as Window & { ethereum?: EthereumProvider }).ethereum) {
    throw new Error('브라우저 지갑을 찾을 수 없습니다. MetaMask 등을 먼저 연결해 주세요.');
  }

  return (window as Window & { ethereum: EthereumProvider }).ethereum;
};

const getWalletClient = () =>
  createWalletClient({
    transport: custom(getEthereumProvider()),
  });

const getPublicClient = () =>
  createPublicClient({
    transport: http(RPC_URL),
  });

const toBigIntHex = (value: `0x${string}`) => BigInt(value);

export const connectBrowserWallet = async (): Promise<Address> => {
  const walletClient = getWalletClient();
  const [address] = await walletClient.requestAddresses();

  if (!address) {
    throw new Error('서명에 사용할 지갑 주소를 불러오지 못했습니다.');
  }

  return address;
};

export const getUserOperationHash = async (
  userOperation: VaultUserOperationData,
): Promise<Hex> => {
  const publicClient = getPublicClient();

  return publicClient.readContract({
    address: ENTRY_POINT_ADDRESS,
    abi: entryPointAbi,
    functionName: 'getUserOpHash',
    args: [
      {
        sender: userOperation.sender,
        nonce: toBigIntHex(userOperation.nonce),
        initCode: userOperation.initCode,
        callData: userOperation.callData,
        callGasLimit: toBigIntHex(userOperation.callGasLimit),
        verificationGasLimit: toBigIntHex(userOperation.verificationGasLimit),
        preVerificationGas: toBigIntHex(userOperation.preVerificationGas),
        maxFeePerGas: toBigIntHex(userOperation.maxFeePerGas),
        maxPriorityFeePerGas: toBigIntHex(userOperation.maxPriorityFeePerGas),
        paymasterAndData: userOperation.paymasterAndData,
        signature: '0x',
      },
    ],
  });
};

export const signUserOperationHashWithWallet = async (userOpHash: Hex): Promise<Hex> => {
  const walletClient = getWalletClient();
  const [address] = await walletClient.requestAddresses();

  if (!address) {
    throw new Error('브라우저 지갑이 연결되지 않았습니다.');
  }

  return walletClient.signMessage({
    account: address,
    message: {
      raw: userOpHash,
    },
  });
};

export const signUserOperationWithWallet = async (userOperation: VaultUserOperationData) => {
  const connectedAddress = await connectBrowserWallet();
  const userOpHash = await getUserOperationHash(userOperation);
  const signature = await signUserOperationHashWithWallet(userOpHash);

  return {
    connectedAddress,
    userOpHash,
    signature,
  };
};
