import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import '../styles/Inventory.css';

const Inventory = () => {
  const { user, canManageInventory } = useAuth();
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

  const getAuthHeaders = () => ({
    'Content-Type': 'application/json',
    'X-User-Role': user?.role || 'UNAUTHENTICATED',
    'X-User-Id': String(user?.userId || 0)
  });

  // State management - ALL HOOKS MUST BE HERE (before any conditional logic)
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [partsCatalog, setPartsCatalog] = useState([]);
  const [partCatalogLoading, setPartCatalogLoading] = useState(false);
  const [partCatalogQuery, setPartCatalogQuery] = useState('');
  const [showPartForm, setShowPartForm] = useState(false);
  const [selectedPartForEdit, setSelectedPartForEdit] = useState(null);
  const [partFormData, setPartFormData] = useState({
    name: '',
    category: ''
  });

  // Update Stock Modal states
  const [showUpdateStockModal, setShowUpdateStockModal] = useState(false);
  const [selectedItemForUpdate, setSelectedItemForUpdate] = useState(null);
  const [updateQuantity, setUpdateQuantity] = useState('');
  const [updateType, setUpdateType] = useState('add'); // 'add' or 'set'
  const [selectedItemForEdit, setSelectedItemForEdit] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    category: '',
    quantity: 0,
    reorderLevel: 0,
    unitPrice: 0,
    status: 'Active'
  });

  // Function definitions BEFORE hooks that use them
  const fetchItems = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/inventory`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setItems(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Error fetching inventory:', err);
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchPartsCatalog = async (query = '') => {
    setPartCatalogLoading(true);
    try {
      const endpoint = query?.trim()
        ? `${API_BASE_URL}/inventory/parts-catalog?query=${encodeURIComponent(query.trim())}`
        : `${API_BASE_URL}/inventory/parts-catalog`;

      const response = await fetch(endpoint, {
        headers: getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || 'Failed to fetch parts catalog');
      }

      const data = await response.json();
      setPartsCatalog(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching parts catalog:', err);
      setPartsCatalog([]);
      setErrorMessage(err.message || 'Failed to fetch parts catalog');
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setPartCatalogLoading(false);
    }
  };

  // Fetch items on mount
  useEffect(() => {
    fetchItems();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPartsCatalog(partCatalogQuery);
    }, 250);

    return () => clearTimeout(timer);
  }, [partCatalogQuery]);

  if (user && !canManageInventory()) {
    return (
      <div>
        <div style={{ textAlign: 'center', marginTop: '50px', color: '#e74c3c' }}>
          <h2>Access Denied</h2>
          <p>Only Manager and Inventory Manager users can access Inventory Management.</p>
        </div>
      </div>
    );
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'quantity' || name === 'reorderLevel' || name === 'unitPrice' 
        ? parseFloat(value) || 0 
        : value
    }));
  };

  const resetForm = () => {
    setFormData({
      sku: '',
      name: '',
      category: '',
      quantity: 0,
      reorderLevel: 0,
      unitPrice: 0,
      status: 'Active',
      description: ''
    });
    setSelectedItemForEdit(null);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();

    if (!formData.sku || !formData.name || !formData.category) {
      setErrorMessage('Please fill in all required fields');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    setLoading(true);

    const method = selectedItemForEdit ? 'PUT' : 'POST';
    const endpoint = selectedItemForEdit ? `${API_BASE_URL}/inventory/${selectedItemForEdit.itemId}` : `${API_BASE_URL}/inventory`;

    try {
      const response = await fetch(endpoint, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        setSuccessMessage(selectedItemForEdit ? '✓ Item updated successfully' : '✓ Item added successfully');
        resetForm();
        setShowAddForm(false);
        await fetchItems();
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        const errorData = await response.json().catch(() => null);
        const errorMsg = errorData?.message || `Failed to ${selectedItemForEdit ? 'update' : 'add'} item (Status: ${response.status})`;
        console.error('Save item error:', errorMsg);
        setErrorMessage(errorMsg);
        setTimeout(() => setErrorMessage(''), 3000);
      }
    } catch (err) {
      console.error('Save item request error:', err);
      setErrorMessage(`Error saving item: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteItem = async (id) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      setLoading(true);
      try {
        const response = await fetch(`${API_BASE_URL}/inventory/${id}`, {
          method: 'DELETE',
          headers: getAuthHeaders()
        });

        if (response.ok) {
          setSuccessMessage('✓ Item deleted successfully');
          await fetchItems();
          setTimeout(() => setSuccessMessage(''), 3000);
        } else {
          const errorData = await response.json().catch(() => null);
          const errorMsg = errorData?.message || `Failed to delete item (Status: ${response.status})`;
          console.error('Delete error:', errorMsg);
          setErrorMessage(errorMsg);
          setTimeout(() => setErrorMessage(''), 3000);
        }
      } catch (err) {
        console.error('Delete request error:', err);
        setErrorMessage(`Error deleting item: ${err.message}`);
        setTimeout(() => setErrorMessage(''), 3000);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleEditItem = (item) => {
    setSelectedItemForEdit(item);
    setFormData({
      sku: item.sku || '',
      name: item.name || '',
      category: item.category || '',
      quantity: item.quantity || 0,
      reorderLevel: item.reorderLevel || 0,
      unitPrice: item.unitPrice || 0,
      status: item.status || 'Active',
      description: item.description || ''
    });
    setShowAddForm(true);
  };

  const handleArchiveItem = async (item) => {
    if (!window.confirm(`Archive item '${item.name}' (SKU: ${item.sku})?`)) return;

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/inventory/${item.itemId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ ...item, status: 'Archived' })
      });
      if (response.ok) {
        setSuccessMessage('✓ Item archived successfully');
        await fetchItems();
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        const errorData = await response.json().catch(() => null);
        const errorMsg = errorData?.message || 'Failed to archive item';
        setErrorMessage(errorMsg);
        setTimeout(() => setErrorMessage(''), 3000);
      }
    } catch (err) {
      setErrorMessage(`Error archiving item: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const openUpdateStockModal = (item) => {
    setSelectedItemForUpdate(item);
    setUpdateQuantity('');
    setUpdateType('add');
    setShowUpdateStockModal(true);
  };

  const closeUpdateStockModal = () => {
    setShowUpdateStockModal(false);
    setSelectedItemForUpdate(null);
    setUpdateQuantity('');
    setUpdateType('add');
  };

  const handleUpdateStock = async (e) => {
    e.preventDefault();
    if (!selectedItemForUpdate || !updateQuantity) {
      setErrorMessage('Please enter a quantity');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    const quantity = parseInt(updateQuantity);
    if (isNaN(quantity)) {
      setErrorMessage('Please enter a valid number');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    setLoading(true);
    try {
      let finalQuantity = quantity;
      
      if (updateType === 'add') {
        finalQuantity = selectedItemForUpdate.quantity + quantity;
      } else if (updateType === 'subtract') {
        finalQuantity = selectedItemForUpdate.quantity - quantity;
      }
      
      if (finalQuantity < 0) {
        setErrorMessage('Quantity cannot be negative');
        setTimeout(() => setErrorMessage(''), 3000);
        setLoading(false);
        return;
      }

      const response = await fetch(`${API_BASE_URL}/inventory/${selectedItemForUpdate.itemId}/stock?quantity=${finalQuantity}`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });

      if (response.ok) {
        setSuccessMessage(`✓ Stock updated successfully (${updateType === 'add' ? '+' : '-'}${quantity} units)`);
        await fetchItems();
        closeUpdateStockModal();
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        const errorData = await response.json().catch(() => null);
        const errorMsg = errorData?.message || `Failed to update stock (Status: ${response.status})`;
        console.error('Update stock error:', errorMsg);
        setErrorMessage(errorMsg);
        setTimeout(() => setErrorMessage(''), 3000);
      }
    } catch (err) {
      console.error('Update stock request error:', err);
      setErrorMessage(`Error updating stock: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAdjust = async (item, adjustment) => {
    setLoading(true);
    try {
      const newQuantity = Math.max(0, item.quantity + adjustment);
      const response = await fetch(`${API_BASE_URL}/inventory/${item.itemId}/stock?quantity=${newQuantity}`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });

      if (response.ok) {
        setSuccessMessage(`✓ Stock ${adjustment > 0 ? 'increased' : 'decreased'} by ${Math.abs(adjustment)}`);
        await fetchItems();
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        const errorData = await response.json().catch(() => null);
        const errorMsg = errorData?.message || `Failed to adjust stock`;
        setErrorMessage(errorMsg);
        setTimeout(() => setErrorMessage(''), 3000);
      }
    } catch (err) {
      console.error('Quick adjust error:', err);
      setErrorMessage(`Error adjusting stock: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const resetPartForm = () => {
    setPartFormData({ name: '', category: '' });
    setSelectedPartForEdit(null);
  };

  const handlePartInputChange = (e) => {
    const { name, value } = e.target;
    setPartFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditPart = (part) => {
    setSelectedPartForEdit(part);
    setPartFormData({
      name: part.name || '',
      category: part.category || ''
    });
    setShowPartForm(true);
  };

  const handleSavePart = async (e) => {
    e.preventDefault();

    if (!partFormData.name.trim() || !partFormData.category.trim()) {
      setErrorMessage('Part name and category are required');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    setPartCatalogLoading(true);
    try {
      const isEdit = Boolean(selectedPartForEdit);
      const endpoint = isEdit
        ? `${API_BASE_URL}/inventory/parts-catalog/${selectedPartForEdit.id}`
        : `${API_BASE_URL}/inventory/parts-catalog`;
      const response = await fetch(endpoint, {
        method: isEdit ? 'PUT' : 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(partFormData)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || `Failed to ${isEdit ? 'update' : 'create'} part`);
      }

      setSuccessMessage(`✓ Part ${isEdit ? 'updated' : 'created'} successfully`);
      setTimeout(() => setSuccessMessage(''), 3000);
      resetPartForm();
      setShowPartForm(false);
      await fetchPartsCatalog(partCatalogQuery);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to save part');
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setPartCatalogLoading(false);
    }
  };

  const handleDeletePart = async (part) => {
    if (!window.confirm(`Delete part '${part.name}' from catalog?`)) {
      return;
    }

    setPartCatalogLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/inventory/parts-catalog/${part.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || 'Failed to delete part');
      }

      setSuccessMessage('✓ Part deleted successfully');
      setTimeout(() => setSuccessMessage(''), 3000);
      await fetchPartsCatalog(partCatalogQuery);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to delete part');
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setPartCatalogLoading(false);
    }
  };

  const getStockStatus = (quantity, reorderLevel) => {
    if (quantity == null) return 'Unknown';

    const qty = Number(quantity ?? 0);
    const threshold = Number(reorderLevel ?? 0) > 0 ? Number(reorderLevel) : 5;

    if (qty <= 0) return 'Out of Stock';
    if (qty <= threshold) return 'Low Stock';
    return 'In Stock';
  };

  // Filter items
  const filteredItems = items.filter(item => {
    const matchesSearch = item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.sku?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === 'All' || item.category === filterCategory;
    const matchesStatus = filterStatus === 'All' || getStockStatus(item.quantity, item.reorderLevel) === filterStatus;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <div className="inventory-container">
      <div className="inventory-content">
        <div className="page-header">
          <h1>📦 Inventory Management</h1>
          <p className="subtitle">Track and manage spare parts and supplies</p>
        </div>

        {successMessage && <div className="alert alert-success">{successMessage}</div>}
        {errorMessage && <div className="alert alert-error">{errorMessage}</div>}

        {/* Add Item Section */}
        <div className="section-card">
          <button 
            className="btn btn-primary"
            onClick={() => setShowAddForm(!showAddForm)}
          >
            {showAddForm ? '✕ Close Form' : '+ Add Item'}
          </button>

          {showAddForm && (
            <form onSubmit={handleSaveItem} className="add-item-form">
              <div className="form-row">
                <div className="form-field">
                  <label>SKU *</label>
                  <input
                    type="text"
                    name="sku"
                    value={formData.sku}
                    onChange={handleInputChange}
                    placeholder="e.g., SKU-001"
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Item Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="e.g., Engine Oil"
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Category *</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">Select Category</option>
                    <option value="Lubricants">Lubricants</option>
                    <option value="Filters">Filters</option>
                    <option value="Belts">Belts & Hoses</option>
                    <option value="Batteries">Batteries</option>
                    <option value="Brakes">Brake Parts</option>
                    <option value="Electrical">Electrical</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Unit Price</label>
                  <input
                    type="number"
                    name="unitPrice"
                    value={formData.unitPrice}
                    onChange={handleInputChange}
                    placeholder="0.00"
                    step="0.01"
                    min="0"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Quantity</label>
                  <input
                    type="number"
                    name="quantity"
                    value={formData.quantity}
                    onChange={handleInputChange}
                    placeholder="0"
                    min="0"
                  />
                </div>
                <div className="form-field">
                  <label>Reorder Level</label>
                  <input
                    type="number"
                    name="reorderLevel"
                    value={formData.reorderLevel}
                    onChange={handleInputChange}
                    placeholder="0"
                    min="0"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-field" style={{ flex: 1 }}>
                  <label>Description</label>
                  <input
                    type="text"
                    name="description"
                    value={formData.description || ''}
                    onChange={handleInputChange}
                    placeholder="Optional description"
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-success" disabled={loading}>
                {loading ? (selectedItemForEdit ? 'Updating...' : 'Saving...') : (selectedItemForEdit ? 'Update Item' : 'Add Item')}
              </button>
              {selectedItemForEdit && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => { resetForm(); setShowAddForm(false); }}
                  style={{ marginLeft: 8 }}
                >
                  Cancel
                </button>
              )}
            </form>
          )}
        </div>

        {/* Filters Section */}
        <div className="filters-section">
          <input
            type="text"
            placeholder="Search by SKU or name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />

          <select 
            value={filterCategory} 
            onChange={(e) => setFilterCategory(e.target.value)}
            className="filter-select"
          >
            <option value="All">Category: All</option>
            <option value="Lubricants">Lubricants</option>
            <option value="Filters">Filters</option>
            <option value="Belts">Belts & Hoses</option>
            <option value="Batteries">Batteries</option>
            <option value="Brakes">Brake Parts</option>
            <option value="Electrical">Electrical</option>
            <option value="Other">Other</option>
          </select>

          <select 
            value={filterStatus} 
            onChange={(e) => setFilterStatus(e.target.value)}
            className="filter-select"
          >
            <option value="All">Stock: All</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>

        {/* Items Table */}
        {loading ? (
          <div className="loading">Loading inventory...</div>
        ) : filteredItems.length === 0 ? (
          <div className="no-data">No items found.</div>
        ) : (
          <div className="table-container">
            <table className="items-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Quantity</th>
                  <th>Reorder Level</th>
                  <th>Unit Price</th>
                  <th>Stock Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map(item => (
                  <tr key={item.itemId} className={`status-${getStockStatus(item.quantity, item.reorderLevel).toLowerCase().replace(' ', '-')}`}>
                    <td>{item.sku}</td>
                    <td>{item.name}</td>
                    <td>{item.category}</td>
                    <td>{item.quantity}</td>
                    <td>{item.reorderLevel}</td>
                    <td>${item.unitPrice?.toFixed(2) || '0.00'}</td>
                    <td>
                      <span className={`badge badge-${getStockStatus(item.quantity, item.reorderLevel).toLowerCase().replace(' ', '-')}`}>
                        {getStockStatus(item.quantity, item.reorderLevel)}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-small btn-edit"
                        onClick={() => handleEditItem(item)}
                        title="Edit item"
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-small btn-secondary"
                        onClick={() => handleArchiveItem(item)}
                        title="Archive item"
                        style={{ marginLeft: '6px' }}
                      >
                        Archive
                      </button>
                      <button 
                        className="btn btn-small btn-delete"
                        onClick={() => handleDeleteItem(item.itemId)}
                        title="Delete item"
                        style={{ marginLeft: '6px' }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Parts Catalog Management */}
        <div className="section-card">
          <div className="catalog-header">
            <h2>Parts Master Catalog</h2>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (showPartForm) {
                  resetPartForm();
                }
                setShowPartForm(!showPartForm);
              }}
            >
              {showPartForm ? '✕ Close Part Form' : '+ Add Catalog Part'}
            </button>
          </div>

          {showPartForm && (
            <form onSubmit={handleSavePart} className="add-item-form">
              <div className="form-row">
                <div className="form-field">
                  <label>Part Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={partFormData.name}
                    onChange={handlePartInputChange}
                    placeholder="e.g., Brake Rotor"
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Category *</label>
                  <input
                    type="text"
                    name="category"
                    value={partFormData.category}
                    onChange={handlePartInputChange}
                    placeholder="e.g., Braking"
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-success" disabled={partCatalogLoading}>
                {partCatalogLoading ? (selectedPartForEdit ? 'Updating...' : 'Saving...') : (selectedPartForEdit ? 'Update Part' : 'Add Part')}
              </button>
              {selectedPartForEdit && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ marginLeft: '8px' }}
                  onClick={() => {
                    resetPartForm();
                    setShowPartForm(false);
                  }}
                >
                  Cancel
                </button>
              )}
            </form>
          )}

          <div className="filters-section" style={{ marginTop: '20px', marginBottom: '20px' }}>
            <input
              type="text"
              className="search-input"
              placeholder="Search parts catalog by name or category..."
              value={partCatalogQuery}
              onChange={(e) => setPartCatalogQuery(e.target.value)}
            />
          </div>

          {partCatalogLoading ? (
            <div className="loading">Loading parts catalog...</div>
          ) : partsCatalog.length === 0 ? (
            <div className="no-data">No parts in catalog.</div>
          ) : (
            <div className="table-container catalog-table-wrap">
              <table className="items-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Part Name</th>
                    <th>Category</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {partsCatalog.map((part) => (
                    <tr key={part.id}>
                      <td>{part.id}</td>
                      <td>{part.name}</td>
                      <td>{part.category}</td>
                      <td>
                        <button
                          className="btn btn-small btn-edit"
                          onClick={() => handleEditPart(part)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-small btn-delete"
                          style={{ marginLeft: '6px' }}
                          onClick={() => handleDeletePart(part)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Update Stock Modal */}
        {showUpdateStockModal && selectedItemForUpdate && (
          <div className="modal-overlay" onClick={closeUpdateStockModal}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Update Stock - {selectedItemForUpdate.name}</h2>
                <button className="modal-close" onClick={closeUpdateStockModal}>&times;</button>
              </div>
              <div className="modal-body">
                <p><strong>Current Quantity:</strong> {selectedItemForUpdate.quantity}</p>
                <form onSubmit={handleUpdateStock}>
                  <div className="form-field">
                    <label>Operation Type:</label>
                    <div className="radio-group">
                      <label>
                        <input
                          type="radio"
                          name="updateType"
                          value="add"
                          checked={updateType === 'add'}
                          onChange={(e) => setUpdateType(e.target.value)}
                        />
                        Add Units
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="updateType"
                          value="subtract"
                          checked={updateType === 'subtract'}
                          onChange={(e) => setUpdateType(e.target.value)}
                        />
                        Use/Reduce Units
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="updateType"
                          value="set"
                          checked={updateType === 'set'}
                          onChange={(e) => setUpdateType(e.target.value)}
                        />
                        Set To
                      </label>
                    </div>
                  </div>
                  <div className="form-field">
                    <label>Quantity {updateType === 'set' ? 'to Set:' : updateType === 'add' ? 'to Add:' : 'to Use/Reduce:'}</label>
                    <input
                      type="number"
                      min="0"
                      value={updateQuantity}
                      onChange={(e) => setUpdateQuantity(e.target.value)}
                      placeholder="Enter quantity"
                      required
                    />
                  </div>
                  <div className="form-field">
                    <p className="info-text">
                      {updateType === 'set' 
                        ? `New quantity will be: ${updateQuantity || 0}`
                        : updateType === 'add'
                        ? `New quantity will be: ${selectedItemForUpdate.quantity + (parseInt(updateQuantity) || 0)}`
                        : `New quantity will be: ${selectedItemForUpdate.quantity - (parseInt(updateQuantity) || 0)}`
                      }
                    </p>
                  </div>
                  <div className="modal-actions">
                    <button type="button" className="btn btn-secondary" onClick={closeUpdateStockModal}>Cancel</button>
                    <button type="submit" className="btn btn-success" disabled={loading}>
                      {loading ? 'Updating...' : 'Update Stock'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Inventory;
