import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/AdminFeedbackManagement.css';

const AdminFeedbackManagement = ({ userRole }) => {
  const [feedbacks, setFeedbacks] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('pending');
  const [expandedId, setExpandedId] = useState(null);
  const [adminNotes, setAdminNotes] = useState({});

  useEffect(() => {
    if (userRole === 'ADMIN') {
      fetchFeedbackData();
    }
  }, [userRole, activeTab]);

  const fetchFeedbackData = async () => {
    try {
      setLoading(true);
      
      if (activeTab === 'pending') {
        const response = await axios.get('/feedback/admin/pending', {
          headers: { 'X-User-Role': userRole },
        });
        setFeedbacks(response.data.data || []);
      } else if (activeTab === 'all') {
        const response = await axios.get('/feedback/admin/all', {
          headers: { 'X-User-Role': userRole },
        });
        setFeedbacks(response.data.data || []);
      }

      // Fetch stats
      const statsResponse = await axios.get('/feedback/admin/stats', {
        headers: { 'X-User-Role': userRole },
      });
      setStats(statsResponse.data.data);
      setPendingCount(statsResponse.data.data?.pending || 0);
    } catch (err) {
      console.error('Error fetching feedback:', err);
      setError('Failed to load feedback');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (feedbackId, makePublic = false) => {
    try {
      const notes = adminNotes[feedbackId] || '';
      const response = await axios.put(
        `/feedback/admin/approve/${feedbackId}`,
        {},
        {
          params: {
            makePublic,
            adminNotes: notes,
          },
          headers: { 'X-User-Role': userRole },
        }
      );

      if (response.data.data) {
        setFeedbacks(feedbacks.filter((f) => f.feedbackId !== feedbackId));
        setPendingCount(Math.max(0, pendingCount - 1));
        setAdminNotes({ ...adminNotes, [feedbackId]: '' });
        alert('✓ Feedback approved successfully!');
      }
    } catch (err) {
      console.error('Error approving feedback:', err);
      alert('✗ Error approving feedback');
    }
  };

  const handleReject = async (feedbackId) => {
    try {
      const reason = adminNotes[feedbackId] || 'Does not meet quality standards';
      const response = await axios.put(
        `/feedback/admin/reject/${feedbackId}`,
        {},
        {
          params: { reason },
          headers: { 'X-User-Role': userRole },
        }
      );

      if (response.data.data) {
        setFeedbacks(feedbacks.filter((f) => f.feedbackId !== feedbackId));
        setPendingCount(Math.max(0, pendingCount - 1));
        setAdminNotes({ ...adminNotes, [feedbackId]: '' });
        alert('✗ Feedback rejected');
      }
    } catch (err) {
      console.error('Error rejecting feedback:', err);
      alert('✗ Error rejecting feedback');
    }
  };

  const renderStars = (rating) => {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  if (userRole !== 'ADMIN') {
    return (
      <div className="afm-container">
        <div className="afm-access-denied">
          <p>Access Denied. Admin privileges required.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="afm-container"><div className="afm-loading">Loading feedback...</div></div>;
  }

  return (
    <div className="afm-container">
      <div className="afm-header">
        <h2>📋 Feedback Management</h2>
        <p>Review and approve customer feedback</p>
      </div>

      {error && <div className="afm-alert afm-alert-error">{error}</div>}

      {/* Statistics Cards */}
      {stats && (
        <div className="afm-stats">
          <div className="afm-stat-card">
            <span className="afm-stat-number">{stats.total}</span>
            <span className="afm-stat-label">Total Feedback</span>
          </div>
          <div className="afm-stat-card afm-stat-warning">
            <span className="afm-stat-number">{stats.pending}</span>
            <span className="afm-stat-label">Pending Review</span>
          </div>
          <div className="afm-stat-card afm-stat-success">
            <span className="afm-stat-number">{stats.approved}</span>
            <span className="afm-stat-label">Approved</span>
          </div>
          <div className="afm-stat-card afm-stat-danger">
            <span className="afm-stat-number">{stats.rejected}</span>
            <span className="afm-stat-label">Rejected</span>
          </div>
          <div className="afm-stat-card">
            <span className="afm-stat-number">{stats.averageRating}</span>
            <span className="afm-stat-label">Avg Rating</span>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="afm-tabs">
        <button
          className={`afm-tab ${activeTab === 'pending' ? 'active' : ''}`}
          onClick={() => setActiveTab('pending')}
        >
          ⏳ Pending ({pendingCount})
        </button>
        <button
          className={`afm-tab ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          📊 All Feedback
        </button>
      </div>

      {/* Feedback List */}
      {feedbacks.length === 0 ? (
        <div className="afm-empty">
          <p>No feedback to display</p>
        </div>
      ) : (
        <div className="afm-list">
          {feedbacks.map((feedback) => (
            <div key={feedback.feedbackId} className="afm-card">
              <div className="afm-card-header">
                <div className="afm-card-info">
                  <h3 className="afm-card-title">{feedback.title}</h3>
                  <p className="afm-card-author">
                    By: <strong>{feedback.userName}</strong> ({feedback.userEmail})
                  </p>
                  <div className="afm-card-meta">
                    <span className="afm-rating">
                      {renderStars(feedback.rating)} {feedback.rating}/5
                    </span>
                    <span className={`afm-status afm-status-${feedback.status.toLowerCase()}`}>
                      {feedback.status}
                    </span>
                    <span className="afm-date">
                      {new Date(feedback.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="afm-card-body">
                <p className="afm-message">{feedback.message}</p>

                {feedback.adminNotes && (
                  <div className="afm-previous-notes">
                    <strong>Previous Admin Notes:</strong> {feedback.adminNotes}
                  </div>
                )}
              </div>

              <div className="afm-card-actions">
                {feedback.status === 'PENDING' && (
                  <>
                    <div className="afm-notes-input">
                      <textarea
                        placeholder="Admin notes (optional)..."
                        value={adminNotes[feedback.feedbackId] || ''}
                        onChange={(e) =>
                          setAdminNotes({
                            ...adminNotes,
                            [feedback.feedbackId]: e.target.value,
                          })
                        }
                        rows="2"
                      />
                    </div>

                    <div className="afm-button-group">
                      <button
                        className="afm-btn afm-btn-approve"
                        onClick={() => handleApprove(feedback.feedbackId, true)}
                        title="Approve and make public"
                      >
                        ✓ Approve & Publish
                      </button>
                      <button
                        className="afm-btn afm-btn-approve-private"
                        onClick={() => handleApprove(feedback.feedbackId, false)}
                        title="Approve but keep private"
                      >
                        ✓ Approve (Private)
                      </button>
                      <button
                        className="afm-btn afm-btn-reject"
                        onClick={() => handleReject(feedback.feedbackId)}
                        title="Reject feedback"
                      >
                        ✗ Reject
                      </button>
                    </div>
                  </>
                )}

                {feedback.status === 'APPROVED' && (
                  <div className="afm-approved-badge">
                    <span>✓ Approved</span>
                    {feedback.isPublic && <span className="afm-public-indicator">🌍 Public</span>}
                  </div>
                )}

                {feedback.status === 'REJECTED' && (
                  <div className="afm-rejected-badge">
                    <span>✗ Rejected</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminFeedbackManagement;
