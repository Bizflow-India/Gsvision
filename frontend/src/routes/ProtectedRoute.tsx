import React, { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute: React.FC = () => {
  const { user, loading } = useAuth();
  const [slowAuth, setSlowAuth] = useState(false);

  useEffect(() => {
    if (!loading) {
      setSlowAuth(false);
      return;
    }
    const timer = window.setTimeout(() => setSlowAuth(true), 3000);
    return () => window.clearTimeout(timer);
  }, [loading]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-300">Authenticating Company Administrator...</p>
          {slowAuth && (
            <p className="text-[11px] text-slate-400 max-w-sm">
              Connecting to Render backend server (first wake-up after sleep can take ~30–45 seconds)...
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};
