import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Manager Protected Route Component
 * 
 * Ensures that only MANAGER users can access manager-specific pages.
 * Non-manager users are redirected to home page.
 */
const AdminProtectedRoute = ({ children }) => {
  const { isManager, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  return isManager() ? children : <Navigate to="/login" replace />;
};

export default AdminProtectedRoute;
