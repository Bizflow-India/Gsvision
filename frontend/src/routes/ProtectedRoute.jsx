import React from 'react';

export default function ProtectedRoute({ children }) {
  // Direct admin access mode enabled - authentication bypassed
  return children;
}
