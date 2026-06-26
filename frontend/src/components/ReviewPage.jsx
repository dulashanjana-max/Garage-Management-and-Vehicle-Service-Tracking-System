import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import '../styles/ReviewPage.css';

const ReviewPage = () => {
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';
  const { user } = useAuth();
  const [testimonials, setTestimonials] = useState([]);
  const [userReviews, setUserReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newReview, setNewReview] = useState({ title: '', message: '', rating: 5 });
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', message: '', rating: 5 });
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all' or 'mine'

  // Fetch testimonials on mount and when user changes
  useEffect(() => {
    if (user && user.userId) {
      fetchTestimonials();
    } else if (!user) {
      // Still fetch but won't filter My Reviews until user loads
      fetchTestimonials();
    }
  }, [user?.userId]); // Re-fetch when userId changes

  const fetchTestimonials = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/feedback/public/testimonials`);
      if (response.data && response.data.data) {
        // Filter to only show CUSTOMER reviews (or reviews without userRole field - newly added)
        const customerReviews = response.data.data.filter(
          (review) => !review.userRole || review.userRole === 'CUSTOMER'
        );
        setTestimonials(customerReviews);
        
        // Filter user's own reviews (only if user is a customer)
        if (user && user.userId && user.role === 'CUSTOMER') {
          const myReviews = customerReviews.filter(review => review.userId === user.userId);
          setUserReviews(myReviews);
        }
      }
    } catch (err) {
      console.error('Error fetching testimonials:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddReview = async () => {
    if (!user || !user.userId) {
      alert('Please log in to add a review');
      return;
    }

    if (user.role !== 'CUSTOMER') {
      alert('Only customers can add reviews');
      return;
    }

    if (!newReview.title.trim() || !newReview.message.trim()) {
      alert('Please fill in all fields');
      return;
    }

    try {
      setSubmitting(true);
      const response = await axios.post(
        `${API_BASE_URL}/feedback/submit`,
        {
          title: newReview.title,
          message: newReview.message,
          rating: newReview.rating
        },
        {
          headers: {
            'X-User-Id': user.userId,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.status === 201 || response.status === 200) {
        alert('Thank you for your review! It will be reviewed by our admin before appearing.');
        setNewReview({ title: '', message: '', rating: 5 });
        setShowAddForm(false);
        await fetchTestimonials();
      }
    } catch (err) {
      console.error('Error submitting review:', err);
      alert('Failed to submit review: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (review) => {
    setEditingId(review.feedbackId);
    setEditForm({
      title: review.title,
      message: review.message,
      rating: review.rating
    });
  };

  const handleUpdateSubmit = async () => {
    if (!editForm.title.trim() || !editForm.message.trim()) {
      alert('Please fill in all fields');
      return;
    }

    try {
      setSubmitting(true);
      const response = await axios.put(
        `${API_BASE_URL}/feedback/update/${editingId}`,
        {
          title: editForm.title,
          message: editForm.message,
          rating: editForm.rating
        },
        {
          headers: {
            'X-User-Id': user.userId,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.status === 200 || response.status === 201) {
        alert('Review updated successfully!');
        setEditingId(null);
        setEditForm({ title: '', message: '', rating: 5 });
        await fetchTestimonials();
      }
    } catch (err) {
      console.error('Error updating review:', err);
      alert('Failed to update review: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = async (feedbackId) => {
    if (!window.confirm('Are you sure you want to delete this review?')) {
      return;
    }

    try {
      const response = await axios.delete(
        `${API_BASE_URL}/feedback/delete/${feedbackId}`,
        {
          headers: {
            'X-User-Id': user.userId,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.status === 200 || response.status === 204) {
        alert('Review deleted successfully!');
        await fetchTestimonials();
      }
    } catch (err) {
      console.error('Error deleting review:', err);
      alert('Failed to delete review: ' + (err.response?.data?.message || err.message));
    }
  };

  const renderStars = (rating) => {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  const displayedReviews = activeTab === 'all' ? testimonials : userReviews;

  if (loading) {
    return (
      <div className="review-page">
        <div className="review-container">
          <h1>Loading reviews...</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="review-page">
      <div className="review-container">
        <div className="review-header">
          <h1>📝 My Reviews</h1>
          <p className="review-subtitle">Share your experience with Theekshana Motors</p>
        </div>

        {/* Add Review Button */}
        <div className="add-review-section">
          {user && user.role === 'CUSTOMER' && !showAddForm && (
            <button className="btn-add-review" onClick={() => setShowAddForm(true)}>
              ➕ Add Your Review
            </button>
          )}

          {/* Add Review Form */}
          {user && user.role === 'CUSTOMER' && showAddForm && (
            <div className="review-form-box">
              <h2>Share Your Experience</h2>
              <div className="form-group">
                <label>Review Title</label>
                <input
                  type="text"
                  placeholder="e.g., Excellent Service!"
                  value={newReview.title}
                  onChange={(e) => setNewReview({ ...newReview, title: e.target.value })}
                  className="form-input"
                  disabled={submitting}
                />
              </div>
              <div className="form-group">
                <label>Your Review</label>
                <textarea
                  placeholder="Tell us about your experience..."
                  value={newReview.message}
                  onChange={(e) => setNewReview({ ...newReview, message: e.target.value })}
                  className="form-textarea"
                  rows="5"
                  disabled={submitting}
                />
              </div>
              <div className="form-group">
                <label>Rating</label>
                <div className="rating-selector">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      className={`star-btn ${newReview.rating >= star ? 'active' : ''}`}
                      onClick={() => setNewReview({ ...newReview, rating: star })}
                      disabled={submitting}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-actions">
                <button
                  className="btn-save"
                  onClick={handleAddReview}
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : 'Submit Review'}
                </button>
                <button
                  className="btn-cancel"
                  onClick={() => {
                    setShowAddForm(false);
                    setNewReview({ title: '', message: '', rating: 5 });
                  }}
                  disabled={submitting}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Tabs */}
        {user && user.role === 'CUSTOMER' && (
          <div className="review-tabs">
            <button
              className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              All Reviews ({testimonials.length})
            </button>
            <button
              className={`tab-btn ${activeTab === 'mine' ? 'active' : ''}`}
              onClick={() => setActiveTab('mine')}
            >
              My Reviews ({userReviews.length})
            </button>
          </div>
        )}

        {/* Reviews List */}
        <div className="reviews-list">
          {displayedReviews.length === 0 ? (
            <div className="empty-state">
              <p>
                {activeTab === 'all'
                  ? 'No reviews yet. Be the first to share your experience!'
                  : "You haven't added any reviews yet. Click 'Add Your Review' to get started!"}
              </p>
            </div>
          ) : (
            displayedReviews.map((review) => {
              const isOwnReview = user && review.userId === user.userId;
              const isEditing = editingId === review.feedbackId;

              return (
                <div key={review.feedbackId} className="review-card">
                  {isEditing ? (
                    <div className="review-edit-form">
                      <h3>Edit Your Review</h3>
                      <div className="form-group">
                        <label>Title</label>
                        <input
                          type="text"
                          value={editForm.title}
                          onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                          className="form-input"
                        />
                      </div>
                      <div className="form-group">
                        <label>Review</label>
                        <textarea
                          value={editForm.message}
                          onChange={(e) => setEditForm({ ...editForm, message: e.target.value })}
                          className="form-textarea"
                          rows="4"
                        />
                      </div>
                      <div className="form-group">
                        <label>Rating</label>
                        <div className="rating-selector">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              className={`star-btn ${editForm.rating >= star ? 'active' : ''}`}
                              onClick={() => setEditForm({ ...editForm, rating: star })}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="form-actions">
                        <button className="btn-save" onClick={handleUpdateSubmit}>
                          Save Changes
                        </button>
                        <button className="btn-cancel" onClick={() => setEditingId(null)}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="review-content">
                        <div className="review-header-info">
                          <div className="rating-badge">{renderStars(review.rating)}</div>
                          <span className="rating-number">{review.rating}/5</span>
                        </div>

                        <h3 className="review-title">"{review.title}"</h3>
                        <p className="review-text">{review.message}</p>

                        <div className="review-meta">
                          <div className="author-info">
                            <div className="author-avatar">
                              {review.userName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="author-name">{review.userName}</p>
                              <p className="review-date">
                                {new Date(review.createdAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </p>
                            </div>
                          </div>

                          {isOwnReview && user.role === 'CUSTOMER' && (
                            <div className="review-actions">
                              <button
                                className="btn-edit"
                                onClick={() => handleEditClick(review)}
                                title="Edit your review"
                              >
                                ✏️
                              </button>
                              <button
                                className="btn-delete"
                                onClick={() => handleDeleteClick(review.feedbackId)}
                                title="Delete your review"
                              >
                                🗑️
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default ReviewPage;
