import React, { createContext, useContext, useState } from 'react';

const DEFAULT_ADMIN = {
  id: 'admin_default',
  name: 'GS Vision Admin',
  email: 'admin@gsvision.com',
  role: 'SUPER_ADMIN'
};

const DEFAULT_TOKEN = 'mock_admin_token_bypass_auth_2026';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(() => {
    try {
      const saved = localStorage.getItem('gs_vision_admin_user');
      return saved ? JSON.parse(saved) : DEFAULT_ADMIN;
    } catch {
      return DEFAULT_ADMIN;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('gs_vision_admin_token') || DEFAULT_TOKEN;
  });

  // Direct login without backend dependency
  const login = async (email, password) => {
    const loggedAdmin = {
      ...DEFAULT_ADMIN,
      email: email || DEFAULT_ADMIN.email
    };
    localStorage.setItem('gs_vision_admin_token', DEFAULT_TOKEN);
    localStorage.setItem('gs_vision_admin_user', JSON.stringify(loggedAdmin));
    setToken(DEFAULT_TOKEN);
    setAdmin(loggedAdmin);
    return { success: true, token: DEFAULT_TOKEN, admin: loggedAdmin };
  };

  const logout = () => {
    localStorage.removeItem('gs_vision_admin_token');
    localStorage.removeItem('gs_vision_admin_user');
    setAdmin(DEFAULT_ADMIN);
    setToken(DEFAULT_TOKEN);
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        token,
        isAuthenticated: true,
        loading: false,
        login,
        logout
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
