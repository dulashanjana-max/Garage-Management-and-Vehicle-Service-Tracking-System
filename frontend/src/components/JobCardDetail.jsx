import React, { useState, useEffect } from 'react';
import '../styles/JobCard.css';

const JobCardDetail = ({ jobCardId, onClose, userRole, userId }) => {
  const [jobCard, setJobCard] = useState(null);
  const [parts, setParts] = useState([]);
  const [costSummary, setCostSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [partStatusUpdates, setPartStatusUpdates] = useState({});
  const [approvalNotes, setApprovalNotes] = useState('');

  useEffect(() => {
    fetchJobCardDetails();
  }, [jobCardId]);

  const fetchJobCardDetails = async () => {
    try {
      setLoading(true);

      const [jobCardRes, partsRes, costRes] = await Promise.all([
        fetch(`http://localhost:8080/api/job-cards/${jobCardId}`, {
          headers: { 'X-User-Role': userRole }
        }),
        fetch(`http://localhost:8080/api/job-cards/${jobCardId}/parts`, {
          headers: { 'X-User-Role': userRole }
        }),
        fetch(`http://localhost:8080/api/job-cards/${jobCardId}/cost-summary`, {
          headers: { 'X-User-Role': userRole }
        })
      ]);

      if (!jobCardRes.ok || !partsRes.ok) throw new Error('Failed to fetch job card data');

      const jobCardData = await jobCardRes.json();
      const partsData = await partsRes.json();
      const costData = costRes.ok ? await costRes.json() : null;

      setJobCard(jobCardData);
      setParts(partsData);
      setCostSummary(costData);
    } catch (error) {
      console.error('Error fetching job card:', error);
      alert('Error loading job card details');
    } finally {
      setLoading(false);
    }
  };

  const handlePartStatusChange = (partId, newStatus) => {
    setPartStatusUpdates(prev => ({
      ...prev,
      [partId]: newStatus
    }));
  };

  const handleUpdatePartStatus = async (partId) => {
    if (!partStatusUpdates[partId]) {
      alert('Please select a status');
      return;
    }

    try {
      setUpdating(true);

      const response = await fetch(
        `http://localhost:8080/api/job-cards/${jobCardId}/parts/${partId}/status`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'X-User-Role': userRole,
            'X-User-Id': userId
          },
          body: JSON.stringify({
            status: partStatusUpdates[partId],
            notes: ''
          })
        }
      );

      if (!response.ok) throw new Error('Failed to update part status');

      // Refresh data
      await fetchJobCardDetails();
      setPartStatusUpdates({});
    } catch (error) {
      console.error('Error updating part status:', error);
      alert('Error updating part status');
    } finally {
      setUpdating(false);
    }
  };

  const handleApproveJobCard = async () => {
    try {
      setUpdating(true);

      const endpoint = userRole === 'MANAGER'
        ? `http://localhost:8080/api/job-cards/${jobCardId}/manager-approve`
        : `http://localhost:8080/api/job-cards/${jobCardId}/inventory-approve`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': userRole,
          'X-User-Id': userId
        },
        body: JSON.stringify({
          managerId: userRole === 'MANAGER' ? userId : undefined,
          inventoryManagerId: userRole === 'INVENTORY_MANAGER' ? userId : undefined,
          approvalNotes: approvalNotes
        })
      });

      if (!response.ok) throw new Error('Failed to approve job card');

      await fetchJobCardDetails();
      setApprovalNotes('');
      alert('Job card approved successfully');
    } catch (error) {
      console.error('Error approving job card:', error);
      alert('Error approving job card: ' + error.message);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div className="loading">Loading job card details...</div>;
  if (!jobCard) return <div className="error">Job card not found</div>;

  const getStatusBadgeClass = (status) => {
    const baseClass = 'status-badge';
    switch (status) {
      case 'DRAFT': return `${baseClass} draft`;
      case 'PENDING_MANAGER_APPROVAL': return `${baseClass} pending`;
      case 'PENDING_INVENTORY_APPROVAL': return `${baseClass} pending`;
      case 'APPROVED': return `${baseClass} approved`;
      case 'IN_PROGRESS': return `${baseClass} in-progress`;
      case 'COMPLETED': return `${baseClass} completed`;
      default: return baseClass;
    }
  };

  const getPartStatusBadgeClass = (status) => {
    const baseClass = 'part-status-badge';
    switch (status) {
      case 'REQUESTED': return `${baseClass} requested`;
      case 'MATCHED': return `${baseClass} matched`;
      case 'UNMATCHED': return `${baseClass} unmatched`;
      case 'APPROVED': return `${baseClass} approved`;
      case 'REJECTED': return `${baseClass} rejected`;
      case 'ALLOCATED': return `${baseClass} allocated`;
      default: return baseClass;
    }
  };

  return (
    <div className="job-card-detail-container">
      <div className="detail-header">
        <div className="header-title">
          <h2>{jobCard.jobCardCode}</h2>
          <span className={getStatusBadgeClass(jobCard.status)}>
            {jobCard.status.replace(/_/g, ' ')}
          </span>
        </div>
        <button onClick={onClose} className="btn-close">&times;</button>
      </div>

      {/* Job Card Summary */}
      <div className="job-card-summary">
        <div className="summary-grid">
          <div className="summary-item">
            <label>Vehicle:</label>
            <span>{jobCard.vehicle?.make} {jobCard.vehicle?.model}</span>
          </div>
          <div className="summary-item">
            <label>Customer:</label>
            <span>{jobCard.customer?.name}</span>
          </div>
          <div className="summary-item" style={{
            backgroundColor: '#f0f9ff',
            border: '2px solid #3b82f6',
            borderRadius: '6px',
            padding: '12px',
            gridColumn: 'span 2'
          }}>
            <label style={{ color: '#1e40af' }}>✓ Assigned Technician:</label>
            <div style={{ marginTop: '8px' }}>
              <span style={{ fontWeight: 'bold', fontSize: '16px', color: '#000' }}>
                {jobCard.technician?.user?.username}
              </span>
              {jobCard.technician?.specialization && (
                <span style={{ display: 'block', fontSize: '12px', color: '#666', marginTop: '4px' }}>
                  {jobCard.technician.specialization}
                </span>
              )}
            </div>
          </div>
          <div className="summary-item">
            <label>Priority:</label>
            <span>{jobCard.priority}</span>
          </div>
          <div className="summary-item">
            <label>Created:</label>
            <span>{new Date(jobCard.createdAt).toLocaleDateString()}</span>
          </div>
          <div className="summary-item">
            <label>Issue:</label>
            <span>{jobCard.issueDescription}</span>
          </div>
        </div>
      </div>

      {/* Cost Summary */}
      {costSummary && (
        <div className="cost-summary-section">
          <h3>Cost Summary</h3>
          <div className="cost-grid">
            <div className="cost-item">
              <label>In Stock Parts</label>
              <div className="cost-value">
                <span className="count">{costSummary.inStockPartsCount}</span>
                <span className="amount">${costSummary.inStockCost?.toFixed(2) || '0.00'}</span>
              </div>
            </div>
            <div className="cost-item">
              <label>Out of Stock Parts</label>
              <div className="cost-value">
                <span className="count">{costSummary.outOfStockPartsCount}</span>
                <span className="amount">${costSummary.outOfStockCost?.toFixed(2) || '0.00'}</span>
              </div>
            </div>
            <div className="cost-item highlighted">
              <label>Estimated Total</label>
              <div className="cost-value">
                <span className="amount">${costSummary.estimatedTotal?.toFixed(2) || '0.00'}</span>
              </div>
            </div>
            <div className="cost-item highlighted">
              <label>Actual Total</label>
              <div className="cost-value">
                <span className="amount">${costSummary.actualTotal?.toFixed(2) || '0.00'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Parts Table - KEY FEATURE: Shows in-stock vs out-of-stock with costs */}
      <div className="parts-section">
        <h3>Requested Parts</h3>
        {parts && parts.length > 0 ? (
          <div className="parts-table-wrapper">
            <table className="parts-detail-table">
              <thead>
                <tr>
                  <th>Part Name</th>
                  <th>Specification</th>
                  <th>Qty</th>
                  <th>Inventory Status</th>
                  <th>Unit Price</th>
                  <th>Total Price</th>
                  <th>Part Status</th>
                  {(userRole === 'MANAGER' || userRole === 'INVENTORY_MANAGER') && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {parts.map((part) => (
                  <tr key={part.partId} className={part.isInStock ? 'in-stock' : 'out-of-stock'}>
                    <td className="part-name">{part.partName}</td>
                    <td className="part-spec">{part.specification || '-'}</td>
                    <td className="qty">{part.quantity}</td>
                    <td>
                      <span className={`stock-badge ${part.isInStock ? 'in-stock' : 'out-of-stock'}`}>
                        {part.isInStock ? '✓ In Stock' : '✗ Out of Stock'}
                      </span>
                    </td>
                    <td className="price">${part.unitPrice?.toFixed(2) || '0.00'}</td>
                    <td className="price total-price">
                      <strong>${part.totalPrice?.toFixed(2) || '0.00'}</strong>
                    </td>
                    <td>
                      <span className={getPartStatusBadgeClass(part.status)}>
                        {part.status}
                      </span>
                    </td>
                    {(userRole === 'MANAGER' || userRole === 'INVENTORY_MANAGER') && (
                      <td className="action-cell">
                        {part.status === 'REQUESTED' || part.status === 'MATCHED' ? (
                          <select
                            value={partStatusUpdates[part.partId] || ''}
                            onChange={(e) => handlePartStatusChange(part.partId, e.target.value)}
                            className="status-select"
                          >
                            <option value="">Select...</option>
                            <option value="APPROVED">Approve</option>
                            <option value="REJECTED">Reject</option>
                          </select>
                        ) : (
                          <span className="fixed-status">-</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="no-parts">No parts added yet</p>
        )}

        {/* Inventory Match Notes */}
        {parts.some(p => p.inventoryMatchNotes) && (
          <div className="inventory-notes">
            <h4>Inventory Matching Details</h4>
            {parts.map((part) => (
              part.inventoryMatchNotes && (
                <div key={part.partId} className="note-item">
                  <strong>{part.partName}:</strong> {part.inventoryMatchNotes}
                </div>
              )
            ))}
          </div>
        )}
      </div>

      {/* Manager/Inventory Manager Approval Section */}
      {(userRole === 'MANAGER' || userRole === 'INVENTORY_MANAGER') &&
       (jobCard.status === 'PENDING_MANAGER_APPROVAL' || jobCard.status === 'PENDING_INVENTORY_APPROVAL') && (
        <div className="approval-section">
          <h3>
            {userRole === 'MANAGER' ? 'Manager Approval' : 'Inventory Manager Approval'}
          </h3>

          <div className="form-group">
            <label>Approval Notes</label>
            <textarea
              value={approvalNotes}
              onChange={(e) => setApprovalNotes(e.target.value)}
              placeholder="Add any notes about this approval"
              rows={3}
              className="form-control"
            />
          </div>

          <div className="approval-actions">
            <button
              onClick={handleApproveJobCard}
              disabled={updating || Object.keys(partStatusUpdates).length === 0}
              className="btn btn-primary"
            >
              {updating ? 'Approving...' : 'Approve Job Card'}
            </button>
          </div>

          {Object.keys(partStatusUpdates).length > 0 && (
            <div className="pending-updates">
              <p>
                <strong>Note:</strong> {Object.keys(partStatusUpdates).length} part(s) have pending status updates.
                Update them individually or bulk approve this job card.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Notes Section */}
      {jobCard.managerApprovalNotes && (
        <div className="notes-section">
          <h4>Manager Approval Notes</h4>
          <p>{jobCard.managerApprovalNotes}</p>
        </div>
      )}

      {jobCard.inventoryApprovalNotes && (
        <div className="notes-section">
          <h4>Inventory Manager Approval Notes</h4>
          <p>{jobCard.inventoryApprovalNotes}</p>
        </div>
      )}
    </div>
  );
};

export default JobCardDetail;
