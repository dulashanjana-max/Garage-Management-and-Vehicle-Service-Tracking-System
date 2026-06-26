import React, { useState, useEffect } from 'react';
import '../styles/InventoryManager.css';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

const InventoryManager = () => {
    const [allRequests, setAllRequests] = useState([]);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [filterSource, setFilterSource] = useState('ALL');
    const [filterStatus, setFilterStatus] = useState('ALL');
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchAllData();
    }, []);

    const fetchAllData = async () => {
        try {
            setLoading(true);
            setError(null);

            // Fetch all part requests
            const requestsResponse = await fetch(`${API_BASE_URL}/inventory-manager/part-requests`, {
                method: 'GET',
                headers: {
                    'X-User-Role': 'INVENTORY_MANAGER',
                    'Content-Type': 'application/json'
                }
            });

            // Fetch summary
            const summaryResponse = await fetch(`${API_BASE_URL}/inventory-manager/part-requests/summary`, {
                method: 'GET',
                headers: {
                    'X-User-Role': 'INVENTORY_MANAGER',
                    'Content-Type': 'application/json'
                }
            });

            if (!requestsResponse.ok || !summaryResponse.ok) {
                let details = '';
                try {
                    const failingResponse = !requestsResponse.ok ? requestsResponse : summaryResponse;
                    const payload = await failingResponse.json();
                    details = payload?.message || payload?.error || '';
                } catch {
                    details = '';
                }

                const status = !requestsResponse.ok ? requestsResponse.status : summaryResponse.status;
                throw new Error(details || `Failed to fetch data (${status})`);
            }

            const requestsData = await requestsResponse.json();
            const summaryData = await summaryResponse.json();

            setAllRequests(requestsData);
            setSummary(summaryData);
        } catch (err) {
            setError(err.message);
            console.error('Error fetching inventory data:', err);
        } finally {
            setLoading(false);
        }
    };

    const getFilteredRequests = () => {
        return allRequests.filter(req => {
            const sourceMatch = filterSource === 'ALL' || req.source === filterSource;
            const statusMatch = filterStatus === 'ALL' || req.status === filterStatus;
            return sourceMatch && statusMatch;
        });
    };

    const getSourceBadgeClass = (source) => {
        return source === 'SERVICE' ? 'badge-service' : 'badge-collision';
    };

    const getSourceBadgeText = (source) => {
        return source === 'SERVICE' ? '🔧 Service' : '🚗 Collision';
    };

    const getStatusBadgeClass = (status) => {
        if (status === 'REQUESTED' || status === 'PENDING_MANAGER_APPROVAL' || status === 'PENDING_INVENTORY_APPROVAL') {
            return 'badge-pending';
        } else if (status === 'APPROVED' || status === 'ALLOCATED') {
            return 'badge-approved';
        } else if (status === 'CANCELLED') {
            return 'badge-cancelled';
        }
        return 'badge-default';
    };

    const getStockBadgeClass = (inStock) => {
        return inStock ? 'badge-in-stock' : 'badge-out-stock';
    };

    const getStockBadgeText = (inStock) => {
        return inStock ? '✓ In Stock' : '✗ Out of Stock';
    };

    const filteredRequests = getFilteredRequests();

    return (
        <div className="inventory-manager-container">
            <div className="im-header">
                <h1>📦 Inventory Manager Dashboard</h1>
                <p>View all part requests from Inventory Service & Collision Repair</p>
            </div>

            {error && (
                <div className="error-message">
                    ⚠️ Error: {error}
                </div>
            )}

            {/* Summary Cards */}
            {summary && (
                <div className="summary-cards">
                    <div className="summary-card">
                        <div className="summary-label">Total Requests</div>
                        <div className="summary-value">{summary.totalRequests}</div>
                        <div className="summary-detail">
                            🔧 Service: {summary.serviceRequests} | 🚗 Collision: {summary.collisionRepairRequests}
                        </div>
                    </div>

                    <div className="summary-card">
                        <div className="summary-label">Inventory Status</div>
                        <div className="summary-value">{summary.inStockCount} In Stock</div>
                        <div className="summary-detail">
                            ✗ Out of Stock: {summary.outOfStockCount}
                        </div>
                    </div>

                    <div className="summary-card">
                        <div className="summary-label">Estimated Total Cost</div>
                        <div className="summary-value">${summary.totalCostEstimated?.toFixed(2)}</div>
                        <div className="summary-detail-costs">
                            <div>✓ In Stock: ${summary.totalCostOfInStock?.toFixed(2)}</div>
                            <div>✗ Out of Stock: ${summary.totalCostOfOutOfStock?.toFixed(2)}</div>
                        </div>
                    </div>
                </div>
            )}

            {/* Filters */}
            <div className="filters-section">
                <div className="filter-group">
                    <label>Filter by Source:</label>
                    <select value={filterSource} onChange={(e) => setFilterSource(e.target.value)}>
                        <option value="ALL">All Sources</option>
                        <option value="SERVICE">🔧 Inventory Service</option>
                        <option value="COLLISION_REPAIR">🚗 Collision Repair</option>
                    </select>
                </div>

                <div className="filter-group">
                    <label>Filter by Status:</label>
                    <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                        <option value="ALL">All Status</option>
                        <option value="REQUESTED">Requested</option>
                        <option value="PENDING_MANAGER_APPROVAL">Pending Manager</option>
                        <option value="APPROVED">Approved</option>
                        <option value="PENDING_INVENTORY_APPROVAL">Pending Inventory</option>
                        <option value="ALLOCATED">Allocated</option>
                    </select>
                </div>

                <div className="filter-group">
                    <button onClick={fetchAllData} className="btn-refresh">🔄 Refresh</button>
                </div>
            </div>

            {/* Part Requests Table */}
            <div className="table-section">
                <h2>Part Requests ({filteredRequests.length})</h2>

                {loading ? (
                    <div className="loading-message">Loading part requests...</div>
                ) : filteredRequests.length === 0 ? (
                    <div className="no-data-message">No part requests found for selected filters.</div>
                ) : (
                    <div className="table-container">
                        <table className="requests-table">
                            <thead>
                                <tr>
                                    <th>Source</th>
                                    <th>Part Name</th>
                                    <th>Specification</th>
                                    <th>Quantity</th>
                                    <th>Unit Price</th>
                                    <th>Total</th>
                                    <th>Status</th>
                                    <th>Stock Status</th>
                                    <th>Requested By</th>
                                    <th>Date</th>
                                    <th>Reference</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredRequests.map((req) => (
                                    <tr key={`${req.source}-${req.requestId}`}>
                                        <td>
                                            <span className={`badge ${getSourceBadgeClass(req.source)}`}>
                                                {getSourceBadgeText(req.source)}
                                            </span>
                                        </td>
                                        <td className="part-name">{req.partName}</td>
                                        <td className="specification">{req.specification || '-'}</td>
                                        <td className="quantity">{req.quantity}</td>
                                        <td className="price">${req.unitPrice?.toFixed(2) || '0.00'}</td>
                                        <td className="total-price font-bold">
                                            ${req.totalPrice?.toFixed(2) || '0.00'}
                                        </td>
                                        <td>
                                            <span className={`badge ${getStatusBadgeClass(req.status)}`}>
                                                {req.status.replace(/_/g, ' ')}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`badge ${getStockBadgeClass(req.inStock)}`}>
                                                {getStockBadgeText(req.inStock)}
                                            </span>
                                        </td>
                                        <td className="requester">
                                            {req.requesterName}
                                            <br />
                                            <small>{req.requesterRole}</small>
                                        </td>
                                        <td className="date">{new Date(req.createdAt).toLocaleDateString()}</td>
                                        <td className="reference">
                                            <small>{req.sourceReference}</small>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Vehicle Info (if collision repair) */}
            <div className="vehicle-info-section">
                <h3>Collision Repair Vehicle Details</h3>
                {filteredRequests.filter(r => r.source === 'COLLISION_REPAIR' && r.vehicleInfo).map(req => (
                    <div key={`${req.source}-${req.requestId}`} className="vehicle-card">
                        <div className="vehicle-label">🚗 {req.vehicleInfo}</div>
                        <div className="vehicle-parts">
                            Parts: {req.partName} ({req.quantity}x)
                        </div>
                    </div>
                ))}
                {filteredRequests.filter(r => r.source === 'COLLISION_REPAIR').length === 0 && (
                    <p className="no-data-message">No collision repair requests</p>
                )}
            </div>
        </div>
    );
};

export default InventoryManager;
