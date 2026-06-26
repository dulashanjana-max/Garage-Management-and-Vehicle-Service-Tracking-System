import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/AdminDashboard.css';

/**
 * Manager Dashboard Component
 * 
 * Allows MANAGER users to:
 * - Create MECHANIC accounts (Technicians)
 * - Create INVENTORY_MANAGER accounts
 * - Create RECEPTION accounts
 * - Create CUSTOMER accounts
 * - View security guidelines
 * 
 * Non-manager users are redirected to home
 */
const AdminDashboard = () => {
  const navigate = useNavigate();
  const { isManager, signup } = useAuth();

  const [activeTab, setActiveTab] = useState('create-technician');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    contactNumber: '',
  });
  const [technicianId, setTechnicianId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const getRoleLabel = (role) => {
    switch (role) {
      case 'MECHANIC':
        return 'Technician';
      case 'INVENTORY_MANAGER':
        return 'Inventory Manager';
      case 'RECEPTION':
        return 'Reception';
      default:
        return 'Customer';
    }
  };

  // Redirect if not manager
  useEffect(() => {
    if (!isManager()) {
      navigate('/login');
    }
  }, [isManager, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCreateUserWithRole = async (e, role) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const result = await signup(
        formData.email,
        formData.password,
        formData.fullName,
        formData.contactNumber,  // contactNumber parameter
        role,  // role parameter
        role === 'MECHANIC' ? technicianId : null,  // technicianId parameter
        true  // isAdminCreating = true, so manager stays logged in
      );

      if (result.success) {
        setSuccess(`${getRoleLabel(role)} account created successfully!`);
        
        // Clear form
        setFormData({
          email: '',
          password: '',
          fullName: '',
          contactNumber: '',
        });
        setTechnicianId('');

        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(result.error);
      }
      
      // IMPORTANT: Always reset loading state to re-enable button
      setLoading(false);
    } catch (err) {
      setError('Failed to create account: ' + err.message);
      setLoading(false);
    }
  };

  if (!isManager()) {
    return null;
  }

  return (
    <>
      <div className="admin-dashboard">
        {/* Dashboard Header */}
        <div className="dashboard-header">
          <div className="header-content">
            <h1>Manager Dashboard</h1>
            <p className="garage-name">Theekshana Motors</p>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className="admin-tabs">
          <button
            className={`tab-btn ${activeTab === 'create-technician' ? 'active' : ''}`}
            onClick={() => setActiveTab('create-technician')}
          >
            🔧 Add Technician
          </button>
          <button
            className={`tab-btn ${activeTab === 'create-inventory-manager' ? 'active' : ''}`}
            onClick={() => setActiveTab('create-inventory-manager')}
          >
            📦 Add Inventory Manager
          </button>
          <button
            className={`tab-btn ${activeTab === 'create-reception' ? 'active' : ''}`}
            onClick={() => setActiveTab('create-reception')}
          >
            ☎️ Add Reception
          </button>
          <button
            className={`tab-btn ${activeTab === 'create-customer' ? 'active' : ''}`}
            onClick={() => setActiveTab('create-customer')}
          >
            👤 Add Customer
          </button>
          <button
            className={`tab-btn ${activeTab === 'guidelines' ? 'active' : ''}`}
            onClick={() => setActiveTab('guidelines')}
          >
            📋 Guidelines
          </button>
        </div>

        {/* Content Area */}
        <div className="admin-content">
          {/* Create Technician Tab */}
          {activeTab === 'create-technician' && (
            <div className="form-card">
              <div className="card-header">
                <h2>🔧 Add New Technician</h2>
                <p>Create a technician account to assign service tasks and vehicle maintenance work.</p>
              </div>

              {error && <div className="alert alert-error">{error}</div>}
              {success && <div className="alert alert-success">{success}</div>}

              <form onSubmit={(e) => handleCreateUserWithRole(e, 'MECHANIC')} className="admin-form">
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="techFullName">Full Name *</label>
                    <input
                      id="techFullName"
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="Enter technician's full name"
                      disabled={loading}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="techEmail">Email Address *</label>
                    <input
                      id="techEmail"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="Enter technician's email"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="techPassword">Password *</label>
                    <input
                      id="techPassword"
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Minimum 6 characters"
                      disabled={loading}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="techContact">Contact Number *</label>
                    <input
                      id="techContact"
                      type="tel"
                      name="contactNumber"
                      value={formData.contactNumber}
                      onChange={handleChange}
                      placeholder="Enter 10-digit contact number"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="technicianId">Technician ID *</label>
                    <input
                      id="technicianId"
                      type="text"
                      value={technicianId}
                      onChange={(e) => setTechnicianId(e.target.value)}
                      placeholder="e.g., TECH001"
                      disabled={loading}
                      required
                    />
                    <small>Unique identifier for this technician</small>
                  </div>
                </div>

                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Creating...' : '✅ Create Technician'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'create-inventory-manager' && (
            <div className="form-card">
              <div className="card-header">
                <h2>📦 Add Inventory Manager</h2>
                <p>Create an inventory manager account to control Inventory and Suppliers modules.</p>
              </div>

              {error && <div className="alert alert-error">{error}</div>}
              {success && <div className="alert alert-success">{success}</div>}

              <form onSubmit={(e) => handleCreateUserWithRole(e, 'INVENTORY_MANAGER')} className="admin-form">
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="inventoryManagerFullName">Full Name *</label>
                    <input
                      id="inventoryManagerFullName"
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="Enter inventory manager full name"
                      disabled={loading}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="inventoryManagerEmail">Email Address *</label>
                    <input
                      id="inventoryManagerEmail"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="Enter inventory manager email"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="inventoryManagerPassword">Password *</label>
                    <input
                      id="inventoryManagerPassword"
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Minimum 6 characters"
                      disabled={loading}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="inventoryManagerContact">Contact Number *</label>
                    <input
                      id="inventoryManagerContact"
                      type="tel"
                      name="contactNumber"
                      value={formData.contactNumber}
                      onChange={handleChange}
                      placeholder="Enter 10-digit contact number"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Creating...' : '✅ Create Inventory Manager'}
                </button>
              </form>
            </div>
          )}

          {/* Create Reception Tab */}
          {activeTab === 'create-reception' && (
            <div className="form-card">
              <div className="card-header">
                <h2>☎️ Add New Reception Staff</h2>
                <p>Create a reception account for managing customer inquiries and scheduling.</p>
              </div>

              {error && <div className="alert alert-error">{error}</div>}
              {success && <div className="alert alert-success">{success}</div>}

              <form onSubmit={(e) => handleCreateUserWithRole(e, 'RECEPTION')} className="admin-form">
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="recFullName">Full Name *</label>
                    <input
                      id="recFullName"
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="Enter staff full name"
                      disabled={loading}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="recEmail">Email Address *</label>
                    <input
                      id="recEmail"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="Enter staff email"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="recPassword">Password *</label>
                    <input
                      id="recPassword"
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Minimum 6 characters"
                      disabled={loading}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="recContact">Contact Number *</label>
                    <input
                      id="recContact"
                      type="tel"
                      name="contactNumber"
                      value={formData.contactNumber}
                      onChange={handleChange}
                      placeholder="Enter 10-digit contact number"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Creating...' : '✅ Create Reception'}
                </button>
              </form>
            </div>
          )}

          {/* Create Customer Tab */}
          {activeTab === 'create-customer' && (
            <div className="form-card">
              <div className="card-header">
                <h2>👤 Add New Customer</h2>
                <p>Create a customer account to register vehicles and track service status.</p>
              </div>

              {error && <div className="alert alert-error">{error}</div>}
              {success && <div className="alert alert-success">{success}</div>}

              <form onSubmit={(e) => handleCreateUserWithRole(e, 'CUSTOMER')} className="admin-form">
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="custFullName">Full Name *</label>
                    <input
                      id="custFullName"
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="Enter customer full name"
                      disabled={loading}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="custEmail">Email Address *</label>
                    <input
                      id="custEmail"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="Enter customer email"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="custPassword">Password *</label>
                    <input
                      id="custPassword"
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Minimum 6 characters"
                      disabled={loading}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="custContact">Contact Number *</label>
                    <input
                      id="custContact"
                      type="tel"
                      name="contactNumber"
                      value={formData.contactNumber}
                      onChange={handleChange}
                      placeholder="Enter 10-digit contact number"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Creating...' : '✅ Create Customer'}
                </button>
              </form>
            </div>
          )}

          {/* Guidelines Tab */}
          {activeTab === 'guidelines' && (
            <div className="guidelines-container">
              <div className="guideline-card">
                <h3>🔐 Role Hierarchy</h3>
                <ul>
                  <li><strong>Manager:</strong> Can create all user types. Full system access.</li>
                  <li><strong>Inventory Manager:</strong> Can manage Inventory and Suppliers modules.</li>
                  <li><strong>Technician (Mechanic):</strong> Can manage assigned service tasks.</li>
                  <li><strong>Reception:</strong> Can manage customer inquiries and scheduling.</li>
                  <li><strong>Customer:</strong> Can register vehicles and track service status.</li>
                </ul>
              </div>

              <div className="guideline-card">
                <h3>🛡️ Security Features</h3>
                <ul>
                  <li>Passwords are bcrypt encrypted</li>
                  <li>Role-based access control (RBAC) enforced</li>
                  <li>Only managers can create accounts</li>
                  <li>All actions are logged for audit</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default AdminDashboard;
