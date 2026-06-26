import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../styles/MyFeedback.css';

const MyFeedback = ({ userId, isLoggedIn }) => {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    if (isLoggedIn && userId) {
      fetchMyFeedback();
    } else {
      setLoading(false);
    }
  }, [userId, isLoggedIn]);

  const fetchMyFeedback = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/feedback/my-feedback', {
        headers: {
          'X-User-Id': userId,
        },
      });

      if (response.data && response.data.data) {
        setFeedbacks(response.data.data);
      }
    } catch (err) {
      console.error('Error fetching feedback:', err);
      setError('Failed to load your feedback');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      PENDING: { class: 'status-pending', icon: '⏳', label: 'Pending Approval' },
      APPROVED: { class: 'status-approved', icon: '✓', label: 'Approved' },
      REJECTED: { class: 'status-rejected', icon: '✗', label: 'Rejected' },
    };
    return badges[status] || badges.PENDING;
  };

  const renderStars = (rating) => {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isLoggedIn) {
    return (
      <div className="mf-container">
        <div className="mf-login-prompt">
          <p>Please <a href="/login">log in</a> to view your feedback</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mf-container">
        <div className="mf-loading">Loading your feedback...</div>
      </div>
    );
  }

  return (
    <div className="mf-container">
      <div className="mf-header">
        <h2>📋 My Feedback</h2>
        <p className="mf-subtitle">View and manage your submitted feedback</p>
      </div>

      {error && <div className="mf-alert mf-alert-error">{error}</div>}

      {feedbacks.length === 0 ? (
        <div className="mf-empty-state">
          <div className="mf-empty-icon">💭</div>
          <h3>No feedback submitted yet</h3>
          <p>Share your experience with us by submitting feedback</p>
          {/* Button to scroll to feedback form if available */}
        </div>
      ) : (
        <div className="mf-stats">
          <div className="mf-stat-card">
            <span className="mf-stat-number">{feedbacks.length}</span>
            <span className="mf-stat-label">Total Feedback</span>
          </div>

          <div className="mf-stat-card">
            <span className="mf-stat-number">
              {feedbacks.filter((f) => f.status === 'APPROVED').length}
            </span>
            <span className="mf-stat-label">Approved</span>
          </div>

          <div className="mf-stat-card">
            <span className="mf-stat-number">
              {feedbacks.filter((f) => f.status === 'PENDING').length}
            </span>
            <span className="mf-stat-label">Pending</span>
          </div>

          <div className="mf-stat-card">
            <span className="mf-stat-number">
              {feedbacks.filter((f) => f.status === 'REJECTED').length}
            </span>
            <span className="mf-stat-label">Rejected</span>
          </div>
        </div>
      )}

      {feedbacks.length > 0 && (
        <div className="mf-list">
          {feedbacks.map((feedback) => {
            const statusBadge = getStatusBadge(feedback.status);
            const isExpanded = expandedId === feedback.feedbackId;

            return (
              <div key={feedback.feedbackId} className="mf-card">
                <div className="mf-card-header">
                  <div className="mf-card-title-section">
                    <h3 className="mf-card-title">{feedback.title}</h3>
                    <div className="mf-rating">
                      {renderStars(feedback.rating)}
                      <span className="mf-rating-num">{feedback.rating}/5</span>
                    </div>
                  </div>

                  <div className="mf-card-meta">
                    <span className={`mf-status-badge ${statusBadge.class}`}>
                      {statusBadge.icon} {statusBadge.label}
                    </span>
                    <span className="mf-date">{formatDate(feedback.createdAt)}</span>
                  </div>
                </div>

                <div className={`mf-card-body ${isExpanded ? 'expanded' : ''}`}>
                  <p className="mf-message">{feedback.message}</p>

                  {feedback.status === 'APPROVED' && feedback.isPublic && (
                    <div className="mf-public-badge">
                      🌍 This feedback is displayed on our landing page
                    </div>
                  )}

                  {feedback.adminNotes && (
                    <div className="mf-admin-notes">
                      <strong>Admin Note:</strong> {feedback.adminNotes}
                    </div>
                  )}
                </div>

                <button
                  className="mf-expand-btn"
                  onClick={() =>
                    setExpandedId(isExpanded ? null : feedback.feedbackId)
                  }
                >
                  {isExpanded ? '▼ Hide' : '▶ View More'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyFeedback;
