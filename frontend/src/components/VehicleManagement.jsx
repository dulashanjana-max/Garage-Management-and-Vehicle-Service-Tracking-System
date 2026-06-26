import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { makes, getModelsByMake } from '../data/vehicleData';
import '../styles/VehicleManagement.css';

// Function to generate a random VIN (17 characters)
const generateVIN = () => {
  // VIN format: 17-character alphanumeric code
  // Excludes I, O, Q as per VIN standard
  const validChars = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789';
  let vin = '';
  for (let i = 0; i < 17; i++) {
    vin += validChars.charAt(Math.floor(Math.random() * validChars.length));
  }
  return vin;
};

const VehicleManagement = () => {
  const { isManager, isMechanic, user } = useAuth();
  const API_BASE_URL = 'http://localhost:8080/api';
  const formRef = useRef(null);
  const isCustomer = user?.role === 'CUSTOMER';
  const canCreateVehicle = isManager() || isCustomer;
  const canUpdateMileage = isManager() || isMechanic();
  const isMileageOnlyEditor = isMechanic() && !isManager();

  const [vehicles, setVehicles] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingVehicleId, setEditingVehicleId] = useState(null);
  const [customerSearchInput, setCustomerSearchInput] = useState('');
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [availableModels, setAvailableModels] = useState([]);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyVehicle, setHistoryVehicle] = useState(null);
  const [vehicleHistory, setVehicleHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [vehicleSearchTerm, setVehicleSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  
  const initialFormData = {
    vehicleRegistration: '',
    customerId: null, // Optional customer ID
    make: '',
    model: '',
    year: new Date().getFullYear(),
    vin: '',
    color: '',
    engineType: '',
    fuelType: 'PETROL',
    transmission: 'MANUAL',
    mileage: 0
  };

  const [formData, setFormData] = useState(initialFormData);

  // Fetch vehicles and customers on component mount or when user changes
  useEffect(() => {
    fetchVehicles();
    fetchCustomers();
  }, [user]);

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      let url = `${API_BASE_URL}/vehicles`;
      
      // Use customer-specific endpoint for customers
      if (user?.role === 'CUSTOMER' && user?.customerId) {
        url = `${API_BASE_URL}/vehicles/customer/${user.customerId}`;
      }
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Failed to fetch vehicles');
      }
      const data = await response.json();
      setVehicles(Array.isArray(data) ? data : []);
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
      setCustomers(data);
    } catch (err) {
      console.error('Error fetching customers:', err);
      // Non-critical error - customers are optional
    }
  };

  const resetForm = () => {
    // Reset form state
    setFormData(initialFormData);
    setCustomerSearchInput('');
    setFilteredCustomers([]);
    setShowCustomerDropdown(false);
    // Reset HTML form elements
    if (formRef.current) {
      formRef.current.reset();
    }
  };

  const getCustomerDisplayLabel = (customerId) => {
    if (!customerId) {
      return '';
    }

    const customer = customers.find((item) => item.customerId === customerId);
    if (!customer) {
      return `Customer ID: ${customerId}`;
    }

    return `${customer.user?.fullName || 'Unknown'} (${customer.user?.email || 'N/A'})`;
  };

  const validateVehicleForm = () => {
    if (!formData.vehicleRegistration || !formData.vehicleRegistration.trim()) {
      alert('Please enter Vehicle Registration Number');
      return false;
    }
    if (!formData.make || !formData.make.trim()) {
      alert('Please enter Make (e.g., Toyota, Honda)');
      return false;
    }
    if (!formData.model || !formData.model.trim()) {
      alert('Please enter Model (e.g., Corolla, Civic)');
      return false;
    }
    if (!formData.year || formData.year < 1900 || formData.year > new Date().getFullYear() + 1) {
      alert('Please enter a valid Year');
      return false;
    }

    return true;
  };

  const openCreateForm = () => {
    setEditingVehicleId(null);
    resetForm();
    // Auto-generate VIN for new vehicle
    setFormData(prev => ({
      ...prev,
      customerId: isCustomer ? user?.customerId ?? null : prev.customerId,
      vin: generateVIN()
    }));
    if (isCustomer) {
      setCustomerSearchInput(getCustomerDisplayLabel(user?.customerId));
    }
    setShowCreateForm(true);
  };

  const handleEditVehicle = (vehicle) => {
    setEditingVehicleId(vehicle.vehicleId);
    setFormData({
      vehicleRegistration: vehicle.vehicleRegistration || '',
      customerId: vehicle.customerId ?? null,
      make: vehicle.make || '',
      model: vehicle.model || '',
      year: vehicle.year || new Date().getFullYear(),
      vin: vehicle.vin || '',
      color: vehicle.color || '',
      engineType: vehicle.engineType || '',
      fuelType: vehicle.fuelType || 'PETROL',
      transmission: vehicle.transmission || 'MANUAL',
      mileage: vehicle.mileage || 0
    });
    // Update available models for the selected make
    const models = getModelsByMake(vehicle.make || '');
    setAvailableModels(models);
    setCustomerSearchInput(getCustomerDisplayLabel(vehicle.customerId));
    setFilteredCustomers([]);
    setShowCustomerDropdown(false);
    setShowCreateForm(true);
  };

  const handleMileageUpdate = (vehicle) => {
    handleEditVehicle(vehicle);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    let parsedValue = value;
    if (name === 'year' || name === 'mileage' || name === 'customerId') {
      parsedValue = value ? parseInt(value) : (name === 'customerId' ? null : 0);
    }
    
    // When make changes, update available models and reset model
    if (name === 'make') {
      const models = getModelsByMake(value);
      setAvailableModels(models);
      setFormData(prev => ({
        ...prev,
        [name]: parsedValue,
        model: '' // Reset model when make changes
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: parsedValue
      }));
    }
  };

  const handleCustomerSearch = (e) => {
    const searchValue = e.target.value.toLowerCase();
    setCustomerSearchInput(e.target.value);
    setShowCustomerDropdown(true);

    if (searchValue.trim() === '') {
      setFilteredCustomers([]);
    } else {
      const filtered = customers.filter(customer => 
        (customer.user?.fullName || '').toLowerCase().includes(searchValue) ||
        (customer.user?.email || '').toLowerCase().includes(searchValue)
      );
      setFilteredCustomers(filtered);
    }
  };

  const handleSelectCustomer = (customer) => {
    setFormData(prev => ({
      ...prev,
      customerId: customer.customerId
    }));
    setCustomerSearchInput(`${customer.user?.fullName || 'Unknown'} (${customer.user?.email || 'N/A'})`);
    setShowCustomerDropdown(false);
    setFilteredCustomers([]);
  };

  const handleClearCustomer = () => {
    setFormData(prev => ({
      ...prev,
      customerId: null
    }));
    setCustomerSearchInput('');
    setFilteredCustomers([]);
  };

  const handleSaveVehicle = async (e) => {
    e.preventDefault();

    if (!validateVehicleForm()) {
      return;
    }

    const isEditing = editingVehicleId !== null;
    const requestUrl = isEditing
      ? `${API_BASE_URL}/vehicles/${editingVehicleId}`
      : `${API_BASE_URL}/vehicles`;
    const requestMethod = isEditing ? 'PUT' : 'POST';
    const successMessage = isEditing
      ? (isMileageOnlyEditor ? 'Vehicle mileage updated successfully!' : 'Vehicle updated successfully!')
      : 'Vehicle created successfully!';

    console.log(`=== VEHICLE ${isEditing ? 'UPDATE' : 'CREATION'} STARTED ===`);
    console.log('Form Data Being Submitted:', JSON.stringify(formData, null, 2));

    try {
      console.log(`Making ${requestMethod} request to: ${requestUrl}`);
      
      const response = await fetch(requestUrl, {
        method: requestMethod,
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || '',
          'X-User-Id': user?.userId ? String(user.userId) : '0',
          'X-User-Customer-Id': user?.customerId ? String(user.customerId) : ''
        },
        body: JSON.stringify(
          isMileageOnlyEditor
            ? { mileage: formData.mileage }
            : {
                ...formData,
                customerId: isCustomer ? user?.customerId ?? null : formData.customerId
              }
        )
      });

      console.log('Response received:');
      console.log('  Status Code:', response.status);
      console.log('  Status Text:', response.statusText);

      let errorMessage = isEditing ? 'Failed to update vehicle' : 'Failed to create vehicle';
      let data = null;

      const responseText = await response.text();
      console.log('  Response Body:', responseText);

      try {
        data = responseText ? JSON.parse(responseText) : null;
        console.log('  Parsed Response:', data);
        
        if (data && data.message) {
          errorMessage = data.message;
        }
      } catch (parseError) {
        console.error('Error parsing response JSON:', parseError);
        errorMessage = responseText || response.statusText || 'Unknown error occurred';
      }

      if (!response.ok) {
        console.error('Request failed with status:', response.status);
        console.error('Error message:', errorMessage);
        throw new Error(errorMessage);
      }

      console.log(`Vehicle ${isEditing ? 'updated' : 'created'} successfully!`);
      console.log('Returned Vehicle Data:', data);

      if (data && data.vehicleId) {
        setVehicles((currentVehicles) => {
          if (isEditing) {
            return currentVehicles.map((vehicle) =>
              vehicle.vehicleId === data.vehicleId ? data : vehicle
            );
          }

          return [...currentVehicles, data];
        });
      } else {
        console.warn('Vehicle response missing vehicleId:', data);
        fetchVehicles();
      }
      
      resetForm();
      setEditingVehicleId(null);
      setShowCreateForm(false);
      alert(successMessage);
    } catch (err) {
      console.error(`=== VEHICLE ${isEditing ? 'UPDATE' : 'CREATION'} ERROR ===`);
      console.error('Error details:', err);
      console.error('Error message:', err.message);
      console.error('Error stack:', err.stack);
      alert(`Error: ${err.message}`);
    }
  };

  const handleCancelForm = () => {
    resetForm();
    setEditingVehicleId(null);
    setShowCreateForm(false);
  };

  const handleToggleForm = () => {
    if (showCreateForm) {
      handleCancelForm();
    } else {
      openCreateForm();
    }
  };

  const handleDeleteVehicle = async (vehicleId) => {
    if (!window.confirm('Are you sure you want to delete this vehicle?')) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/vehicles/${vehicleId}`, {
        method: 'DELETE',
        headers: {
          'X-User-Role': user?.role || '',
          'X-User-Id': user?.userId ? String(user.userId) : '0',
          'X-User-Customer-Id': user?.customerId ? String(user.customerId) : ''
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete vehicle');
      }

      setVehicles(vehicles.filter(v => v.vehicleId !== vehicleId));
      alert('Vehicle deleted successfully!');
    } catch (err) {
      console.error('Error deleting vehicle:', err);
      alert(`Error: ${err.message}`);
    }
  };

  const handleArchiveVehicle = async (vehicleId) => {
    if (!window.confirm('Archive this vehicle? It will be hidden from active vehicle views.')) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/vehicles/${vehicleId}/archive`, {
        method: 'PUT',
        headers: {
          'X-User-Role': user?.role || '',
          'X-User-Id': user?.userId ? String(user.userId) : '0',
          'X-User-Customer-Id': user?.customerId ? String(user.customerId) : ''
        }
      });

      if (!response.ok) {
        throw new Error('Failed to archive vehicle');
      }

      setVehicles((currentVehicles) =>
        currentVehicles.map((vehicle) =>
          vehicle.vehicleId === vehicleId ? { ...vehicle, isActive: false } : vehicle
        )
      );
      alert('Vehicle archived successfully!');
    } catch (err) {
      console.error('Error archiving vehicle:', err);
      alert(`Error: ${err.message}`);
    }
  };

  const handleRestoreVehicle = async (vehicleId) => {
    if (!window.confirm('Restore this vehicle to active vehicles?')) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/vehicles/${vehicleId}/restore`, {
        method: 'PUT',
        headers: {
          'X-User-Role': user?.role || '',
          'X-User-Id': user?.userId ? String(user.userId) : '0',
          'X-User-Customer-Id': user?.customerId ? String(user.customerId) : ''
        }
      });

      if (!response.ok) {
        throw new Error('Failed to restore vehicle');
      }

      setVehicles((currentVehicles) =>
        currentVehicles.map((vehicle) =>
          vehicle.vehicleId === vehicleId ? { ...vehicle, isActive: true } : vehicle
        )
      );
      alert('Vehicle restored successfully!');
    } catch (err) {
      console.error('Error restoring vehicle:', err);
      alert(`Error: ${err.message}`);
    }
  };

  const formatHistoryDate = (service) => {
    const rawDate = service.completionDate || service.updatedAt || service.createdAt;
    if (!rawDate) {
      return 'N/A';
    }

    try {
      return new Date(rawDate).toLocaleDateString();
    } catch (err) {
      return 'N/A';
    }
  };

  const getHistoryTitle = (service) => {
    const description = service.description?.trim();
    if (description) {
      return description;
    }

    const taskDescriptions = (service.tasks || [])
      .map(task => task.taskDescription || task.description)
      .filter(Boolean);

    const fullServiceTask = taskDescriptions.find(task => task.toLowerCase().includes('full service'));
    if (fullServiceTask) {
      return fullServiceTask;
    }

    if (service.replacedParts?.trim()) {
      return 'Parts Replacement / Repair';
    }

    return 'Service Job';
  };

  const getHistoryServiceType = (service) => getHistoryTitle(service);

  const handleViewHistory = async (vehicle) => {
    try {
      setHistoryVehicle(vehicle);
      setShowHistoryModal(true);
      setHistoryLoading(true);

      const url = isCustomer
        ? `${API_BASE_URL}/service-jobs/customer/${user.customerId}/vehicle/${vehicle.vehicleId}/history`
        : `${API_BASE_URL}/service-jobs/vehicle/${vehicle.vehicleId}`;

      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || '',
          'X-User-Id': user?.userId ? String(user.userId) : '0',
          'X-User-Customer-Id': user?.customerId ? String(user.customerId) : ''
        }
      });

      if (!response.ok) {
        throw new Error('Failed to load service history');
      }

      const data = await response.json();
      setVehicleHistory(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching vehicle history:', err);
      setVehicleHistory([]);
      alert(`Error: ${err.message}`);
    } finally {
      setHistoryLoading(false);
    }
  };

  const closeHistoryModal = () => {
    setShowHistoryModal(false);
    setHistoryVehicle(null);
    setVehicleHistory([]);
    setHistoryLoading(false);
  };

  const filteredVehicleList = vehicles.filter((vehicle) => {
    if (statusFilter === 'active' && vehicle.isActive === false) {
      return false;
    }

    if (statusFilter === 'archived' && vehicle.isActive !== false) {
      return false;
    }

    const keyword = vehicleSearchTerm.trim().toLowerCase();
    if (!keyword) {
      return true;
    }

    return (vehicle.vehicleRegistration || '').toLowerCase().includes(keyword);
  });

  if (loading) {
    return <div className="vehicle-management loading">Loading vehicles...</div>;
  }

  return (
    <>
      <div className="vehicle-management">
      <div className="vehicle-header">
        <h1>Vehicle Management</h1>
        {canCreateVehicle && (
          <button 
            className="btn-create-vehicle"
            onClick={handleToggleForm}
          >
            {showCreateForm ? '✕ Cancel' : '+ Add New Vehicle'}
          </button>
        )}
      </div>

      {(user?.role === 'CUSTOMER' || user?.role === 'MANAGER' || user?.role === 'MECHANIC' || user?.role === 'INVENTORY_MANAGER') && (
        <div className="info-message">
          {user?.role === 'CUSTOMER' ? (
            <>📋 Showing your registered vehicles. You can add your own vehicle and track bookings.</>
          ) : isMechanic() ? (
            <>📋 Showing registered vehicles. Technicians can update vehicle mileage for service work.</>
          ) : (
            <>📋 Showing all registered garage vehicles. Managers can add/edit vehicle entries, and customers can view their vehicles.</>
          )}
        </div>
      )}

      <div className="vehicle-search-section">
        <input
          type="text"
          className="vehicle-search-input"
          placeholder="Search by vehicle number..."
          value={vehicleSearchTerm}
          onChange={(e) => setVehicleSearchTerm(e.target.value)}
        />
        {vehicleSearchTerm.trim() && (
          <button
            type="button"
            className="vehicle-search-clear-btn"
            onClick={() => setVehicleSearchTerm('')}
          >
            Clear
          </button>
        )}
      </div>

      {isManager() && (
        <div className="vehicle-filter-buttons">
          <button
            type="button"
            className={`vehicle-filter-btn ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            All ({vehicles.length})
          </button>
          <button
            type="button"
            className={`vehicle-filter-btn ${statusFilter === 'active' ? 'active' : ''}`}
            onClick={() => setStatusFilter('active')}
          >
            Active ({vehicles.filter(v => v.isActive !== false).length})
          </button>
          <button
            type="button"
            className={`vehicle-filter-btn ${statusFilter === 'archived' ? 'active' : ''}`}
            onClick={() => setStatusFilter('archived')}
          >
            Archived ({vehicles.filter(v => v.isActive === false).length})
          </button>
        </div>
      )}

      {error && <div className="error-message">{error}</div>}

      {showCreateForm && (canCreateVehicle || isMileageOnlyEditor) && (
        <div className="create-form-container">
          <h2>
            {editingVehicleId !== null
              ? (isMileageOnlyEditor ? 'Update Vehicle Mileage' : 'Edit Vehicle')
              : 'Add New Vehicle'}
          </h2>
          <form ref={formRef} onSubmit={handleSaveVehicle} className="vehicle-form" autoComplete="off" noValidate>
            {isMileageOnlyEditor ? (
              <>
                <div className="form-group">
                  <label>Vehicle Registration</label>
                  <input type="text" value={formData.vehicleRegistration} readOnly />
                </div>
                <div className="form-group">
                  <label>Vehicle</label>
                  <input type="text" value={`${formData.make} ${formData.model} ${formData.year}`.trim()} readOnly />
                </div>
                <div className="form-group">
                  <label htmlFor="mileage">Mileage (km)</label>
                  <input
                    id="mileage"
                    type="number"
                    name="mileage"
                    value={formData.mileage}
                    onChange={handleInputChange}
                    min="0"
                    autoComplete="off"
                    required
                  />
                </div>
                <div className="form-actions">
                  <button type="submit" className="btn-submit">Update Mileage</button>
                  <button 
                    type="button" 
                    className="btn-cancel"
                    onClick={handleCancelForm}
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <>
            <div className="form-group">
              <label htmlFor="vehicleRegistration">Vehicle Registration *</label>
              <input
                id="vehicleRegistration"
                type="text"
                name="vehicleRegistration"
                value={formData.vehicleRegistration}
                onChange={handleInputChange}
                placeholder="e.g., ABC 1234"
                autoComplete="off"
                required
              />
            </div>

            {!isCustomer ? (
              <div className="form-group">
                <label htmlFor="customerSearch">Assign to Customer</label>
                <div className="customer-search-container">
                  <input
                    id="customerSearch"
                    type="text"
                    value={customerSearchInput}
                    onChange={handleCustomerSearch}
                    onFocus={() => setShowCustomerDropdown(true)}
                    placeholder="Search and type customer name or email..."
                    autoComplete="off"
                  />
                  {customerSearchInput && (
                    <button
                      type="button"
                      className="clear-btn"
                      onClick={handleClearCustomer}
                      title="Clear selection"
                    >
                      ✕
                    </button>
                  )}
                  {showCustomerDropdown && (
                    <div className="customer-dropdown">
                      {filteredCustomers.length > 0 ? (
                        filteredCustomers.map(customer => (
                          <div
                            key={customer.customerId}
                            className="customer-option"
                            onClick={() => handleSelectCustomer(customer)}
                          >
                            <div className="customer-name">{customer.user?.fullName || 'Unknown'}</div>
                            <div className="customer-email">{customer.user?.email || 'N/A'}</div>
                          </div>
                        ))
                      ) : customerSearchInput ? (
                        <div className="no-results">No customers found</div>
                      ) : (
                        <div className="no-results">Start typing to search customers...</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="form-group">
                <label>Customer</label>
                <input
                  type="text"
                  value={getCustomerDisplayLabel(user?.customerId) || 'Your account'}
                  readOnly
                />
              </div>
            )}

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="make">Make *</label>
                <select
                  id="make"
                  name="make"
                  value={formData.make}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select Make</option>
                  {makes.map(make => (
                    <option key={make} value={make}>
                      {make}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="model">Model *</label>
                <select
                  id="model"
                  name="model"
                  value={formData.model}
                  onChange={handleInputChange}
                  required
                  disabled={!formData.make}
                >
                  <option value="">
                    {formData.make ? 'Select Model' : 'Select Make first'}
                  </option>
                  {availableModels.map(model => (
                    <option key={model} value={model}>
                      {model}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="year">Year</label>
                <input
                  id="year"
                  type="number"
                  name="year"
                  value={formData.year}
                  onChange={handleInputChange}
                  min="1990"
                  max={new Date().getFullYear()}
                />
              </div>
              <div className="form-group">
                <label htmlFor="color">Color</label>
                <input
                  id="color"
                  type="text"
                  name="color"
                  value={formData.color}
                  onChange={handleInputChange}
                  placeholder="e.g., Silver"
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="fuelType">Fuel Type</label>
                <select id="fuelType" name="fuelType" value={formData.fuelType} onChange={handleInputChange}>
                  <option value="PETROL">Petrol</option>
                  <option value="DIESEL">Diesel</option>
                  <option value="HYBRID">Hybrid</option>
                  <option value="ELECTRIC">Electric</option>
                  <option value="LPG">LPG</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="transmission">Transmission</label>
                <select id="transmission" name="transmission" value={formData.transmission} onChange={handleInputChange}>
                  <option value="MANUAL">Manual</option>
                  <option value="AUTOMATIC">Automatic</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="mileage">Mileage (km)</label>
                <input
                  id="mileage"
                  type="number"
                  name="mileage"
                  value={formData.mileage}
                  onChange={handleInputChange}
                  min="0"
                  autoComplete="off"
                />
              </div>
              <div className="form-group">
                <label htmlFor="vin">VIN</label>
                <div className="vin-input-group">
                  <input
                    id="vin"
                    type="text"
                    name="vin"
                    value={formData.vin}
                    onChange={handleInputChange}
                    placeholder="Vehicle Identification Number"
                    autoComplete="off"
                    readOnly
                  />
                  <button
                    type="button"
                    className="btn-generate-vin"
                    onClick={() => setFormData(prev => ({ ...prev, vin: generateVIN() }))}
                    title="Generate a new VIN"
                  >
                    🔄 Generate
                  </button>
                </div>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-submit">
                {editingVehicleId !== null ? 'Save Changes' : 'Create Vehicle'}
              </button>
              <button 
                type="button" 
                className="btn-cancel"
                onClick={handleCancelForm}
              >
                Cancel
              </button>
            </div>
              </>
            )}
          </form>
        </div>
      )}

      <div className="vehicles-grid">
        {filteredVehicleList.length === 0 ? (
          <div className="no-vehicles">
            <p>
              {vehicleSearchTerm.trim()
                ? 'No vehicles match that number.'
                : 'No vehicles found. Start by adding a new vehicle.'}
            </p>
          </div>
        ) : (
          filteredVehicleList.map(vehicle => (
            <div key={vehicle.vehicleId} className="vehicle-card">
              <div className="vehicle-card-header">
                <h3>{vehicle.vehicleRegistration}</h3>
                {isManager() && (
                  <div className="vehicle-card-actions">
                    <button
                      className="btn-edit"
                      onClick={() => handleEditVehicle(vehicle)}
                      title="Edit vehicle"
                    >
                      Edit
                    </button>
                    {vehicle.isActive !== false && (
                      <button
                        className="btn-archive"
                        onClick={() => handleArchiveVehicle(vehicle.vehicleId)}
                        title="Archive vehicle"
                      >
                        Archive
                      </button>
                    )}
                    {vehicle.isActive === false && (
                      <button
                        className="btn-restore"
                        onClick={() => handleRestoreVehicle(vehicle.vehicleId)}
                        title="Restore vehicle"
                      >
                        Restore
                      </button>
                    )}
                    <button
                      className="btn-delete"
                      onClick={() => handleDeleteVehicle(vehicle.vehicleId)}
                      title="Delete vehicle"
                    >
                      Delete
                    </button>
                  </div>
                )}
                {!isManager() && (
                  <div className="vehicle-card-actions">
                    {canUpdateMileage && (
                      <button
                        className="btn-edit"
                        onClick={() => handleMileageUpdate(vehicle)}
                        title="Update mileage"
                      >
                        Update Mileage
                      </button>
                    )}
                    <button
                      className="btn-history"
                      onClick={() => handleViewHistory(vehicle)}
                      title="View service history"
                    >
                      History
                    </button>
                  </div>
                )}
              </div>

              <div className="vehicle-info">
                {vehicle.customerId && (
                  <>
                    <p><strong>Customer:</strong> {customers.find(c => c.customerId === vehicle.customerId)?.user?.fullName || 'Unknown'}</p>
                    <p><strong>Mobile:</strong> {customers.find(c => c.customerId === vehicle.customerId)?.user?.mobileNumber || 'N/A'}</p>
                  </>
                )}
                <p><strong>Make & Model:</strong> {vehicle.make} {vehicle.model}</p>
                <p><strong>Year:</strong> {vehicle.year}</p>
                <p><strong>Color:</strong> {vehicle.color || 'N/A'}</p>
                <p><strong>Fuel Type:</strong> {vehicle.fuelType}</p>
                <p><strong>Transmission:</strong> {vehicle.transmission}</p>
                <p><strong>Mileage:</strong> {vehicle.mileage} km</p>
                {vehicle.vin && <p><strong>VIN:</strong> {vehicle.vin}</p>}
                {vehicle.isActive === false && <p><strong>Status:</strong> Archived</p>}
              </div>
            </div>
          ))
        )}
      </div>
    </div>

    {showHistoryModal && historyVehicle && (
      <div className="history-modal-overlay" onClick={closeHistoryModal}>
        <div className="history-modal-content" onClick={(e) => e.stopPropagation()}>
          <div className="history-modal-header">
            <div>
              <h2>Vehicle History Report</h2>
              <p>{historyVehicle.vehicleRegistration} - {historyVehicle.make} {historyVehicle.model}</p>
            </div>
            <button className="history-close-btn" onClick={closeHistoryModal}>✕</button>
          </div>

          <div className="history-modal-body">
            {historyLoading ? (
              <p>Loading service history...</p>
            ) : vehicleHistory.length === 0 ? (
              <p>No service history recorded for this vehicle yet.</p>
            ) : (
              vehicleHistory.map((service) => (
                <div key={service.jobId} className="history-record-card">
                  <div className="history-record-header">
                    <div>
                      <h3>{getHistoryServiceType(service)}</h3>
                      <p>Service Date: {formatHistoryDate(service)}</p>
                    </div>
                    <span className={`history-status history-status-${String(service.status || '').toLowerCase()}`}>
                      {service.status || 'UNKNOWN'}
                    </span>
                  </div>

                  <div className="history-record-grid">
                    <div>
                      <span className="history-label">Service ID</span>
                      <span className="history-value">{service.jobId || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="history-label">Service Type</span>
                      <span className="history-value">{getHistoryServiceType(service)}</span>
                    </div>
                    <div>
                      <span className="history-label">Job Code</span>
                      <span className="history-value">{service.jobCode || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="history-label">Completed On</span>
                      <span className="history-value">{formatHistoryDate(service)}</span>
                    </div>
                    <div>
                      <span className="history-label">Removed / Replaced Part(s)</span>
                      <span className="history-value">{service.replacedParts || 'None recorded'}</span>
                    </div>
                    <div>
                      <span className="history-label">Notes</span>
                      <span className="history-value">{service.technicianNotes || service.customerNotes || 'No notes'}</span>
                    </div>
                  </div>

                  <div className="history-task-section">
                    <h4>Work Done</h4>
                    {service.tasks && service.tasks.length > 0 ? (
                      <ul className="history-task-list">
                        {service.tasks.map((task) => (
                          <li key={task.taskId || task.id}>
                            <span className={task.isCompleted || task.completed ? 'task-done' : ''}>
                              {task.taskDescription || task.description}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>No detailed tasks recorded.</p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    )}
    </>
  );
};

export default VehicleManagement;
