import React, { useState } from 'react';
import axios from 'axios';
import '../styles/FeedbackForm.css';

const FeedbackForm = ({ userId, onSuccess, isLoggedIn }) => {
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    rating: 5,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'rating' ? parseInt(value) : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!isLoggedIn) {
      setError('Please log in to submit feedback');
      return;
    }

    if (!userId) {
      setError('User ID is required');
      return;
    }

    if (!formData.title.trim() || !formData.message.trim()) {
      setError('Please fill in all fields');
      return;
    }

    if (formData.title.length < 5) {
      setError('Title must be at least 5 characters');
      return;
    }

    if (formData.message.length < 10) {
      setError('Message must be at least 10 characters');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post('/feedback/submit', formData, {
        headers: {
          'X-User-Id': userId,
          'Content-Type': 'application/json',
        },
      });

      if (response.data && response.data.data) {
        setSuccess('✓ Thank you! Your feedback has been submitted and is pending approval.');
        setFormData({
          title: '',
          message: '',
          rating: 5,
        });

        if (onSuccess) {
          onSuccess(response.data.data);
        }

        // Auto-clear success message after 5 seconds
        setTimeout(() => setSuccess(''), 5000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.details || err.message || 'Failed to submit feedback';
      setError('✗ Error: ' + errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="fb-form-wrapper">
        <div className="fb-form-container fb-login-prompt">
          <p>Please <a href="/login">log in</a> to submit feedback</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fb-form-wrapper">
      <div className="fb-form-container">
        <h2>📝 Share Your Feedback</h2>
        <p className="fb-subtitle">Help us improve our services with your valuable feedback</p>

        {error && <div className="fb-alert fb-alert-error">{error}</div>}
        {success && <div className="fb-alert fb-alert-success">{success}</div>}

        <form onSubmit={handleSubmit} className="fb-form">
          {/* Rating */}
          <div className="fb-form-group">
            <label htmlFor="rating">⭐ Rating</label>
            <div className="fb-rating-input">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`fb-star ${formData.rating >= star ? 'active' : ''}`}
                  onClick={() => setFormData((prev) => ({ ...prev, rating: star }))}
                  title={`${star} star${star > 1 ? 's' : ''}`}
                >
                  ★
                </button>
              ))}
              <span className="fb-rating-value">{formData.rating} / 5</span>
            </div>
          </div>

          {/* Title */}
          <div className="fb-form-group">
            <label htmlFor="title">📌 Feedback Title</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Brief title for your feedback (5-200 characters)"
              maxLength="200"
              required
              className="fb-input"
            />
            <small className="fb-char-count">
              {formData.title.length}/200 characters
            </small>
          </div>

          {/* Message */}
          <div className="fb-form-group">
            <label htmlFor="message">💬 Your Feedback Message</label>
            <textarea
              id="message"
              name="message"
              value={formData.message}
              onChange={handleChange}
              placeholder="Share your detailed feedback (10-2000 characters)"
              rows="6"
              maxLength="2000"
              required
              className="fb-textarea"
            />
            <small className="fb-char-count">
              {formData.message.length}/2000 characters
            </small>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="fb-submit-btn"
          >
            {loading ? '⏳ Submitting...' : '✓ Submit Feedback'}
          </button>
        </form>

        <div className="fb-form-note">
          <strong>Note:</strong> Your feedback will be reviewed by our team before appearing on the landing page.
        </div>
      </div>
    </div>
  );
};

export default FeedbackForm;
