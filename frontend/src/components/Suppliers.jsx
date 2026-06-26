import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import '../styles/Suppliers.css';

const Suppliers = () => {
  const { user, canManageInventory } = useAuth();
  const API_BASE_URL = 'http://localhost:8080/api';

  const createEmptyFormData = () => ({
    name: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    category: '',
    paymentTerms: 'Net 30',
    status: 'Active'
  });

  const mapSupplierToFormData = (supplier) => ({
    name: supplier.name || '',
    contactPerson: supplier.contactPerson || '',
    email: supplier.email || '',
    phone: supplier.phone || '',
    address: supplier.address || '',
    city: supplier.city || '',
    category: supplier.category || '',
    paymentTerms: supplier.paymentTerms || 'Net 30',
    status: supplier.status || 'Active'
  });

  const getAuthHeaders = () => ({
    'Content-Type': 'application/json',
    'X-User-Role': user?.role || 'UNAUTHENTICATED',
    'X-User-Id': String(user?.userId || 0)
  });

  // State management - ALL HOOKS MUST BE HERE (before any conditional logic)
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingSupplierId, setEditingSupplierId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [selectedSupplierForHistory, setSelectedSupplierForHistory] = useState(null);
  const [supplierHistory, setSupplierHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [returnItems, setReturnItems] = useState([]);
  const [returnItemsLoading, setReturnItemsLoading] = useState(false);
  const [selectedSupplierForBillForm, setSelectedSupplierForBillForm] = useState(null);
  const [selectedSupplierForInvoiceForm, setSelectedSupplierForInvoiceForm] = useState(null);
  const [exportingPdf, setExportingPdf] = useState('');

  const getToday = () => new Date().toISOString().slice(0, 10);
  const getDueDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 30);
    return date.toISOString().slice(0, 10);
  };

  const [billFormData, setBillFormData] = useState({
    amount: '',
    paymentDate: getToday(),
    method: 'BANK_TRANSFER',
    status: 'PENDING',
    notes: ''
  });

  const [invoiceFormData, setInvoiceFormData] = useState({
    invoiceNumber: '',
    amount: '',
    issueDate: getToday(),
    dueDate: getDueDate(),
    status: 'UNPAID',
    notes: ''
  });

  const [formData, setFormData] = useState(createEmptyFormData());

  // Function definitions BEFORE hooks that use them
  const fetchReturnItems = async (supplierList) => {
    if (!Array.isArray(supplierList) || supplierList.length === 0) {
      setReturnItems([]);
      return;
    }

    setReturnItemsLoading(true);
    try {
      const historyResponses = await Promise.all(
        supplierList.map(async (supplier) => {
          const response = await fetch(`${API_BASE_URL}/suppliers/${supplier.supplierId}/history`, {
            headers: getAuthHeaders()
          });

          if (!response.ok) {
            return [];
          }

          const history = await response.json();
          const supplierHistoryEntries = Array.isArray(history) ? history : [];

          return supplierHistoryEntries
            .filter((entry) => entry.actionType === 'RETURN_ITEM')
            .map((entry) => ({
              ...entry,
              supplierName: supplier.name
            }));
        })
      );

      const flattened = historyResponses
        .flat()
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setReturnItems(flattened);
    } catch (err) {
      console.error('Error fetching return items:', err);
      setReturnItems([]);
    } finally {
      setReturnItemsLoading(false);
    }
  };

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/suppliers`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        const supplierList = Array.isArray(data) ? data : [];
        setSuppliers(supplierList);
        await fetchReturnItems(supplierList);
      }
    } catch (err) {
      console.error('Error fetching suppliers:', err);
      setSuppliers([]);
      setReturnItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  if (user && !canManageInventory()) {
    return (
      <div>
        <div style={{ textAlign: 'center', marginTop: '50px', color: '#e74c3c' }}>
          <h2>Access Denied</h2>
          <p>Only Manager and Inventory Manager users can access Suppliers Management.</p>
        </div>
      </div>
    );
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const resetForm = () => {
    setFormData(createEmptyFormData());
    setShowAddForm(false);
    setEditingSupplierId(null);
  };

  const openAddForm = () => {
    setEditingSupplierId(null);
    setFormData(createEmptyFormData());
    setShowAddForm(prev => !prev);
  };

  const handleEditSupplier = (supplier) => {
    setEditingSupplierId(supplier.supplierId);
    setFormData(mapSupplierToFormData(supplier));
    setShowAddForm(true);
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleSaveSupplier = async (e) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.phone) {
      setErrorMessage('Please fill in all required fields');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    setLoading(true);
    try {
      const isEditing = editingSupplierId !== null;
      const response = await fetch(
        isEditing ? `${API_BASE_URL}/suppliers/${editingSupplierId}` : `${API_BASE_URL}/suppliers`,
        {
        method: isEditing ? 'PUT' : 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        setSuccessMessage(isEditing ? '✓ Supplier updated successfully' : '✓ Supplier added successfully');
        resetForm();
        await fetchSuppliers();
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        const errorData = await response.json().catch(() => null);
        const errorMsg = errorData?.message || `Failed to ${isEditing ? 'update' : 'add'} supplier (Status: ${response.status})`;
        console.error('Save supplier error:', errorMsg);
        setErrorMessage(errorMsg);
        setTimeout(() => setErrorMessage(''), 3000);
      }
    } catch (err) {
      console.error('Save supplier request error:', err);
      setErrorMessage(`Error saving supplier: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSupplier = async (id) => {
    if (window.confirm('Are you sure you want to delete this supplier?')) {
      setLoading(true);
      try {
        const response = await fetch(`${API_BASE_URL}/suppliers/${id}`, {
          method: 'DELETE',
          headers: getAuthHeaders()
        });

        if (response.ok) {
          setSuccessMessage('✓ Supplier deleted successfully');
          await fetchSuppliers();
          setTimeout(() => setSuccessMessage(''), 3000);
        } else {
          const errorData = await response.json().catch(() => null);
          const errorMsg = errorData?.message || `Failed to delete supplier (Status: ${response.status})`;
          console.error('Delete error:', errorMsg);
          setErrorMessage(errorMsg);
          setTimeout(() => setErrorMessage(''), 3000);
        }
      } catch (err) {
        console.error('Delete request error:', err);
        setErrorMessage(`Error deleting supplier: ${err.message}`);
        setTimeout(() => setErrorMessage(''), 3000);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleRestoreSupplier = async (supplier) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/suppliers/${supplier.supplierId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ ...mapSupplierToFormData(supplier), status: 'Active' })
      });

      if (response.ok) {
        setSuccessMessage('\u2713 Supplier restored successfully');
        await fetchSuppliers();
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        const errorData = await response.json().catch(() => null);
        setErrorMessage(errorData?.message || 'Failed to restore supplier');
        setTimeout(() => setErrorMessage(''), 3000);
      }
    } catch (err) {
      console.error('Restore request error:', err);
      setErrorMessage(`Error restoring supplier: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleArchiveSupplier = async (supplier) => {
    if (window.confirm(`Are you sure you want to archive "${supplier.name}"?`)) {
      setLoading(true);
      try {
        const response = await fetch(`${API_BASE_URL}/suppliers/${supplier.supplierId}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ ...mapSupplierToFormData(supplier), status: 'Archived' })
        });

        if (response.ok) {
          setSuccessMessage('✓ Supplier archived successfully');
          await fetchSuppliers();
          setTimeout(() => setSuccessMessage(''), 3000);
        } else {
          const errorData = await response.json().catch(() => null);
          setErrorMessage(errorData?.message || 'Failed to archive supplier');
          setTimeout(() => setErrorMessage(''), 3000);
        }
      } catch (err) {
        console.error('Archive request error:', err);
        setErrorMessage(`Error archiving supplier: ${err.message}`);
        setTimeout(() => setErrorMessage(''), 3000);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleUpdateSupplierRating = async (supplier) => {
    const currentRating = typeof supplier.rating === 'number' ? supplier.rating : 0;
    const userInput = window.prompt('Enter supplier performance rating (0 to 5):', currentRating.toString());

    if (userInput === null) {
      return;
    }

    const parsedRating = Number(userInput);
    if (Number.isNaN(parsedRating) || parsedRating < 0 || parsedRating > 5) {
      setErrorMessage('Rating must be a number between 0 and 5');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/suppliers/${supplier.supplierId}/rating?rating=${parsedRating}`, {
        method: 'PUT',
        headers: getAuthHeaders()
      });

      if (response.ok) {
        setSuccessMessage('✓ Supplier performance rating updated successfully');
        await fetchSuppliers();
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        const errorData = await response.json().catch(() => null);
        setErrorMessage(errorData?.message || 'Failed to update supplier rating');
        setTimeout(() => setErrorMessage(''), 3000);
      }
    } catch (err) {
      console.error('Rating update request error:', err);
      setErrorMessage(`Error updating supplier rating: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleAddReturnItem = async (supplier) => {
    const itemNameInput = window.prompt('Enter returned item name:');
    if (!itemNameInput || !itemNameInput.trim()) {
      return;
    }

    const quantityInput = window.prompt('Enter return quantity:', '1');
    if (quantityInput === null) {
      return;
    }

    const quantity = Number(quantityInput);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setErrorMessage('Return quantity must be greater than 0');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    const reasonInput = window.prompt('Enter reason for return (optional):', '');

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/suppliers/${supplier.supplierId}/returns`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          itemName: itemNameInput.trim(),
          quantity,
          reason: reasonInput || ''
        })
      });

      if (response.ok) {
        setSuccessMessage('✓ Return item added successfully');
        await fetchSuppliers();

        if (selectedSupplierForHistory && selectedSupplierForHistory.supplierId === supplier.supplierId) {
          await handleViewHistory(supplier);
        }

        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        const errorData = await response.json().catch(() => null);
        setErrorMessage(errorData?.message || 'Failed to add return item');
        setTimeout(() => setErrorMessage(''), 3000);
      }
    } catch (err) {
      console.error('Return item request error:', err);
      setErrorMessage(`Error adding return item: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const formatHistoryDate = (value) => {
    if (!value) {
      return '—';
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return value;
    }

    return parsed.toLocaleString();
  };

  const handleViewHistory = async (supplier) => {
    setSelectedSupplierForHistory(supplier);
    setHistoryLoading(true);
    setSupplierHistory([]);
    setErrorMessage('');

    try {
      const response = await fetch(`${API_BASE_URL}/suppliers/${supplier.supplierId}/history`, {
        headers: getAuthHeaders()
      });

      if (response.ok) {
        const data = await response.json();
        setSupplierHistory(Array.isArray(data) ? data : []);
      } else {
        const errorData = await response.json().catch(() => null);
        const errorMsg = errorData?.message || 'Failed to load supplier history';
        setErrorMessage(errorMsg);
        setTimeout(() => setErrorMessage(''), 3000);
      }
    } catch (err) {
      console.error('History request error:', err);
      setErrorMessage(`Error loading supplier history: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setHistoryLoading(false);
    }
  };

  const openSupplierEmail = (supplier, subject, body) => {
    if (!supplier?.email) {
      setErrorMessage('Supplier email is not available');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    const query = new URLSearchParams({ subject, body }).toString();
    window.location.href = `mailto:${supplier.email}?${query}`;
  };

  const handleSendEmail = (supplier) => {
    const subject = `Garage Request - ${supplier.name}`;
    const body = [
      `Hello ${supplier.contactPerson || supplier.name},`,
      '',
      'We would like to discuss parts availability and pricing.',
      '',
      'Regards,',
      'Inventory Manager',
      'Garage Management Team'
    ].join('\n');

    openSupplierEmail(supplier, subject, body);
  };

  const handlePlaceOrder = (supplier) => {
    const partName = window.prompt('Enter part/item name to order:');
    if (!partName || !partName.trim()) {
      return;
    }

    const quantityInput = window.prompt('Enter quantity:', '1');
    if (quantityInput === null) {
      return;
    }

    const quantity = Number(quantityInput);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setErrorMessage('Quantity must be a valid number greater than 0');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    const notesInput = window.prompt('Additional notes (optional):', '');
    const notes = notesInput && notesInput.trim() ? notesInput.trim() : 'None';

    const subject = `Purchase Order - ${partName.trim()} (${quantity})`;
    const body = [
      `Hello ${supplier.contactPerson || supplier.name},`,
      '',
      'Please process this order request:',
      `- Item: ${partName.trim()}`,
      `- Quantity: ${quantity}`,
      `- Notes: ${notes}`,
      '',
      'Please confirm availability and expected delivery time.',
      '',
      'Regards,',
      'Inventory Manager',
      'Garage Management Team'
    ].join('\n');

    openSupplierEmail(supplier, subject, body);
    setSuccessMessage('✓ Order email draft opened');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const handleCreateSupplierBill = (supplier) => {
    setSelectedSupplierForBillForm(supplier);
    setBillFormData({
      amount: '',
      paymentDate: getToday(),
      method: 'BANK_TRANSFER',
      status: 'PENDING',
      notes: `Bill for supplier ${supplier.name}`
    });
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleSubmitSupplierBill = async (e) => {
    e.preventDefault();
    if (!selectedSupplierForBillForm) {
      return;
    }

    const amount = Number(billFormData.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setErrorMessage('Bill amount must be greater than 0');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/supplier-payments`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          supplierId: selectedSupplierForBillForm.supplierId,
          paymentDate: billFormData.paymentDate,
          amount,
          method: billFormData.method,
          status: billFormData.status,
          notes: billFormData.notes || ''
        })
      });

      if (response.ok) {
        const created = await response.json().catch(() => null);
        setSuccessMessage(`✓ Supplier bill created${created?.paymentId ? ` (ID: ${created.paymentId})` : ''}`);
        setSelectedSupplierForBillForm(null);
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        const errorData = await response.json().catch(() => null);
        setErrorMessage(errorData?.error || 'Failed to create supplier bill');
        setTimeout(() => setErrorMessage(''), 3000);
      }
    } catch (err) {
      console.error('Create supplier bill error:', err);
      setErrorMessage(`Error creating supplier bill: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInvoice = (supplier) => {
    setSelectedSupplierForInvoiceForm(supplier);
    setInvoiceFormData({
      invoiceNumber: `SUP-${supplier.supplierId}-${Date.now()}`,
      amount: '',
      issueDate: getToday(),
      dueDate: getDueDate(),
      status: 'UNPAID',
      notes: `Invoice for supplier ${supplier.name}`
    });
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleSubmitSupplierInvoice = async (e) => {
    e.preventDefault();
    if (!selectedSupplierForInvoiceForm) {
      return;
    }

    const amount = Number(invoiceFormData.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setErrorMessage('Invoice amount must be greater than 0');
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/invoices`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          invoiceNumber: invoiceFormData.invoiceNumber,
          customerName: selectedSupplierForInvoiceForm.name,
          issueDate: invoiceFormData.issueDate,
          dueDate: invoiceFormData.dueDate,
          amount,
          status: invoiceFormData.status,
          notes: invoiceFormData.notes || ''
        })
      });

      if (response.ok) {
        const created = await response.json().catch(() => null);
        setSuccessMessage(`✓ Invoice created${created?.invoiceId ? ` (ID: ${created.invoiceId})` : ''}`);
        setSelectedSupplierForInvoiceForm(null);
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        const errorData = await response.json().catch(() => null);
        setErrorMessage(errorData?.error || 'Failed to create invoice');
        setTimeout(() => setErrorMessage(''), 3000);
      }
    } catch (err) {
      console.error('Create invoice error:', err);
      setErrorMessage(`Error creating invoice: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const exportSimplePdfTable = async (title, headers, rows, outputName) => {
    const jsPdfModule = await import('jspdf');
    const JsPdfCtor = jsPdfModule.jsPDF || jsPdfModule.default?.jsPDF || jsPdfModule.default;

    if (!JsPdfCtor) {
      throw new Error('PDF library is not available');
    }

    const doc = new JsPdfCtor({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const marginX = 36;
    const marginTop = 44;
    const rowHeight = 20;
    const maxY = doc.internal.pageSize.getHeight() - 40;

    doc.setFontSize(14);
    doc.text(title, marginX, marginTop);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, marginX, marginTop + 16);

    const maxColumns = Math.max(headers.length, ...rows.map((r) => r.length));
    const colWidth = (pageWidth - marginX * 2) / Math.max(maxColumns, 1);

    const drawRow = (values, y, bold = false) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      for (let index = 0; index < maxColumns; index += 1) {
        const value = values[index] ?? '';
        const x = marginX + index * colWidth;
        doc.text(String(value).slice(0, 28), x + 4, y);
      }
      doc.line(marginX, y + 4, pageWidth - marginX, y + 4);
    };

    let y = marginTop + 40;
    drawRow(headers, y, true);

    for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      y += rowHeight;
      if (y > maxY) {
        doc.addPage();
        y = marginTop;
        drawRow(headers, y, true);
        y += rowHeight;
      }
      drawRow(rows[rowIndex], y, false);
    }

    doc.save(outputName);
  };

  const handleExportInvoicesPdf = async () => {
    setExportingPdf('invoices');
    setErrorMessage('');
    try {
      const response = await fetch(`${API_BASE_URL}/invoices`, {
        headers: getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to fetch invoices for export');
      }

      const invoices = await response.json();
      const rows = (Array.isArray(invoices) ? invoices : []).map((invoice) => [
        invoice.invoiceId ?? '',
        invoice.invoiceNumber ?? '',
        invoice.customerName ?? '',
        invoice.issueDate ?? '',
        invoice.dueDate ?? '',
        invoice.amount ?? '',
        invoice.status ?? ''
      ]);

      await exportSimplePdfTable(
        'All Invoices',
        ['ID', 'Invoice Number', 'Customer', 'Issue Date', 'Due Date', 'Amount', 'Status'],
        rows,
        `all_invoices_${Date.now()}.pdf`
      );

      setSuccessMessage('✓ Invoices PDF exported');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setErrorMessage(`Failed to export invoices PDF: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setExportingPdf('');
    }
  };

  const handleExportBillsPdf = async () => {
    setExportingPdf('bills');
    setErrorMessage('');
    try {
      const response = await fetch(`${API_BASE_URL}/supplier-payments`, {
        headers: getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to fetch bills for export');
      }

      const supplierPayments = await response.json();
      const supplierMap = suppliers.reduce((accumulator, supplier) => {
        accumulator[supplier.supplierId] = supplier.name;
        return accumulator;
      }, {});

      const rows = (Array.isArray(supplierPayments) ? supplierPayments : []).map((payment) => [
        payment.paymentId ?? '',
        supplierMap[payment.supplierId] || `Supplier ${payment.supplierId ?? ''}`,
        payment.paymentDate ?? '',
        payment.amount ?? '',
        payment.method ?? '',
        payment.status ?? ''
      ]);

      await exportSimplePdfTable(
        'All Supplier Bills',
        ['Bill ID', 'Supplier', 'Payment Date', 'Amount', 'Method', 'Status'],
        rows,
        `all_supplier_bills_${Date.now()}.pdf`
      );

      setSuccessMessage('✓ Supplier bills PDF exported');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setErrorMessage(`Failed to export bills PDF: ${err.message}`);
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setExportingPdf('');
    }
  };

  const filteredSuppliers = suppliers.filter(supplier => {
    const matchesSearch = supplier.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         supplier.contactPerson?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'All' || supplier.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="suppliers-container">
      <div className="suppliers-content">
        <div className="page-header">
          <h1>🏢 Suppliers Management</h1>
          <p className="subtitle">Manage supplier contacts and agreements</p>
          <div className="supplier-form-actions" style={{ marginTop: '10px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleExportInvoicesPdf}
              disabled={exportingPdf === 'invoices'}
            >
              {exportingPdf === 'invoices' ? 'Exporting Invoices...' : 'Export Invoices PDF'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleExportBillsPdf}
              disabled={exportingPdf === 'bills'}
            >
              {exportingPdf === 'bills' ? 'Exporting Bills...' : 'Export Bills PDF'}
            </button>
          </div>
        </div>

        {successMessage && <div className="alert alert-success">{successMessage}</div>}
        {errorMessage && <div className="alert alert-error">{errorMessage}</div>}

        {/* Add Supplier Section */}
        <div className="section-card">
          <button 
            className="btn btn-primary"
            onClick={openAddForm}
          >
            {showAddForm ? (editingSupplierId ? '✕ Close Edit Form' : '✕ Close Form') : '+ Add Supplier'}
          </button>

          {showAddForm && (
            <form onSubmit={handleSaveSupplier} className="add-supplier-form">
              <h3 className="supplier-form-title">
                {editingSupplierId ? 'Edit Supplier Details' : 'Add New Supplier'}
              </h3>
              <div className="form-row">
                <div className="form-field">
                  <label>Company Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="e.g., AutoParts Inc"
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Contact Person</label>
                  <input
                    type="text"
                    name="contactPerson"
                    value={formData.contactPerson}
                    onChange={handleInputChange}
                    placeholder="e.g., John Smith"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Email *</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="e.g., info@autoparts.com"
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Phone *</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="e.g., +1-555-0100"
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Address</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    placeholder="Street address"
                  />
                </div>
                <div className="form-field">
                  <label>City</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    placeholder="City"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Category</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                  >
                    <option value="">Select Category</option>
                    <option value="Parts">Auto Parts</option>
                    <option value="Lubricants">Lubricants & Fluids</option>
                    <option value="Equipment">Equipment</option>
                    <option value="Services">Services</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Payment Terms</label>
                  <select
                    name="paymentTerms"
                    value={formData.paymentTerms}
                    onChange={handleInputChange}
                  >
                    <option value="Cash">Cash on Delivery</option>
                    <option value="Net 15">Net 15</option>
                    <option value="Net 30">Net 30</option>
                    <option value="Net 60">Net 60</option>
                  </select>
                </div>
              </div>

              <div className="supplier-form-actions">
                <button type="submit" className="btn btn-success" disabled={loading}>
                  {loading ? (editingSupplierId ? 'Saving...' : 'Adding...') : (editingSupplierId ? 'Save Changes' : 'Add Supplier')}
                </button>
                <button type="button" className="btn btn-secondary" onClick={resetForm} disabled={loading}>
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {selectedSupplierForBillForm && (
          <div className="section-card">
            <form onSubmit={handleSubmitSupplierBill} className="add-supplier-form">
              <h3 className="supplier-form-title">Create Supplier Bill: {selectedSupplierForBillForm.name}</h3>

              <div className="form-row">
                <div className="form-field">
                  <label>Amount *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={billFormData.amount}
                    onChange={(e) => setBillFormData(prev => ({ ...prev, amount: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Payment Date *</label>
                  <input
                    type="date"
                    value={billFormData.paymentDate}
                    onChange={(e) => setBillFormData(prev => ({ ...prev, paymentDate: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Method *</label>
                  <select
                    value={billFormData.method}
                    onChange={(e) => setBillFormData(prev => ({ ...prev, method: e.target.value }))}
                  >
                    <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                    <option value="CASH">CASH</option>
                    <option value="CARD">CARD</option>
                    <option value="CHEQUE">CHEQUE</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Status *</label>
                  <select
                    value={billFormData.status}
                    onChange={(e) => setBillFormData(prev => ({ ...prev, status: e.target.value }))}
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="PAID">PAID</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
              </div>

              <div className="form-field">
                <label>Notes</label>
                <textarea
                  value={billFormData.notes}
                  onChange={(e) => setBillFormData(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>

              <div className="supplier-form-actions">
                <button type="submit" className="btn btn-success" disabled={loading}>Create Bill</button>
                <button type="button" className="btn btn-secondary" onClick={() => setSelectedSupplierForBillForm(null)} disabled={loading}>Cancel</button>
              </div>
            </form>
          </div>
        )}

        {selectedSupplierForInvoiceForm && (
          <div className="section-card">
            <form onSubmit={handleSubmitSupplierInvoice} className="add-supplier-form">
              <h3 className="supplier-form-title">Create Invoice: {selectedSupplierForInvoiceForm.name}</h3>

              <div className="form-row">
                <div className="form-field">
                  <label>Invoice Number *</label>
                  <input
                    type="text"
                    value={invoiceFormData.invoiceNumber}
                    onChange={(e) => setInvoiceFormData(prev => ({ ...prev, invoiceNumber: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Amount *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={invoiceFormData.amount}
                    onChange={(e) => setInvoiceFormData(prev => ({ ...prev, amount: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Issue Date *</label>
                  <input
                    type="date"
                    value={invoiceFormData.issueDate}
                    onChange={(e) => setInvoiceFormData(prev => ({ ...prev, issueDate: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Due Date *</label>
                  <input
                    type="date"
                    value={invoiceFormData.dueDate}
                    onChange={(e) => setInvoiceFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Status *</label>
                  <select
                    value={invoiceFormData.status}
                    onChange={(e) => setInvoiceFormData(prev => ({ ...prev, status: e.target.value }))}
                  >
                    <option value="UNPAID">UNPAID</option>
                    <option value="PAID">PAID</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
              </div>

              <div className="form-field">
                <label>Notes</label>
                <textarea
                  value={invoiceFormData.notes}
                  onChange={(e) => setInvoiceFormData(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>

              <div className="supplier-form-actions">
                <button type="submit" className="btn btn-success" disabled={loading}>Create Invoice</button>
                <button type="button" className="btn btn-secondary" onClick={() => setSelectedSupplierForInvoiceForm(null)} disabled={loading}>Cancel</button>
              </div>
            </form>
          </div>
        )}

        {/* Filters Section */}
        <div className="filters-section">
          <input
            type="text"
            placeholder="Search suppliers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />

          <select 
            value={filterStatus} 
            onChange={(e) => setFilterStatus(e.target.value)}
            className="filter-select"
          >
            <option value="All">Status: All</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Archived">Archived</option>
          </select>
        </div>

        {/* Suppliers Table */}
        {loading ? (
          <div className="loading">Loading suppliers...</div>
        ) : filteredSuppliers.length === 0 ? (
          <div className="no-data">No suppliers found.</div>
        ) : (
          <div className="table-container">
            <table className="suppliers-table">
              <thead>
                <tr>
                  <th>Company Name</th>
                  <th>Contact Person</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Category</th>
                  <th>Payment Terms</th>
                  <th>Rating</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSuppliers.map(supplier => (
                  <tr key={supplier.supplierId}>
                    <td>{supplier.name}</td>
                    <td>{supplier.contactPerson || '—'}</td>
                    <td>{supplier.email}</td>
                    <td>{supplier.phone}</td>
                    <td>{supplier.category || '—'}</td>
                    <td>{supplier.paymentTerms}</td>
                    <td>{typeof supplier.rating === 'number' ? supplier.rating.toFixed(1) : '0.0'}</td>
                    <td>
                      <span className={`badge badge-${supplier.status?.toLowerCase()}`}>
                        {supplier.status}
                      </span>
                    </td>
                    <td>
                      <div className="supplier-actions">
                        <button 
                          className="btn btn-small btn-edit"
                          onClick={() => handleEditSupplier(supplier)}
                        >
                          Edit
                        </button>
                        {supplier.status !== 'Archived' ? (
                          <button 
                            className="btn btn-small btn-archive"
                            onClick={() => handleArchiveSupplier(supplier)}
                          >
                            Archive
                          </button>
                        ) : (
                          <button 
                            className="btn btn-small btn-restore"
                            onClick={() => handleRestoreSupplier(supplier)}
                          >
                            Restore
                          </button>
                        )}
                        <button 
                          className="btn btn-small btn-delete"
                          onClick={() => handleDeleteSupplier(supplier.supplierId)}
                        >
                          Delete
                        </button>
                        <button
                          className="btn btn-small btn-rating"
                          onClick={() => handleUpdateSupplierRating(supplier)}
                        >
                          Update Rating
                        </button>
                        <button
                          className="btn btn-small btn-history"
                          onClick={() => handleViewHistory(supplier)}
                        >
                          History
                        </button>
                        {supplier.status !== 'Archived' && (
                          <button
                            className="btn btn-small btn-archive"
                            onClick={() => handleAddReturnItem(supplier)}
                          >
                            Return Item
                          </button>
                        )}
                        {supplier.status !== 'Archived' && (
                          <>
                            <button
                              className="btn btn-small btn-history"
                              onClick={() => handleSendEmail(supplier)}
                            >
                              Send Email
                            </button>
                            <button
                              className="btn btn-small btn-rating"
                              onClick={() => handlePlaceOrder(supplier)}
                            >
                              Place Order
                            </button>
                            <button
                              className="btn btn-small btn-edit"
                              onClick={() => handleCreateSupplierBill(supplier)}
                            >
                              Create Bill
                            </button>
                            <button
                              className="btn btn-small btn-history"
                              onClick={() => handleCreateInvoice(supplier)}
                            >
                              Create Invoice
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="section-card history-panel">
          <div className="history-panel-header">
            <h3>Return Items</h3>
          </div>

          {returnItemsLoading ? (
            <div className="loading">Loading return items...</div>
          ) : returnItems.length === 0 ? (
            <div className="no-data">No return items found.</div>
          ) : (
            <div className="table-container">
              <table className="suppliers-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Supplier</th>
                    <th>Return Details</th>
                    <th>Recorded By</th>
                  </tr>
                </thead>
                <tbody>
                  {returnItems.map((entry) => (
                    <tr key={`return-item-${entry.historyId}`}>
                      <td>{formatHistoryDate(entry.createdAt)}</td>
                      <td>{entry.supplierName || 'Unknown Supplier'}</td>
                      <td>{entry.description || '—'}</td>
                      <td>
                        {entry.performedByRole || 'Unknown role'}
                        {entry.performedByUserId ? ` (User ID: ${entry.performedByUserId})` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selectedSupplierForHistory && (
          <div className="section-card history-panel">
            <div className="history-panel-header">
              <h3>History: {selectedSupplierForHistory.name}</h3>
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={() => {
                  setSelectedSupplierForHistory(null);
                  setSupplierHistory([]);
                }}
              >
                Close
              </button>
            </div>

            {historyLoading ? (
              <div className="loading">Loading history...</div>
            ) : supplierHistory.length === 0 ? (
              <div className="no-data">No history records found for this supplier.</div>
            ) : (
              <div className="history-list">
                {supplierHistory.map((entry) => (
                  <div key={entry.historyId} className="history-item">
                    <div className="history-item-top">
                      <span className="history-action">{entry.actionType}</span>
                      <span className="history-time">{formatHistoryDate(entry.createdAt)}</span>
                    </div>
                    <div className="history-description">{entry.description}</div>
                    <div className="history-meta">
                      By: {entry.performedByRole || 'Unknown role'}
                      {entry.performedByUserId ? ` (User ID: ${entry.performedByUserId})` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Suppliers;
