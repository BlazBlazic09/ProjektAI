import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import {
  ensureLocalGuestUser,
  loginUser,
  registerUser,
} from '../db/authRepository';
import { getActiveUser, setActiveUserId } from '../db/sessionRepository';
import { UporabnikJavni } from '../types/models';

interface AuthContextValue {
  user: UporabnikJavni | null;
  loading: boolean;
  login: (email: string, geslo: string) => Promise<UporabnikJavni>;
  register: (ime: string, email: string, geslo: string) => Promise<UporabnikJavni>;
  continueAsGuest: () => Promise<UporabnikJavni>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UporabnikJavni | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function bootstrapSession() {
      try {
        const activeUser = await getActiveUser();
        if (mounted) {
          setUser(activeUser);
        }
      } catch {
        if (mounted) {
          setUser(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }
    bootstrapSession();
    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(async (email: string, geslo: string) => {
    const loggedIn = await loginUser(email, geslo);
    await setActiveUserId(loggedIn.id);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const register = useCallback(async (ime: string, email: string, geslo: string) => {
    const registered = await registerUser(ime, email, geslo);
    await setActiveUserId(registered.id);
    setUser(registered);
    return registered;
  }, []);

  const continueAsGuest = useCallback(async () => {
    const guest = await ensureLocalGuestUser();
    await setActiveUserId(guest.id);
    setUser(guest);
    return guest;
  }, []);

  const logout = useCallback(async () => {
    await setActiveUserId(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        continueAsGuest,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth mora biti uporabljen znotraj AuthProvider.');
  }
  return ctx;
}
