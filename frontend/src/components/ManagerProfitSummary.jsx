import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import accountingService from '../services/accountingService';
import '../styles/ManagerProfitSummary.css';

const LABOR_RATE_PER_HOUR = 10;
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

const toNumber = (value) => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const ManagerProfitSummary = () => {
  const { user, isManager } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [invoices, setInvoices] = useState([]);
  const [supplierPayments, setSupplierPayments] = useState([]);
  const [serviceJobs, setServiceJobs] = useState([]);

  useEffect(() => {
    if (!isManager()) {
      setLoading(false);
      return;
    }

    const fetchSummaryData = async () => {
      setLoading(true);
      setError('');

      try {
        const headers = {
          'Content-Type': 'application/json',
          'X-User-Role': user?.role || 'UNKNOWN',
          'X-User-Id': user?.userId ? String(user.userId) : '0'
        };

        const [invoiceData, supplierPaymentData, serviceJobsResponse] = await Promise.all([
          accountingService.getInvoices(),
          accountingService.getSupplierPayments(),
          fetch(`${API_BASE_URL}/service-jobs`, { headers })
        ]);

        if (!serviceJobsResponse.ok) {
          throw new Error('Failed to fetch service jobs for summary');
        }

        const serviceJobData = await serviceJobsResponse.json();

        setInvoices(Array.isArray(invoiceData) ? invoiceData : []);
        setSupplierPayments(Array.isArray(supplierPaymentData) ? supplierPaymentData : []);
        setServiceJobs(Array.isArray(serviceJobData) ? serviceJobData : []);
      } catch (err) {
        setError(err.message || 'Failed to load manager summary data');
      } finally {
        setLoading(false);
      }
    };

    fetchSummaryData();
  }, [isManager, user?.role, user?.userId]);

  const summary = useMemo(() => {
    const totalInvoiceRevenue = invoices.reduce((sum, invoice) => sum + toNumber(invoice.amount), 0);

    const paidInvoiceRevenue = invoices
      .filter((invoice) => String(invoice.status || '').toUpperCase() === 'PAID')
      .reduce((sum, invoice) => sum + toNumber(invoice.amount), 0);

    const totalPartsCost = supplierPayments
      .filter((payment) => String(payment.status || '').toUpperCase() !== 'CANCELLED')
      .reduce((sum, payment) => sum + toNumber(payment.amount), 0);

    const totalLabourHours = serviceJobs.reduce((sum, job) => sum + toNumber(job.totalHoursSpent), 0);
    const totalLabourCost = totalLabourHours * LABOR_RATE_PER_HOUR;

    const totalOperationalCost = totalPartsCost + totalLabourCost;
    const grossProfit = totalInvoiceRevenue - totalOperationalCost;
    const paidProfit = paidInvoiceRevenue - totalOperationalCost;

    return {
      totalInvoiceRevenue,
      paidInvoiceRevenue,
      totalPartsCost,
      totalLabourHours,
      totalLabourCost,
      totalOperationalCost,
      grossProfit,
      paidProfit
    };
  }, [invoices, supplierPayments, serviceJobs]);

  if (!isManager()) {
    return (
      <div className="manager-summary-page">
        <h1>Manager Profit Summary</h1>
        <p className="manager-summary-error">Access denied. Only manager can view this page.</p>
      </div>
    );
  }

  return (
    <div className="manager-summary-page">
      <div className="manager-summary-header">
        <h1>Manager Profit Summary</h1>
        <p>Summary of parts cost, labour hours, and business profit.</p>
      </div>

      {loading && <p>Loading summary...</p>}
      {error && <p className="manager-summary-error">{error}</p>}

      {!loading && !error && (
        <>
          <div className="manager-summary-meta">
            <span>Invoices: {invoices.length}</span>
            <span>Supplier Payments: {supplierPayments.length}</span>
            <span>Service Jobs: {serviceJobs.length}</span>
            <span>Labour Rate: ${LABOR_RATE_PER_HOUR}/hour</span>
          </div>

          <div className="manager-summary-table-wrap">
            <table className="manager-summary-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Total Parts Cost</td>
                  <td>${summary.totalPartsCost.toFixed(2)}</td>
                </tr>
                <tr>
                  <td>Total Labour Hours</td>
                  <td>{summary.totalLabourHours.toFixed(2)} hrs</td>
                </tr>
                <tr>
                  <td>Total Labour Cost</td>
                  <td>${summary.totalLabourCost.toFixed(2)}</td>
                </tr>
                <tr>
                  <td>Total Operational Cost (Parts + Labour)</td>
                  <td>${summary.totalOperationalCost.toFixed(2)}</td>
                </tr>
                <tr>
                  <td>Total Invoice Revenue</td>
                  <td>${summary.totalInvoiceRevenue.toFixed(2)}</td>
                </tr>
                <tr>
                  <td>Paid Invoice Revenue</td>
                  <td>${summary.paidInvoiceRevenue.toFixed(2)}</td>
                </tr>
                <tr className={summary.grossProfit >= 0 ? 'profit-positive' : 'profit-negative'}>
                  <td>Estimated Profit (Revenue - Cost)</td>
                  <td>${summary.grossProfit.toFixed(2)}</td>
                </tr>
                <tr className={summary.paidProfit >= 0 ? 'profit-positive' : 'profit-negative'}>
                  <td>Realized Profit (Paid Revenue - Cost)</td>
                  <td>${summary.paidProfit.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default ManagerProfitSummary;
