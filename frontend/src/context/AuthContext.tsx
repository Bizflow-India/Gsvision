import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi, clearApiCache } from '../services/api';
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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchProfile = async () => {
    try {
      const res = await authApi.getMe();
      if (res.data.success && res.data.data) {
        setUser(res.data.data);
      } else {
        clearAuth();
      }
    } catch (err) {
      clearAuth();
    } finally {
      setLoading(false);
    }
  };

  const clearAuth = () => {
    clearApiCache();
    localStorage.removeItem('gsvision_admin_token');
    sessionStorage.removeItem('gsvision_admin_token');
    setUser(null);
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
