import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import '../styles/Testimonials.css';

const Testimonials = () => {
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';
  const { user } = useAuth();
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', message: '', rating: 5 });
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newReview, setNewReview] = useState({ title: '', message: '', rating: 5 });
  const [submitting, setSubmitting] = useState(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    fetchTestimonials();
  }, []);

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
      }
    } catch (err) {
      console.error('Error fetching testimonials:', err);
      setError('Unable to load testimonials');
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (testimonial) => {
    setEditingId(testimonial.feedbackId);
    setEditForm({
      title: testimonial.title,
      message: testimonial.message,
      rating: testimonial.rating
    });
  };

  const handleUpdateSubmit = async () => {
    try {
      if (!user || !user.id) {
        alert('Please log in to update your review');
        return;
      }

      const response = await axios.put(
        `${API_BASE_URL}/feedback/update/${editingId}`,
        editForm,
        {
          headers: {
            'X-User-Id': user.id,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.status === 200) {
        alert('Review updated successfully! It will be re-reviewed by our admin.');
        setEditingId(null);
        await fetchTestimonials();
      }
    } catch (err) {
      console.error('Error updating review:', err);
      alert('Failed to update review: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteClick = async (feedbackId) => {
    if (!user || !user.id) {
      alert('Please log in to delete your review');
      return;
    }

    try {
      const response = await axios.delete(
        `${API_BASE_URL}/feedback/delete/${feedbackId}`,
        {
          headers: {
            'X-User-Id': user.id
          }
        }
      );

      if (response.status === 200) {
        alert('Review deleted successfully');
        setDeleteConfirmId(null);
        await fetchTestimonials();
      }
    } catch (err) {
      console.error('Error deleting review:', err);
      alert('Failed to delete review: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleAddReview = async () => {
    if (!user || !user.id) {
      alert('Please log in to add a review');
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
            'X-User-Id': user.id,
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

  const renderStars = (rating) => {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  const handlePrevious = () => {
    setCurrentIndex((prev) =>
      prev === 0 ? testimonials.length - 1 : prev - 1
    );
  };

  const handleNext = () => {
    setCurrentIndex((prev) =>
      prev === testimonials.length - 1 ? 0 : prev + 1
    );
  };

  if (loading) {
    return (
      <section id="testimonials" className="testimonials-section">
        <div className="testimonials-container">
          <h2>Loading reviews...</h2>
        </div>
      </section>
    );
  }

  // Show nothing if there's an error AND no user logged in
  if (error && !user) {
    return null;
  }

  // Only calculate current testimonial if testimonials exist
  const currentTestimonial = testimonials.length > 0 ? testimonials[currentIndex] : null;
  const isOwnReview = user && currentTestimonial && currentTestimonial.userId === user.id;

  return (
    <section id="testimonials" className="testimonials-section">
      <div className="testimonials-container">
        <h2>💬 Customer Reviews</h2>
        <p className="testimonials-subtitle">
          See what our satisfied customers have to say
        </p>

        {/* Add Review Button - Shows only if user is logged in */}
        {user && !showAddForm && (
          <div className="add-review-button-container">
            <button
              className="btn-add-review"
              onClick={() => setShowAddForm(true)}
            >
              ➕ Add Your Review
            </button>
          </div>
        )}

        {/* Add Review Form - Shows only if user is logged in and form is open */}
        {user && showAddForm && (
          <div className="add-review-form">
            <h3>Share Your Experience</h3>
            <div className="form-group">
              <label>Review Title</label>
              <input
                type="text"
                placeholder="e.g., Great Service!"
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
                rows="4"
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

        {/* Carousel - Shows only if testimonials exist */}
        {testimonials.length > 0 && (
          <div className="testimonials-carousel">
            <div className="testimonial-card">
              {/* Edit Mode */}
              {editingId === currentTestimonial?.feedbackId && (
                <div className="testimonial-edit-form">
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
              )}

              {/* View Mode */}
              {editingId !== currentTestimonial?.feedbackId && (
                <>
                  <div className="testimonial-header">
                    <div className="testimonial-rating">
                      {renderStars(currentTestimonial.rating)}
                    </div>
                    <span className="testimonial-rating-number">
                      {currentTestimonial.rating}/5
                    </span>
                  </div>

                  <h3 className="testimonial-title">"{currentTestimonial.title}"</h3>

                  <p className="testimonial-message">
                    {currentTestimonial.message}
                  </p>

                  <div className="testimonial-footer">
                    <div className="testimonial-author">
                      <div className="author-avatar">
                        {currentTestimonial.userName.charAt(0).toUpperCase()}
                      </div>
                      <div className="author-info">
                        <p className="author-name">{currentTestimonial.userName}</p>
                        <p className="author-date">
                          {new Date(currentTestimonial.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                      </div>
                    </div>

                    {isOwnReview && (
                      <div className="testimonial-actions">
                        <button
                          className="btn-edit"
                          onClick={() => handleEditClick(currentTestimonial)}
                          title="Edit your review"
                        >
                          ✏️
                        </button>
                        <button
                          className="btn-delete"
                          onClick={() => setDeleteConfirmId(currentTestimonial.feedbackId)}
                          title="Delete your review"
                        >
                          🗑️
                        </button>
                      </div>
                    )}
                  </div>

                  {deleteConfirmId === currentTestimonial.feedbackId && (
                    <div className="delete-confirmation">
                      <p>Are you sure you want to delete this review?</p>
                      <div className="confirm-actions">
                        <button
                          className="btn-confirm-delete"
                          onClick={() => handleDeleteClick(currentTestimonial.feedbackId)}
                        >
                          Yes, Delete
                        </button>
                        <button
                          className="btn-cancel-delete"
                          onClick={() => setDeleteConfirmId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Navigation Controls */}
            <div className="testimonials-nav">
              <button
                className="testimonials-btn prev-btn"
                onClick={handlePrevious}
                title="Previous review"
              >
                ❮
              </button>

              <div className="testimonials-dots">
                {testimonials.map((_, index) => (
                  <button
                    key={index}
                    className={`dot ${index === currentIndex ? 'active' : ''}`}
                    onClick={() => setCurrentIndex(index)}
                    title={`Go to review ${index + 1}`}
                  />
                ))}
              </div>

              <button
                className="testimonials-btn next-btn"
                onClick={handleNext}
                title="Next review"
              >
                ❯
              </button>
            </div>
          </div>
        )}

        {/* Counter - Shows only if testimonials exist */}
        {testimonials.length > 0 && (
          <p className="testimonials-counter">
            {currentIndex + 1} / {testimonials.length}
          </p>
        )}
      </div>
    </section>
  );
};

export default Testimonials;
