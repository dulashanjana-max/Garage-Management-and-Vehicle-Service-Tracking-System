import React, { useState, useEffect } from 'react';
import JobCardDetail from './JobCardDetail';
import '../styles/JobCard.css';

const JobCardList = ({ userRole, userId, userTechnicianId }) => {
  const [jobCards, setJobCards] = useState([]);
  const [filteredCards, setFilteredCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('DRAFT');
  const [selectedJobCard, setSelectedJobCard] = useState(null);

  useEffect(() => {
    fetchJobCards();
  }, []);

  useEffect(() => {
    filterJobCards();
  }, [jobCards, filterStatus, userRole, userTechnicianId]);

  const fetchJobCards = async () => {
    try {
      setLoading(true);

      let url = 'http://localhost:8080/api/job-cards';

      // For technicians, show only their job cards
      if (userRole === 'TECHNICIAN') {
        url = `http://localhost:8080/api/job-cards/technician/${userTechnicianId}`;
      } else if (userRole === 'MANAGER') {
        // Managers see job cards pending their approval
        url = 'http://localhost:8080/api/job-cards/status/PENDING_MANAGER_APPROVAL';
      } else if (userRole === 'INVENTORY_MANAGER') {
        // Inventory managers see job cards pending their approval
        url = 'http://localhost:8080/api/job-cards/status/PENDING_INVENTORY_APPROVAL';
      }

      const response = await fetch(url, {
        headers: { 'X-User-Role': userRole }
      });

      if (!response.ok) throw new Error('Failed to fetch job cards');

      const data = await response.json();
      setJobCards(data);
    } catch (error) {
      console.error('Error fetching job cards:', error);
      alert('Error loading job cards');
    } finally {
      setLoading(false);
    }
  };

  const filterJobCards = () => {
    if (userRole === 'TECHNICIAN') {
      // Technicians see all their cards
      setFilteredCards(jobCards);
    } else if (userRole === 'MANAGER') {
      // Managers see job cards pending their approval
      setFilteredCards(jobCards.filter(card => card.status === 'PENDING_MANAGER_APPROVAL'));
    } else if (userRole === 'INVENTORY_MANAGER') {
      // Inventory managers see job cards pending their approval
      setFilteredCards(jobCards.filter(card => card.status === 'PENDING_INVENTORY_APPROVAL'));
    } else {
      // Admin or other roles - apply status filter
      setFilteredCards(jobCards.filter(card => card.status === filterStatus));
    }
  };

  const getStatusBadgeClass = (status) => {
    const baseClass = 'status-badge';
    switch (status) {
      case 'DRAFT': return `${baseClass} draft`;
      case 'PENDING_MANAGER_APPROVAL': return `${baseClass} pending-manager`;
      case 'PENDING_INVENTORY_APPROVAL': return `${baseClass} pending-inventory`;
      case 'APPROVED': return `${baseClass} approved`;
      case 'IN_PROGRESS': return `${baseClass} in-progress`;
      case 'COMPLETED': return `${baseClass} completed`;
      default: return baseClass;
    }
  };

  const formatStatus = (status) => {
    return status.replace(/_/g, ' ');
  };

  if (loading) return <div className="loading">Loading job cards...</div>;

  return (
    <div className="job-card-list-container">
      <div className="list-header">
        <h2>Collision Repair Job Cards</h2>
        {userRole !== 'MANAGER' && userRole !== 'INVENTORY_MANAGER' && (
          <div className="filter-controls">
            <label>Filter by Status:</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="filter-select"
            >
              <option value="DRAFT">Draft</option>
              <option value="PENDING_MANAGER_APPROVAL">Pending Manager Approval</option>
              <option value="PENDING_INVENTORY_APPROVAL">Pending Inventory Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
        )}
      </div>

      {selectedJobCard ? (
        <JobCardDetail
          jobCardId={selectedJobCard}
          onClose={() => setSelectedJobCard(null)}
          userRole={userRole}
          userId={userId}
        />
      ) : (
        <>
          {filteredCards.length > 0 ? (
            <div className="job-cards-table">
              <table className="job-card-table">
                <thead>
                  <tr>
                    <th>Job Code</th>
                    <th>Vehicle</th>
                    <th>Customer</th>
                    <th>Technician</th>
                    <th>Priority</th>
                    <th>Parts</th>
                    <th>Est. Cost</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCards.map((card) => (
                    <tr key={card.jobCardId}>
                      <td className="job-code">{card.jobCardCode}</td>
                      <td>{card.vehicle?.make} {card.vehicle?.model}</td>
                      <td>{card.customer?.name}</td>
                      <td>{card.technician?.user?.username}</td>
                      <td>
                        <span className={`priority-badge ${card.priority.toLowerCase()}`}>
                          {card.priority}
                        </span>
                      </td>
                      <td className="parts-count">
                        <span className="badge">{card.requestedParts?.length || 0} parts</span>
                      </td>
                      <td className="cost">
                        ${(card.estimatedTotalCost || 0).toFixed(2)}
                      </td>
                      <td>
                        <span className={getStatusBadgeClass(card.status)}>
                          {formatStatus(card.status)}
                        </span>
                      </td>
                      <td className="date">
                        {new Date(card.createdAt).toLocaleDateString()}
                      </td>
                      <td className="action">
                        <button
                          onClick={() => setSelectedJobCard(card.jobCardId)}
                          className="btn btn-sm btn-primary"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="no-data">
              <p>No job cards found</p>
              {userRole === 'TECHNICIAN' && (
                <p className="hint">Create a new job card to get started</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default JobCardList;
