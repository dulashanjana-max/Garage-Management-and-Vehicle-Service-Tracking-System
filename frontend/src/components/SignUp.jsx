import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/Auth.css';

/**
 * Sign Up Component with Role-Based Access Control
 * 
 * Rules:
 * - If not authenticated: Can only create CUSTOMER accounts
 * - If Manager: Can create any role (CUSTOMER, MECHANIC, MANAGER, or use ManagerDashboard)
 * - If other roles: Redirected to home or shown error
 */
const SignUp = () => {
  const navigate = useNavigate();
  const { signup, isManager, user } = useAuth();
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    contactNumber: '',
    // If user is manager, allow role selection; otherwise default to CUSTOMER
    role: isManager() ? 'CUSTOMER' : 'CUSTOMER'
  });
  const [technicianId, setTechnicianId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validation
    const phoneDigits = formData.contactNumber.replace(/\D/g, '');

    if (!formData.email || !formData.password || !formData.fullName || !formData.contactNumber) {
      setError('Email, password, full name, and contact number are required');
      setLoading(false);
      return;
    }

    if (phoneDigits.length !== 10) {
      setError('Contact number must be exactly 10 digits');
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    if (formData.role === 'MECHANIC' && !technicianId) {
      setError('Technician ID is required for mechanics');
      setLoading(false);
      return;
    }

    const result = await signup(
      formData.email,
      formData.password,
      formData.fullName,
      formData.contactNumber,
      formData.role,
      formData.role === 'MECHANIC' ? technicianId : null
    );
    
    setLoading(false);

    if (result.success) {
      navigate('/service-dashboard');
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-logo">
          <h1>Theekshana Motors</h1>
          <p>Create Account</p>
        </div>

        <form onSubmit={handleSignUp} className="auth-form">
          <h2>Sign Up</h2>

          {error && <div className="auth-error">{error}</div>}

          {/* If non-manager trying to access signup, show info message */}
          {user && !isManager() && (
            <div className="auth-info">
              <p>⚠️ You can create a CUSTOMER account or contact your Manager to create a MANAGER/MECHANIC account.</p>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="fullName">Full Name</label>
            <input
              id="fullName"
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              placeholder="Enter your full name"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="contactNumber">Contact Number</label>
            <input
              id="contactNumber"
              type="tel"
              name="contactNumber"
              value={formData.contactNumber}
              onChange={handleChange}
              placeholder="Enter your contact number"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Enter a strong password (min 6 characters)"
              disabled={loading}
            />
          </div>

          {/* Show role selection only for MANAGER users */}
          {isManager() && (
            <>
              <div className="form-group">
                <label htmlFor="role">Account Type</label>
                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  disabled={loading}
                >
                  <option value="CUSTOMER">Customer</option>
                  <option value="MECHANIC">Mechanic</option>
                  <option value="MANAGER">Manager</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
            </>
          )}

          {/* For non-manager users, show read-only account type */}
          {!isManager() && (
            <div className="form-group">
              <label htmlFor="accountType">Account Type</label>
              <select id="accountType" disabled>
                <option>Customer</option>
              </select>
              <small>Contact your Manager to create other account types</small>
            </div>
          )}

          {/* Technician ID field for MECHANIC role */}
          {formData.role === 'MECHANIC' && (
            <div className="form-group">
              <label htmlFor="technicianId">Technician ID</label>
              <input
                id="technicianId"
                type="text"
                value={technicianId}
                onChange={(e) => setTechnicianId(e.target.value)}
                placeholder="Enter your unique technician ID"
                disabled={loading}
              />
              <small>This is a unique identifier assigned to you</small>
            </div>
          )}

          <button 
            type="submit" 
            className="auth-button"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Sign Up'}
          </button>

          <p className="auth-footer">
            Already have an account?{' '}
            <button
              type="button"
              className="auth-link"
              onClick={() => navigate('/login')}
              disabled={loading}
            >
              Login
            </button>
          </p>

          {/* Manager users - link to ManagerDashboard */}
          {isManager() && (
            <p className="auth-footer">
              <button
                type="button"
                className="auth-link"
                onClick={() => navigate('/manager/dashboard')}
                disabled={loading}
              >
                Go to Manager Dashboard
              </button>
            </p>
          )}
        </form>
      </div>
    </div>
  );
};

export default SignUp;
