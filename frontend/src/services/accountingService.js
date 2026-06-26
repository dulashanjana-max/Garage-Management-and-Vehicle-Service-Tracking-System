const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

const accountingService = {
  // Invoices
  getInvoices: async (filters = {}) => {
    const params = new URLSearchParams(filters);
    const response = await fetch(`${API_BASE_URL}/invoices?${params.toString()}`);
    if (!response.ok) throw new Error('Failed to fetch invoices');
    return response.json();
  },

  getInvoice: async (id) => {
    const response = await fetch(`${API_BASE_URL}/invoices/${id}`);
    if (!response.ok) throw new Error('Failed to fetch invoice');
    return response.json();
  },

  createInvoice: async (invoice) => {
    const response = await fetch(`${API_BASE_URL}/invoices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(invoice),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create invoice');
    }
    return response.json();
  },

  updateInvoice: async (id, invoice) => {
    const response = await fetch(`${API_BASE_URL}/invoices/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(invoice),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update invoice');
    }
    return response.json();
  },

  deleteInvoice: async (id) => {
    const response = await fetch(`${API_BASE_URL}/invoices/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete invoice');
    }
    return response.json();
  },

  getInvoiceReport: async () => {
    const response = await fetch(`${API_BASE_URL}/invoices/reports/billing-summary`);
    if (!response.ok) throw new Error('Failed to fetch invoice report');
    return response.json();
  },

  // Supplier payments
  getSupplierPayments: async (filters = {}) => {
    const params = new URLSearchParams(filters);
    const response = await fetch(`${API_BASE_URL}/supplier-payments?${params.toString()}`);
    if (!response.ok) throw new Error('Failed to fetch supplier payments');
    return response.json();
  },

  createSupplierPayment: async (payment) => {
    const response = await fetch(`${API_BASE_URL}/supplier-payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payment),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create supplier payment');
    }
    return response.json();
  },

  updateSupplierPayment: async (id, payment) => {
    const response = await fetch(`${API_BASE_URL}/supplier-payments/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payment),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update supplier payment');
    }
    return response.json();
  },

  deleteSupplierPayment: async (id) => {
    const response = await fetch(`${API_BASE_URL}/supplier-payments/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete supplier payment');
    }
    return response.json();
  },

  getSupplierPaymentReport: async () => {
    const response = await fetch(`${API_BASE_URL}/supplier-payments/reports/payment-summary`);
    if (!response.ok) throw new Error('Failed to fetch supplier payment report');
    return response.json();
  },
};

export default accountingService;
