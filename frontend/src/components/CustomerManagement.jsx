import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import '../styles/CustomerManagement.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

const createEmptyUpdatedData = () => ({
    email: '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    country: '',
    preferredContactMethod: ''
});

const CustomerManagement = () => {
    const { user } = useAuth();
    const [customers, setCustomers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [showUpdateModal, setShowUpdateModal] = useState(false);
    const [updatedData, setUpdatedData] = useState(createEmptyUpdatedData());
    const [showServiceHistory, setShowServiceHistory] = useState(false);
    const [serviceHistory, setServiceHistory] = useState([]);

    // Fetch all customers initially
    useEffect(() => {
        fetchAllCustomers();
    }, []);

    const fetchAllCustomers = async () => {
        setLoading(true);
        setError('');
        try {
            const response = await fetch(`${API_BASE_URL}/customers`, {
                headers: {
                    'Content-Type': 'application/json',
                    'X-User-Role': user?.role || 'UNKNOWN',
                    'X-User-Id': user?.userId || 'UNKNOWN'
                }
            });
            if (response.ok) {
                const data = await response.json();
                setCustomers(data);
            } else {
                setError('Failed to fetch customers');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async () => {
        if (!searchTerm.trim()) {
            fetchAllCustomers();
            return;
        }

        setLoading(true);
        setError('');
        try {
            const response = await fetch(`${API_BASE_URL}/customers/search/name?name=${encodeURIComponent(searchTerm)}`, {
                headers: {
                    'Content-Type': 'application/json',
                    'X-User-Role': user?.role || 'UNKNOWN',
                    'X-User-Id': user?.userId || 'UNKNOWN'
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                setCustomers(data);
            } else {
                setError('Search failed');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleViewServiceHistory = async (customer) => {
        setSelectedCustomer(customer);
        setLoading(true);
        try {
            // Get vehicles for this customer
            const vehiclesResponse = await fetch(`${API_BASE_URL}/vehicles/customer/${customer.customerId}`, {
                headers: {
                    'Content-Type': 'application/json',
                    'X-User-Role': user?.role || 'UNKNOWN',
                    'X-User-Id': user?.userId || 'UNKNOWN'
                }
            });
            
            if (vehiclesResponse.ok) {
                const vehicles = await vehiclesResponse.json();
                let history = [];

                // Get service history for each vehicle
                for (const vehicle of vehicles) {
                    const serviceResponse = await fetch(`${API_BASE_URL}/service-jobs/vehicle/${vehicle.vehicleId}`, {
                        headers: {
                            'Content-Type': 'application/json',
                            'X-User-Role': user?.role || 'UNKNOWN',
                            'X-User-Id': user?.userId || 'UNKNOWN'
                        }
                    });
                    if (serviceResponse.ok) {
                        const services = await serviceResponse.json();
                        history = [...history, {
                            vehicleRegistration: vehicle.vehicleRegistration,
                            services: services
                        }];
                    }
                }
                setServiceHistory(history);
                setShowServiceHistory(true);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateClick = (customer) => {
        setSelectedCustomer(customer);
        setUpdatedData({
            email: customer.user?.email || '',
            phone: customer.phone || '',
            address: customer.address || '',
            city: customer.city || '',
            postalCode: customer.postalCode || '',
            country: customer.country || '',
            preferredContactMethod: customer.preferredContactMethod || ''
        });
        setShowUpdateModal(true);
    };

    const handleUpdate = async () => {
        if (!selectedCustomer) return;

        setLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/customers/${selectedCustomer.customerId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'X-User-Role': user?.role || 'UNKNOWN',
                    'X-User-Id': user?.userId || 'UNKNOWN'
                },
                body: JSON.stringify({
                    ...updatedData,
                    user: {
                        email: updatedData.email
                    }
                })
            });

            if (response.ok) {
                setError('');
                setShowUpdateModal(false);
                setUpdatedData(createEmptyUpdatedData());
                fetchAllCustomers();
            } else {
                const errorData = await response.json().catch(() => null);
                setError(errorData?.message || 'Failed to update customer');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSoftDelete = async (customerId) => {
        if (!window.confirm('Are you sure you want to mark this customer as inactive? This action can be reversed.')) {
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/customers/${customerId}/soft`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'X-User-Role': user?.role || 'UNKNOWN',
                    'X-User-Id': user?.userId || 'UNKNOWN'
                }
            });

            if (response.ok) {
                setError('');
                fetchAllCustomers();
            } else {
                setError('Failed to soft delete customer');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleRestore = async (customerId) => {
        setLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}/customers/${customerId}/restore`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-User-Role': user?.role || 'UNKNOWN',
                    'X-User-Id': user?.userId || 'UNKNOWN'
                }
            });

            if (response.ok) {
                setError('');
                fetchAllCustomers();
            } else {
                setError('Failed to restore customer');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="customer-management-container">
            <h1>Customer Management</h1>

            {error && <div className="error-message">{error}</div>}

            {/* Search Section */}
            <div className="search-section">
                <input
                    type="text"
                    placeholder="Enter customer name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                    className="search-input"
                />
                <button onClick={handleSearch} disabled={loading} className="search-btn">
                    {loading ? 'Searching...' : 'Search'}
                </button>
                <button onClick={fetchAllCustomers} className="reset-btn">Reset</button>
            </div>

            {/* Loading State */}
            {loading && <div className="loading">Loading...</div>}

            {/* Customers Table */}
            <div className="customers-table-wrapper">
                <table className="customers-table">
                    <thead>
                        <tr>
                            <th>Customer ID</th>
                            <th>Name</th>
                            <th>Phone</th>
                            <th>City</th>
                            <th>Loyalty Points</th>
                            <th>Total Spent</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {customers.length === 0 ? (
                            <tr><td colSpan="7" className="no-data">No customers found</td></tr>
                        ) : (
                            customers.map(customer => (
                                <tr key={customer.customerId}>
                                    <td>{customer.customerId}</td>
                                    <td>{customer.user?.fullName || 'N/A'}</td>
                                    <td>{customer.phone}</td>
                                    <td>{customer.city || '-'}</td>
                                    <td>{customer.loyaltyPoints}</td>
                                    <td>${customer.totalSpent?.toFixed(2) || '0.00'}</td>
                                    <td className="actions">
                                        <button
                                            onClick={() => handleViewServiceHistory(customer)}
                                            className="btn btn-info"
                                            title="View service history"
                                        >
                                            History
                                        </button>
                                        <button
                                            onClick={() => handleUpdateClick(customer)}
                                            className="btn btn-update"
                                            title="Update customer details"
                                        >
                                            Update
                                        </button>
                                        <button
                                            onClick={() => handleSoftDelete(customer.customerId)}
                                            className="btn btn-delete"
                                            title="Mark as inactive"
                                        >
                                            Deactivate
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Update Modal */}
            {showUpdateModal && selectedCustomer && (
                <div className="modal-overlay" onClick={() => setShowUpdateModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <h2>Update Customer Information</h2>
                        <div className="form-group">
                            <label>Email:</label>
                            <input
                                type="email"
                                value={updatedData.email || ''}
                                onChange={(e) => setUpdatedData({...updatedData, email: e.target.value})}
                            />
                        </div>
                        <div className="form-group">
                            <label>Phone:</label>
                            <input
                                type="text"
                                value={updatedData.phone || ''}
                                onChange={(e) => setUpdatedData({...updatedData, phone: e.target.value})}
                            />
                        </div>
                        <div className="form-group">
                            <label>Address:</label>
                            <input
                                type="text"
                                value={updatedData.address || ''}
                                onChange={(e) => setUpdatedData({...updatedData, address: e.target.value})}
                            />
                        </div>
                        <div className="form-group">
                            <label>City:</label>
                            <input
                                type="text"
                                value={updatedData.city || ''}
                                onChange={(e) => setUpdatedData({...updatedData, city: e.target.value})}
                            />
                        </div>
                        <div className="form-group">
                            <label>Postal Code:</label>
                            <input
                                type="text"
                                value={updatedData.postalCode || ''}
                                onChange={(e) => setUpdatedData({...updatedData, postalCode: e.target.value})}
                            />
                        </div>
                        <div className="form-group">
                            <label>Country:</label>
                            <input
                                type="text"
                                value={updatedData.country || ''}
                                onChange={(e) => setUpdatedData({...updatedData, country: e.target.value})}
                            />
                        </div>
                        <div className="form-group">
                            <label>Preferred Contact Method:</label>
                            <select
                                value={updatedData.preferredContactMethod || ''}
                                onChange={(e) => setUpdatedData({...updatedData, preferredContactMethod: e.target.value})}
                            >
                                <option value="">Select...</option>
                                <option value="email">Email</option>
                                <option value="phone">Phone</option>
                                <option value="sms">SMS</option>
                            </select>
                        </div>
                        <div className="modal-buttons">
                            <button onClick={handleUpdate} className="btn-save">Save</button>
                            <button onClick={() => {
                                setShowUpdateModal(false);
                                setUpdatedData(createEmptyUpdatedData());
                            }} className="btn-cancel">Cancel</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Service History Modal */}
            {showServiceHistory && selectedCustomer && (
                <div className="modal-overlay" onClick={() => setShowServiceHistory(false)}>
                    <div className="modal-content service-history-modal" onClick={(e) => e.stopPropagation()}>
                        <h2>Service History - {selectedCustomer.user?.fullName}</h2>
                        <div className="service-history-content">
                            {serviceHistory.length === 0 ? (
                                <p>No service history available</p>
                            ) : (
                                serviceHistory.map((vh, idx) => (
                                    <div key={idx} className="vehicle-history">
                                        <h3>Vehicle: {vh.vehicleRegistration}</h3>
                                        {vh.services.length === 0 ? (
                                            <p>No services recorded</p>
                                        ) : (
                                            <table className="service-table">
                                                <thead>
                                                    <tr>
                                                        <th>Service ID</th>
                                                        <th>Service Type</th>
                                                        <th>Status</th>
                                                        <th>Date</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {vh.services.map(service => (
                                                        <tr key={service.serviceJobId}>
                                                            <td>{service.serviceJobId}</td>
                                                            <td>{service.serviceType}</td>
                                                            <td>{service.status}</td>
                                                            <td>{new Date(service.createdAt).toLocaleDateString()}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                        <button onClick={() => setShowServiceHistory(false)} className="btn-close">Close</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CustomerManagement;
