import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const firebaseMocks = vi.hoisted(() => ({
  onAuthStateChanged: vi.fn(),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
  currentUser: null as { uid: string; getIdToken: () => Promise<string> } | null,
}));

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: firebaseMocks.onAuthStateChanged,
  signInWithPopup: firebaseMocks.signInWithPopup,
  signOut: firebaseMocks.signOut,
  GoogleAuthProvider: vi.fn(),
}));

vi.mock('../../src/lib/firebase.ts', () => ({
  auth: {
    get currentUser() {
      return firebaseMocks.currentUser;
    },
  },
  googleAuthProvider: {},
}));

import { AuthProvider, useAuth } from '../../src/context/AuthContext.tsx';

function wrapper({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

describe('AuthContext unit tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    firebaseMocks.currentUser = null;
    firebaseMocks.onAuthStateChanged.mockImplementation((_auth, cb) => {
      cb(firebaseMocks.currentUser);
      return () => {};
    });
  });

  it('throws when useAuth is used outside AuthProvider', () => {
    expect(() => renderHook(() => useAuth())).toThrow(
      'useAuth must be used inside AuthProvider'
    );
  });

  it('maps Google popup closed and popup blocked errors cleanly and clears authError', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.authLoading).toBe(false));

    firebaseMocks.signInWithPopup.mockRejectedValueOnce({ code: 'auth/popup-closed-by-user' });
    await act(async () => {
      const ok = await result.current.signInWithGoogle();
      expect(ok).toBe(false);
    });
    expect(result.current.authError).toMatch(/popup was closed/i);

    firebaseMocks.signInWithPopup.mockRejectedValueOnce({ code: 'auth/popup-blocked' });
    await act(async () => {
      await result.current.signInWithGoogle();
    });
    expect(result.current.authError).toMatch(/popup was blocked/i);

    act(() => {
      result.current.clearAuthError();
    });
    expect(result.current.authError).toBeNull();
  });

  it('attaches Bearer ID token in apiFetch, parses errors, and signs out cleanly', async () => {
    const mockUser = {
      uid: 'u1',
      getIdToken: vi.fn().mockResolvedValue('fresh-jwt-123'),
    };
    firebaseMocks.currentUser = mockUser;
    firebaseMocks.signInWithPopup.mockResolvedValueOnce({ user: mockUser });
    firebaseMocks.signOut.mockResolvedValueOnce(undefined);

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Forbidden workspace' }), { status: 403 })
      );
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.authLoading).toBe(false));

    const data = await result.current.apiFetch<{ ok: boolean }>('/api/workspace', {
      method: 'POST',
      body: JSON.stringify({ test: 1 }),
    });
    expect(data.ok).toBe(true);
    const [, reqInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = reqInit.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer fresh-jwt-123');
    expect(headers.get('Content-Type')).toBe('application/json');

    await expect(result.current.apiFetch('/api/fail')).rejects.toThrow(
      'Forbidden workspace'
    );

    await act(async () => {
      await result.current.logout();
    });
    expect(firebaseMocks.signOut).toHaveBeenCalledTimes(1);
  });
});
