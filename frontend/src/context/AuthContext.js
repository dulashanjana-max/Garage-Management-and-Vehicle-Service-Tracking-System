import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load user from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('authUser');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (err) {
        console.error('Failed to parse stored user:', err);
        localStorage.removeItem('authUser');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      const response = await fetch('http://localhost:8080/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error);
      }

      const userData = await response.json();
      setUser(userData);
      localStorage.setItem('authUser', JSON.stringify(userData));
      return { success: true, data: userData };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const signup = async (email, password, fullName, contactNumber, role, technicianId = null, isAdminCreating = false) => {
    try {
      const response = await fetch('http://localhost:8080/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Send user role in headers for RBAC validation (if user is logged in)
          'X-User-Role': user?.role || 'UNAUTHENTICATED',
          'X-User-Id': user?.userId || '0'
        },
        body: JSON.stringify({
          email,
          password,
          fullName,
          contactNumber,
          role,
          technicianId
        })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error);
      }

      const userData = await response.json();
      
      // Only auto-login the new user if they're registering themselves
      // When admin creates a user (isAdminCreating=true), keep current user logged in
      if (!isAdminCreating) {
        setUser(userData);
        localStorage.setItem('authUser', JSON.stringify(userData));
      }
      
      return { success: true, data: userData };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('authUser');
  };

  const isAuthenticated = () => user !== null;

  const isAdmin = () => user?.role === 'ADMIN';
  const isManager = () => user?.role === 'MANAGER';
  const isInventoryManager = () => user?.role === 'INVENTORY_MANAGER';
  const isMechanic = () => user?.role === 'MECHANIC';
  const isCustomer = () => user?.role === 'CUSTOMER';
  const canManageInventory = () => isManager() || isInventoryManager();

  const value = {
    user,
    loading,
    login,
    signup,
    logout,
    isAuthenticated,
    isAdmin,
    isManager,
    isInventoryManager,
    isMechanic,
    isCustomer,
    canManageInventory
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
