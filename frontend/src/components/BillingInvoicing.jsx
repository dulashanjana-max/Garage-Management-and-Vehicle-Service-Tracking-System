import React, { useEffect, useState } from 'react';
import accountingService from '../services/accountingService';
import '../styles/AppointmentBookings.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

const initialInvoice = {
  invoiceNumber: '',
  customerId: '',
  customerName: '',
  vehicleRegistration: '',
  issueDate: '',
  dueDate: '',
  amount: '',
  status: 'UNPAID',
  notes: '',
};

const BillingInvoicing = () => {
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customerSuggestions, setCustomerSuggestions] = useState([]);
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);
  const [vehicleSuggestions, setVehicleSuggestions] = useState([]);
  const [showVehicleSuggestions, setShowVehicleSuggestions] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState(initialInvoice);
  const [report, setReport] = useState({});
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [error, setError] = useState('');
  const [exportingInvoicePdf, setExportingInvoicePdf] = useState(false);

  const loadInvoices = async () => {
    try {
      const data = await accountingService.getInvoices();
      setInvoices(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadPayments = async () => {
    try {
      const data = await accountingService.getSupplierPayments();
      setPayments(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadReports = async () => {
    try {
      const invoiceReport = await accountingService.getInvoiceReport();
      setReport((prev) => ({ ...prev, invoiceReport }));
      const paymentReport = await accountingService.getSupplierPaymentReport();
      setReport((prev) => ({ ...prev, paymentReport }));
    } catch (err) {
      setError(err.message);
    }
  };

  const loadCustomers = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/customers`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (!response.ok) throw new Error('Failed to load customers');
      const data = await response.json();
      setCustomers(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const searchCustomersByName = async (query) => {
    if (!query.trim()) {
      setCustomerSuggestions([]);
      return;
    }
    try {
      const response = await fetch(`${API_BASE_URL}/customers/search/name?name=${encodeURIComponent(query)}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (!response.ok) throw new Error('Failed to search customers by name');
      const data = await response.json();
      setCustomerSuggestions(data);
      setShowCustomerSuggestions(true);
    } catch (err) {
      setError(err.message);
      setShowCustomerSuggestions(false);
    }
  };

  const selectCustomerSuggestion = (customer) => {
    const nameValue = customer.user?.fullName || '';
    setInvoiceForm((prev) => ({
      ...prev,
      customerId: customer.customerId,
      customerName: nameValue,
      // keep registered vehicle if already typed
    }));
    setCustomerSuggestions([]);
    setShowCustomerSuggestions(false);
  };

  const searchVehiclesByRegistration = async (query) => {
    if (!query.trim()) {
      setVehicleSuggestions([]);
      setShowVehicleSuggestions(false);
      return;
    }
    try {
      const response = await fetch(`${API_BASE_URL}/vehicles/search/registration?registration=${encodeURIComponent(query)}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (!response.ok) throw new Error('Failed to search vehicles by registration');
      const data = await response.json();
      setVehicleSuggestions(data);
      setShowVehicleSuggestions(true);
    } catch (err) {
      setError(err.message);
      setShowVehicleSuggestions(false);
    }
  };

  const selectVehicleSuggestion = (vehicle) => {
    const matchedCustomer = customers.find((c) => c.customerId === vehicle.customerId);
    const customerName = matchedCustomer?.user?.fullName || invoiceForm.customerName;
    setInvoiceForm((prev) => ({
      ...prev,
      vehicleRegistration: vehicle.vehicleRegistration,
      customerId: vehicle.customerId || prev.customerId,
      customerName,
    }));
    setVehicleSuggestions([]);
    setShowVehicleSuggestions(false);
  };

  useEffect(() => {
    loadInvoices();
    loadPayments();
    loadReports();
    loadCustomers();
  }, []);

  const handleInvoiceSubmit = async (e) => {
    e.preventDefault();
    try {
      if (selectedInvoice) {
        await accountingService.updateInvoice(selectedInvoice.invoiceId, invoiceForm);
      } else {
        await accountingService.createInvoice(invoiceForm);
      }
      setInvoiceForm(initialInvoice);
      setSelectedInvoice(null);
      await loadInvoices();
      await loadReports();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleInvoiceEdit = (inv) => {
    setSelectedInvoice(inv);
    setInvoiceForm({
      invoiceNumber: inv.invoiceNumber || '',
      customerId: inv.customerId || '',
      customerName: inv.customerName || '',
      vehicleRegistration: inv.vehicleRegistration || '',
      issueDate: inv.issueDate || '',
      dueDate: inv.dueDate || '',
      amount: inv.amount || '',
      status: inv.status || 'UNPAID',
      notes: inv.notes || '',
    });
  };

  const handleCustomerNameChange = (value) => {
    setInvoiceForm((prev) => ({ ...prev, customerName: value }));
    searchCustomersByName(value);

    const matched = customers.find((c) => {
      const name = (c.user?.fullName || '').trim().toLowerCase();
      return name === value.trim().toLowerCase();
    });

    if (matched) {
      setInvoiceForm((prev) => ({
        ...prev,
        customerId: matched.customerId,
        customerName: matched.user?.fullName || value,
      }));
    }
  };

  const handleRegistrationChange = (value) => {
    setInvoiceForm((prev) => ({ ...prev, vehicleRegistration: value }));
    searchVehiclesByRegistration(value);

    const matched = customers.find((c) => {
      const reg = (c.vehicleRegistration || '').trim().toLowerCase();
      return reg === value.trim().toLowerCase();
    });

    if (matched) {
      setInvoiceForm((prev) => ({
        ...prev,
        customerId: matched.customerId,
        customerName: matched.user?.fullName || prev.customerName,
      }));
    }
  };

  const handleDeleteInvoice = async (invoiceId) => {
    try {
      await accountingService.deleteInvoice(invoiceId);
      await loadInvoices();
      await loadReports();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleArchiveInvoice = async (inv) => {
    try {
      await accountingService.updateInvoice(inv.invoiceId, {
        ...inv,
        status: 'ARCHIVED'
      });
      await loadInvoices();
      await loadReports();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRestoreInvoice = async (inv) => {
    try {
      await accountingService.updateInvoice(inv.invoiceId, {
        ...inv,
        status: 'UNPAID'
      });
      await loadInvoices();
      await loadReports();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleExportInvoicesPdf = async () => {
    setExportingInvoicePdf(true);
    setError('');

    try {
      const jsPdfModule = await import('jspdf');
      const JsPdfCtor = jsPdfModule.jsPDF || jsPdfModule.default?.jsPDF || jsPdfModule.default;

      if (!JsPdfCtor) {
        throw new Error('PDF library is not available');
      }

      const doc = new JsPdfCtor({ orientation: 'landscape', unit: 'pt', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const marginX = 36;
      const top = 44;
      const rowHeight = 20;
      const maxColumns = 7;
      const colWidth = (pageWidth - marginX * 2) / maxColumns;

      const headers = ['ID', 'Invoice #', 'Customer', 'Issue Date', 'Due Date', 'Amount', 'Status'];
      const rows = invoices.map((inv) => [
        inv.invoiceId ?? '',
        inv.invoiceNumber ?? '',
        inv.customerName ?? '',
        inv.issueDate ?? '',
        inv.dueDate ?? '',
        inv.amount ?? '',
        inv.status ?? ''
      ]);

      doc.setFontSize(14);
      doc.text('Billing Invoices Report', marginX, top);
      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleString()}`, marginX, top + 16);

      const drawRow = (values, y, bold = false) => {
        doc.setFont('helvetica', bold ? 'bold' : 'normal');
        for (let i = 0; i < maxColumns; i += 1) {
          const x = marginX + i * colWidth;
          doc.text(String(values[i] ?? '').slice(0, 28), x + 4, y);
        }
        doc.line(marginX, y + 4, pageWidth - marginX, y + 4);
      };

      let y = top + 40;
      drawRow(headers, y, true);

      for (let i = 0; i < rows.length; i += 1) {
        y += rowHeight;
        if (y > pageHeight - 40) {
          doc.addPage();
          y = top;
          drawRow(headers, y, true);
          y += rowHeight;
        }
        drawRow(rows[i], y);
      }

      doc.save(`billing_invoices_${Date.now()}.pdf`);
    } catch (err) {
      setError(err.message || 'Failed to export invoices PDF');
    } finally {
      setExportingInvoicePdf(false);
    }
  };

  const paidIncomeInvoices = invoices.filter(
    (inv) => String(inv.status || '').toUpperCase() === 'PAID'
  );

  const normalizeStatus = (status) => String(status || '').toUpperCase();

  const activeInvoices = invoices.filter((inv) => normalizeStatus(inv.status) !== 'ARCHIVED');
  const archivedInvoices = invoices.filter((inv) => normalizeStatus(inv.status) === 'ARCHIVED');

  const invoiceAmount = (inv) => {
    const amount = Number.parseFloat(inv?.amount);
    return Number.isFinite(amount) ? amount : 0;
  };

  const totalIncome = paidIncomeInvoices.reduce((sum, inv) => {
    return sum + invoiceAmount(inv);
  }, 0);

  const customerTotalBilled = invoices
    .filter((inv) => normalizeStatus(inv.status) !== 'CANCELLED' && normalizeStatus(inv.status) !== 'ARCHIVED')
    .reduce((sum, inv) => sum + invoiceAmount(inv), 0);

  const customerTotalPaid = invoices
    .filter((inv) => normalizeStatus(inv.status) === 'PAID')
    .reduce((sum, inv) => sum + invoiceAmount(inv), 0);

  const customerBalanceDue = customerTotalBilled - customerTotalPaid;

  const supplierPaymentAmount = (payment) => {
    const amount = Number.parseFloat(payment?.amount);
    return Number.isFinite(amount) ? amount : 0;
  };

  const activeSupplierPayments = payments.filter(
    (payment) => normalizeStatus(payment.status) !== 'CANCELLED'
  );

  const supplierTotalBilled = activeSupplierPayments.reduce(
    (sum, payment) => sum + supplierPaymentAmount(payment),
    0
  );

  const supplierTotalPaid = activeSupplierPayments
    .filter((payment) => normalizeStatus(payment.status) === 'PAID')
    .reduce((sum, payment) => sum + supplierPaymentAmount(payment), 0);

  const supplierCreditOutstanding = supplierTotalBilled - supplierTotalPaid;

  return (
    <div className="booking-page">
      <h1>Billing & Invoicing</h1>
      {error && <div className="error-message">{error}</div>}

      <section className="card">
        <h2>Invoice Form</h2>
        <form onSubmit={handleInvoiceSubmit} className="appointment-edit-form">
          <div className="appointment-form-grid">
            <div className="appointment-form-group">
              <label>Invoice Number</label>
              <input value={invoiceForm.invoiceNumber} onChange={(e) => setInvoiceForm(s => ({ ...s, invoiceNumber: e.target.value }))} required />
            </div>
            <div className="appointment-form-group" style={{ position: 'relative' }}>
              <label>Customer</label>
              <input
                value={invoiceForm.customerName}
                onChange={(e) => handleCustomerNameChange(e.target.value)}
                onBlur={() => setTimeout(() => setShowCustomerSuggestions(false), 150)}
                onFocus={() => {
                  if (customerSuggestions.length > 0) {
                    setShowCustomerSuggestions(true);
                  }
                }}
                placeholder="Type to search customer names"
                required
              />
              {showCustomerSuggestions && customerSuggestions.length > 0 && (
                <div className="search-suggestions">
                  {customerSuggestions.map((c) => (
                    <div
                      key={c.customerId}
                      className="search-suggestion-item"
                      onMouseDown={() => selectCustomerSuggestion(c)}
                    >
                      <strong>{c.user?.fullName || 'Unknown'}</strong>
                      <div>{c.phone || 'No phone'}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="appointment-form-group" style={{ position: 'relative' }}>
              <label>Vehicle Registration</label>
              <input
                value={invoiceForm.vehicleRegistration}
                onChange={(e) => handleRegistrationChange(e.target.value)}
                onBlur={() => setTimeout(() => setShowVehicleSuggestions(false), 150)}
                onFocus={() => {
                  if (vehicleSuggestions.length > 0) setShowVehicleSuggestions(true);
                }}
                placeholder="Type registration to pick customer"
              />
              {showVehicleSuggestions && vehicleSuggestions.length > 0 && (
                <div className="search-suggestions">
                  {vehicleSuggestions.map((v) => (
                    <div
                      key={v.vehicleId}
                      className="search-suggestion-item"
                      onMouseDown={() => selectVehicleSuggestion(v)}
                    >
                      <strong>{v.vehicleRegistration}</strong>
                      <div>{`${v.make} ${v.model} (${v.year})`}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="appointment-form-group">
              <label>Issue Date</label>
              <input type="date" value={invoiceForm.issueDate} onChange={(e) => setInvoiceForm(s => ({ ...s, issueDate: e.target.value }))} required />
            </div>
            <div className="appointment-form-group">
              <label>Due Date</label>
              <input type="date" value={invoiceForm.dueDate} onChange={(e) => setInvoiceForm(s => ({ ...s, dueDate: e.target.value }))} required />
            </div>
            <div className="appointment-form-group">
              <label>Amount</label>
              <input type="number" value={invoiceForm.amount} onChange={(e) => setInvoiceForm(s => ({ ...s, amount: e.target.value }))} required />
            </div>
            <div className="appointment-form-group">
              <label>Status</label>
              <select value={invoiceForm.status} onChange={(e) => setInvoiceForm(s => ({ ...s, status: e.target.value }))}>
                <option value="UNPAID">UNPAID</option>
                <option value="PAID">PAID</option>
                <option value="CANCELLED">CANCELLED</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </select>
            </div>
          </div>
          <div className="appointment-form-group appointment-form-group-full">
            <label>Notes</label>
            <textarea value={invoiceForm.notes} onChange={(e) => setInvoiceForm(s => ({ ...s, notes: e.target.value }))} />
          </div>
          <div className="appointment-modal-footer">
            <button type="submit" className="btn btn-save">{selectedInvoice ? 'Update Invoice' : 'Create Invoice'}</button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Invoices</h2>
        <div className="appointment-modal-footer" style={{ justifyContent: 'flex-end', marginBottom: '12px' }}>
          <button
            type="button"
            className="btn btn-save"
            onClick={handleExportInvoicesPdf}
            disabled={exportingInvoicePdf}
          >
            {exportingInvoicePdf ? 'Exporting PDF...' : 'Export Invoices PDF'}
          </button>
        </div>
        <table className="table-plain">
          <thead>
            <tr>
              <th>ID</th>
              <th>Invoice #</th>
              <th>Customer</th>
              <th>Issue/Due</th>
              <th>Amount</th>
              <th>Paid</th>
              <th>Balance</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {activeInvoices.map(inv => {
              const amount = invoiceAmount(inv);
              const isPaid = normalizeStatus(inv.status) === 'PAID';
              const paidAmount = isPaid ? amount : 0;
              const balanceAmount = isPaid ? 0 : amount;

              return (
              <tr key={inv.invoiceId}>
                <td>{inv.invoiceId}</td>
                <td>{inv.invoiceNumber}</td>
                <td>{inv.customerName}</td>
                <td>{inv.issueDate} / {inv.dueDate}</td>
                <td>{inv.amount}</td>
                <td>{paidAmount.toFixed(2)}</td>
                <td>{balanceAmount.toFixed(2)}</td>
                <td>{inv.status}</td>
                <td>
                  <button className="btn btn-edit" onClick={() => handleInvoiceEdit(inv)}>Edit</button>
                  <button className="btn btn-save" onClick={() => handleArchiveInvoice(inv)}>Archive</button>
                  <button className="btn btn-cancel" onClick={() => handleDeleteInvoice(inv.invoiceId)}>Delete</button>
                </td>
              </tr>
            );})}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2>Archived Invoices</h2>
        <table className="table-plain">
          <thead>
            <tr>
              <th>ID</th>
              <th>Invoice #</th>
              <th>Customer</th>
              <th>Issue Date</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {archivedInvoices.length > 0 ? (
              archivedInvoices.map((inv) => (
                <tr key={`archived-${inv.invoiceId}`}>
                  <td>{inv.invoiceId}</td>
                  <td>{inv.invoiceNumber}</td>
                  <td>{inv.customerName}</td>
                  <td>{inv.issueDate}</td>
                  <td>{invoiceAmount(inv).toFixed(2)}</td>
                  <td>{inv.status}</td>
                  <td>
                    <button className="btn btn-edit" onClick={() => handleInvoiceEdit(inv)}>Update</button>
                    <button className="btn btn-save" onClick={() => handleRestoreInvoice(inv)}>Restore</button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7}>No archived invoices.</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2>Reports</h2>
        <div className="detail-row">Total Invoices: {report.invoiceReport?.totalInvoices ?? 0}</div>
        <div className="detail-row">Total Amount: {report.invoiceReport?.totalAmount ?? 0}</div>
        <div className="detail-row">Paid: {report.invoiceReport?.paid ?? 0}</div>
        <div className="detail-row">Unpaid: {report.invoiceReport?.unpaid ?? 0}</div>
        <div className="detail-row">Total Income (Paid Invoices): {totalIncome.toFixed(2)}</div>
      </section>

      <section className="card">
        <h2>Customer Balance Summary</h2>
        <div className="detail-row">Customer Total Billed: {customerTotalBilled.toFixed(2)}</div>
        <div className="detail-row">Customer Total Paid: {customerTotalPaid.toFixed(2)}</div>
        <div className="detail-row">Customer Balance To Pay: {customerBalanceDue.toFixed(2)}</div>
      </section>

      <section className="card">
        <h2>Supplier Balance Summary</h2>
        <div className="detail-row">Supplier Total Bills: {supplierTotalBilled.toFixed(2)}</div>
        <div className="detail-row">Supplier Paid Amount: {supplierTotalPaid.toFixed(2)}</div>
        <div className="detail-row">Supplier Credit / Outstanding: {supplierCreditOutstanding.toFixed(2)}</div>
        <table className="table-plain">
          <thead>
            <tr>
              <th>Supplier ID</th>
              <th>Date</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Paid</th>
              <th>Credit</th>
            </tr>
          </thead>
          <tbody>
            {activeSupplierPayments.length > 0 ? (
              activeSupplierPayments.map((payment) => {
                const amount = supplierPaymentAmount(payment);
                const paid = normalizeStatus(payment.status) === 'PAID' ? amount : 0;
                const credit = normalizeStatus(payment.status) === 'PAID' ? 0 : amount;

                return (
                  <tr key={payment.paymentId}>
                    <td>{payment.supplierId}</td>
                    <td>{payment.paymentDate}</td>
                    <td>{amount.toFixed(2)}</td>
                    <td>{payment.status}</td>
                    <td>{paid.toFixed(2)}</td>
                    <td>{credit.toFixed(2)}</td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6}>No supplier bills available.</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2>Income Summary Table</h2>
        <div className="detail-row">Income Received: {totalIncome.toFixed(2)}</div>
        <table className="table-plain">
          <thead>
            <tr>
              <th>Invoice Number</th>
              <th>Date</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {paidIncomeInvoices.length > 0 ? (
              paidIncomeInvoices.map((inv) => (
                <tr key={`income-${inv.invoiceId}`}>
                  <td>{inv.invoiceNumber}</td>
                  <td>{inv.issueDate}</td>
                  <td>{inv.amount}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={3}>No paid invoice income yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
};

export default BillingInvoicing;
