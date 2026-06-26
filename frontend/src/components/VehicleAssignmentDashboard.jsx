import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import '../styles/VehicleAssignmentDashboard.css';

const VehicleAssignmentDashboard = () => {
  const { isManager } = useAuth();
  const API_BASE_URL = 'http://localhost:8080/api';

  const [vehicles, setVehicles] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // UI State
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'assigned', 'unassigned'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [bulkHandoverName, setBulkHandoverName] = useState('');
  const [bulkHandoverIdCard, setBulkHandoverIdCard] = useState('');
  const [selectedVehicles, setSelectedVehicles] = useState(new Set());
  const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);
  const [showQuickAssignModal, setShowQuickAssignModal] = useState(false);
  const [quickAssignData, setQuickAssignData] = useState({ vehicleId: null, customerId: '' });
  const [quickHandoverName, setQuickHandoverName] = useState('');
  const [quickHandoverIdCard, setQuickHandoverIdCard] = useState('');

  useEffect(() => {
    fetchVehicles();
    fetchCustomers();
  }, []);

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/vehicles`);
      if (!response.ok) {
        throw new Error('Failed to fetch vehicles');
      }
      const data = await response.json();
      setVehicles(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching vehicles:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/customers`);
      if (!response.ok) {
        throw new Error('Failed to fetch customers');
      }
      const data = await response.json();
      console.log('Fetched customers:', data); // Debug log
      console.log('Number of customers:', data.length); // Debug log
      setCustomers(data);
    } catch (err) {
      console.error('Error fetching customers:', err);
      setError('Failed to load customers: ' + err.message);
    }
  };

  // Filter vehicles based on criteria
  const filteredVehicles = vehicles.filter(v => {
    const matchesFilter = 
      filterStatus === 'all' || 
      (filterStatus === 'assigned' && v.customerId) || 
      (filterStatus === 'unassigned' && !v.customerId);
    
    const matchesSearch = 
      v.vehicleRegistration.toLowerCase().includes(searchTerm.toLowerCase()) ||
      `${v.make} ${v.model}`.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  // Toggle vehicle selection
  const toggleVehicleSelection = (vehicleId) => {
    const newSelected = new Set(selectedVehicles);
    if (newSelected.has(vehicleId)) {
      newSelected.delete(vehicleId);
    } else {
      newSelected.add(vehicleId);
    }
    setSelectedVehicles(newSelected);
  };

  // Select/Deselect all visible vehicles
  const toggleSelectAll = () => {
    if (selectedVehicles.size === filteredVehicles.length) {
      setSelectedVehicles(new Set());
    } else {
      setSelectedVehicles(new Set(filteredVehicles.map(v => v.vehicleId)));
    }
  };

  // Bulk assign selected vehicles to a customer
  const handleBulkAssign = async () => {
    if (selectedVehicles.size === 0) {
      alert('Please select at least one vehicle');
      return;
    }

    if (!selectedCustomer) {
      alert('Please select a customer');
      return;
    }

    if (!bulkHandoverName.trim() || !bulkHandoverIdCard.trim()) {
      alert('Please enter handover person name and ID card number');
      return;
    }

    try {
      const customerId = parseInt(selectedCustomer);
      const vehicleIdArray = Array.from(selectedVehicles);

      // Update all selected vehicles
      const updatePromises = vehicleIdArray.map(vehicleId =>
        fetch(`${API_BASE_URL}/vehicles/${vehicleId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerId: customerId,
            handoverPersonName: bulkHandoverName.trim(),
            handoverPersonIdCard: bulkHandoverIdCard.trim()
          })
        })
      );

      const responses = await Promise.all(updatePromises);
      const failedCount = responses.filter(r => !r.ok).length;

      if (failedCount > 0) {
        alert(`Failed to assign ${failedCount} vehicle(s). Check console for details.`);
      } else {
        alert(`Successfully assigned ${vehicleIdArray.length} vehicle(s)!`);
        setSelectedVehicles(new Set());
        setSelectedCustomer('');
        setBulkHandoverName('');
        setBulkHandoverIdCard('');
        setShowBulkAssignModal(false);
        fetchVehicles();
      }
    } catch (err) {
      console.error('Error assigning vehicles:', err);
      alert('Error assigning vehicles: ' + err.message);
    }
  };

  // Save assignment and handover details for a single vehicle
  const handleQuickAssign = async () => {
    if (!quickAssignData.vehicleId) {
      alert('Please select a vehicle');
      return;
    }

    if (!quickHandoverName.trim() || !quickHandoverIdCard.trim()) {
      alert('Please enter handover person name and ID card number');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/vehicles/${quickAssignData.vehicleId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: quickAssignData.customerId ? parseInt(quickAssignData.customerId, 10) : null,
          handoverPersonName: quickHandoverName.trim(),
          handoverPersonIdCard: quickHandoverIdCard.trim()
        })
      });

      if (!response.ok) {
        throw new Error('Failed to assign vehicle');
      }

      setShowQuickAssignModal(false);
      setQuickAssignData({ vehicleId: null, customerId: '' });
      setQuickHandoverName('');
      setQuickHandoverIdCard('');
      fetchVehicles();
      alert('Vehicle handover details saved successfully!');
    } catch (err) {
      console.error('Error assigning vehicle:', err);
      alert('Error: ' + err.message);
    }
  };

  const openQuickAssignModal = (vehicle) => {
    setQuickAssignData({
      vehicleId: vehicle.vehicleId,
      customerId: vehicle.customerId ? String(vehicle.customerId) : ''
    });
    setQuickHandoverName(vehicle.handoverPersonName || '');
    setQuickHandoverIdCard(vehicle.handoverPersonIdCard || '');
    setShowQuickAssignModal(true);
  };

  const closeQuickAssignModal = () => {
    setShowQuickAssignModal(false);
    setQuickAssignData({ vehicleId: null, customerId: '' });
    setQuickHandoverName('');
    setQuickHandoverIdCard('');
  };

  const getCustomerName = (customerId) => {
    const customer = customers.find(c => c.customerId === customerId);
    return customer ? `${customer.user?.fullName || 'Unknown'} (${customer.user?.email || 'N/A'})` : 'Unassigned';
  };

  if (loading) {
    return <div className="vehicle-assignment loading">Loading vehicles...</div>;
  }

  return (
    <>
      <div className="vehicle-assignment">
        <div className="assignment-header">
          <h1>🚗 Vehicle Assignment Dashboard</h1>
          <p>Efficiently manage and assign vehicles to customers</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        {/* Controls */}
        <div className="assignment-controls">
          <div className="control-group">
            <div className="search-box">
              <input
                type="text"
                placeholder="Search by registration, make, or model..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="filter-buttons">
              <button
                className={`filter-btn ${filterStatus === 'all' ? 'active' : ''}`}
                onClick={() => setFilterStatus('all')}
              >
                All Vehicles ({vehicles.length})
              </button>
              <button
                className={`filter-btn ${filterStatus === 'assigned' ? 'active' : ''}`}
                onClick={() => setFilterStatus('assigned')}
              >
                Assigned ({vehicles.filter(v => v.customerId).length})
              </button>
              <button
                className={`filter-btn ${filterStatus === 'unassigned' ? 'active' : ''}`}
                onClick={() => setFilterStatus('unassigned')}
              >
                Unassigned ({vehicles.filter(v => !v.customerId).length})
              </button>
            </div>
          </div>

          {/* Bulk Assignment Controls */}
          {selectedVehicles.size > 0 && (
            <div className="bulk-assignment-controls">
              <span className="selection-info">
                {selectedVehicles.size} vehicle(s) selected
              </span>
              <button
                className="btn-bulk-assign"
                onClick={() => setShowBulkAssignModal(true)}
              >
                Assign Selected
              </button>
              <button
                className="btn-clear-selection"
                onClick={() => setSelectedVehicles(new Set())}
              >
                Clear Selection
              </button>
            </div>
          )}
        </div>

        {/* Bulk Assign Modal */}
        {showBulkAssignModal && (
          <div className="modal-overlay" onClick={() => setShowBulkAssignModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Assign {selectedVehicles.size} Vehicle(s) to Customer</h2>
                <button className="btn-close" onClick={() => setShowBulkAssignModal(false)}>✕</button>
              </div>
              
              <div className="modal-body">
                <div className="form-group">
                  <label>Select Customer</label>
                  <select
                    value={selectedCustomer}
                    onChange={(e) => setSelectedCustomer(e.target.value)}
                  >
                    <option value="">-- Select a Customer --</option>
                    {customers.map(customer => (
                      <option key={customer.customerId} value={customer.customerId}>
                        {customer.user?.fullName || 'Unknown'} ({customer.user?.email || 'N/A'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Handover Person Name</label>
                  <input
                    type="text"
                    value={bulkHandoverName}
                    onChange={(e) => setBulkHandoverName(e.target.value)}
                    placeholder="Enter person name"
                  />
                </div>

                <div className="form-group">
                  <label>Handover Person ID Card Number</label>
                  <input
                    type="text"
                    value={bulkHandoverIdCard}
                    onChange={(e) => setBulkHandoverIdCard(e.target.value)}
                    placeholder="Enter NIC / ID card number"
                  />
                </div>

                <div className="selected-vehicles-preview">
                  <h3>Vehicles to be assigned:</h3>
                  <ul>
                    {Array.from(selectedVehicles).map(vehicleId => {
                      const vehicle = vehicles.find(v => v.vehicleId === vehicleId);
                      return (
                        <li key={vehicleId}>
                          {vehicle.vehicleRegistration} - {vehicle.make} {vehicle.model}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              <div className="modal-footer">
                <button className="btn-cancel" onClick={() => setShowBulkAssignModal(false)}>
                  Cancel
                </button>
                <button
                  className="btn-confirm"
                  onClick={handleBulkAssign}
                  disabled={!selectedCustomer || !bulkHandoverName.trim() || !bulkHandoverIdCard.trim()}
                >
                  Assign to Customer
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Assign Modal */}
        {showQuickAssignModal && (
          <div className="modal-overlay" onClick={closeQuickAssignModal}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Vehicle Handover Details</h2>
                <button className="btn-close" onClick={closeQuickAssignModal}>✕</button>
              </div>

              <div className="modal-body">
                <div className="form-group">
                  <label>Assign Customer (Optional)</label>
                  <select
                    value={quickAssignData.customerId}
                    onChange={(e) => setQuickAssignData(prev => ({ ...prev, customerId: e.target.value }))}
                  >
                    <option value="">-- Not Assigned --</option>
                    {customers.map(customer => (
                      <option key={customer.customerId} value={customer.customerId}>
                        {customer.user?.fullName || 'Unknown'} ({customer.user?.email || 'N/A'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Handover Person Name</label>
                  <input
                    type="text"
                    value={quickHandoverName}
                    onChange={(e) => setQuickHandoverName(e.target.value)}
                    placeholder="Enter person name"
                  />
                </div>

                <div className="form-group">
                  <label>Handover Person ID Card Number</label>
                  <input
                    type="text"
                    value={quickHandoverIdCard}
                    onChange={(e) => setQuickHandoverIdCard(e.target.value)}
                    placeholder="Enter NIC / ID card number"
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button className="btn-cancel" onClick={closeQuickAssignModal}>Cancel</button>
                <button
                  className="btn-confirm"
                  onClick={handleQuickAssign}
                  disabled={!quickHandoverName.trim() || !quickHandoverIdCard.trim()}
                >
                  Confirm Assignment
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Vehicles Table */}
        <div className="vehicles-table-container">
          {filteredVehicles.length === 0 ? (
            <div className="no-results">No vehicles found. Try adjusting your filters.</div>
          ) : (
            <table className="vehicles-table">
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      checked={selectedVehicles.size === filteredVehicles.length && filteredVehicles.length > 0}
                      onChange={toggleSelectAll}
                      title="Select all visible vehicles"
                    />
                  </th>
                  <th>Registration</th>
                  <th>Vehicle</th>
                  <th>Year</th>
                  <th>Current Customer</th>
                  <th>Handover Person Name</th>
                  <th>Handover Person ID</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredVehicles.map(vehicle => (
                  <tr key={vehicle.vehicleId} className={selectedVehicles.has(vehicle.vehicleId) ? 'selected' : ''}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedVehicles.has(vehicle.vehicleId)}
                        onChange={() => toggleVehicleSelection(vehicle.vehicleId)}
                      />
                    </td>
                    <td className="registration">
                      <strong>{vehicle.vehicleRegistration}</strong>
                    </td>
                    <td>
                      {vehicle.make} {vehicle.model}
                    </td>
                    <td>{vehicle.year}</td>
                    <td className={`customer-cell ${vehicle.customerId ? 'assigned' : 'unassigned'}`}>
                      {getCustomerName(vehicle.customerId)}
                    </td>
                    <td>{vehicle.handoverPersonName || '-'}</td>
                    <td>{vehicle.handoverPersonIdCard || '-'}</td>
                    <td className="actions-cell">
                      <button
                        className="btn-handover"
                        onClick={() => openQuickAssignModal(vehicle)}
                        title="Add/edit handover details"
                      >
                        Handover
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Stats Footer */}
        <div className="assignment-stats">
          <div className="stat">
            <span className="stat-label">Total Vehicles:</span>
            <span className="stat-value">{vehicles.length}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Assigned:</span>
            <span className="stat-value">{vehicles.filter(v => v.customerId).length}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Unassigned:</span>
            <span className="stat-value">{vehicles.filter(v => !v.customerId).length}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Coverage:</span>
            <span className="stat-value">
              {vehicles.length > 0 ? ((vehicles.filter(v => v.customerId).length / vehicles.length * 100).toFixed(1) + '%') : 'N/A'}
            </span>
          </div>
        </div>
      </div>
    </>
  );
};

export default VehicleAssignmentDashboard;
