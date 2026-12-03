import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/api';
import { UserAccount } from '../types';

interface AuthContextType {
  user: UserAccount | null;
  role: 'SUPER_ADMIN' | 'ADMIN' | null;
  loading: boolean;
  login: (email: string, pass: string, rememberMe?: boolean) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const decodeUnexpiredJwtUser = (token: string): UserAccount | null => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '='));
    const claims = JSON.parse(json);
    if (!claims?.sub || !claims?.email) return null;
    if (claims.exp && Date.now() >= Number(claims.exp) * 1000) return null;
    const role = claims.role === 'ADMIN' ? 'ADMIN' : 'SUPER_ADMIN';
    return {
      uid: String(claims.sub),
      email: String(claims.email),
      name: String(claims.name || 'Company Admin'),
      role,
      active: true,
      createdAt: claims.iat ? new Date(Number(claims.iat) * 1000).toISOString() : '',
    };
  } catch {
    return null;
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialToken =
    typeof window !== 'undefined'
      ? localStorage.getItem('gsvision_admin_token') || sessionStorage.getItem('gsvision_admin_token')
      : null;
  const decodedInitialUser = initialToken ? decodeUnexpiredJwtUser(initialToken) : null;

  const [user, setUser] = useState<UserAccount | null>(decodedInitialUser);
  // If JWT claims are present & unexpired, don't block route rendering while verifying /auth/me in parallel
  const [loading, setLoading] = useState<boolean>(Boolean(initialToken) && !decodedInitialUser);

  const clearAuth = () => {
    localStorage.removeItem('gsvision_admin_token');
    sessionStorage.removeItem('gsvision_admin_token');
    setUser(null);
  };

  const fetchProfile = async () => {
    try {
      const res = await authApi.getMe();
      if (res.data.success && res.data.data) {
        setUser(res.data.data);
      } else {
        clearAuth();
      }
    } catch {
      clearAuth();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('gsvision_admin_token') || sessionStorage.getItem('gsvision_admin_token');
    if (token) {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, pass: string, rememberMe = true) => {
    setLoading(true);
    try {
      const res = await authApi.login({ email, password: pass });
      if (res.data.success && res.data.data?.token) {
        const token = res.data.data.token;
        if (rememberMe) {
          localStorage.setItem('gsvision_admin_token', token);
        } else {
          sessionStorage.setItem('gsvision_admin_token', token);
        }

        if (res.data.data.user) {
          setUser(res.data.data.user);
        } else {
          await fetchProfile();
        }
      } else {
        throw new Error(res.data.message || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    clearAuth();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user ? user.role : null,
        loading,
        login,
        logout,
        refreshUser: fetchProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
