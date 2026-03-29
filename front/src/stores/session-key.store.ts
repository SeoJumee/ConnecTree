'use client';

import type { Address, Hex } from 'viem';
import { create } from 'zustand';

interface SessionKeyState {
  sessionPrivateKey: Hex | null;
  sessionAddress: Address | null;
  setSessionKey: (payload: { sessionPrivateKey: Hex; sessionAddress: Address }) => void;
  clearSessionKey: () => void;
}

export const useSessionKeyStore = create<SessionKeyState>((set) => ({
  sessionPrivateKey: null,
  sessionAddress: null,
  setSessionKey: ({ sessionPrivateKey, sessionAddress }) => {
    // persist middleware를 쓰지 않아 탭/새로고침 이후에는 메모리에서만 유지됩니다.
    set({ sessionPrivateKey, sessionAddress });
  },
  clearSessionKey: () => {
    set({ sessionPrivateKey: null, sessionAddress: null });
  },
}));
