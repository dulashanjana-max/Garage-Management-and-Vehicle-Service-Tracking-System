-- ─────────────────────────────────────────────────────────────────────────
-- Feedback System Database Schema
-- ─────────────────────────────────────────────────────────────────────────
-- Run this script to create the feedback table in your database

-- Create feedback table
CREATE TABLE IF NOT EXISTS feedback (
  feedback_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(200),
  message TEXT,
  status ENUM('PENDING', 'APPROVED', 'REJECTED') DEFAULT 'PENDING' NOT NULL,
  is_public BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP NOT NULL,
  admin_notes TEXT,
  is_deleted BOOLEAN DEFAULT FALSE NOT NULL,
  
  -- Foreign key constraint
  CONSTRAINT fk_feedback_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  
  -- Indexes for performance
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_is_public (is_public),
  INDEX idx_created_at (created_at),
  INDEX idx_user_status (user_id, status)
);

-- Add sample comment
ALTER TABLE feedback COMMENT = 'Stores customer feedback and testimonials for the garage management system';

-- ─────────────────────────────────────────────────────────────────────────
-- Sample Queries for Testing
-- ─────────────────────────────────────────────────────────────────────────

-- View all approved public feedback (for landing page)
-- SELECT * FROM feedback 
-- WHERE status = 'APPROVED' AND is_public = TRUE AND is_deleted = FALSE 
-- ORDER BY created_at DESC;

-- View all pending feedback (for admin review)
-- SELECT * FROM feedback 
-- WHERE status = 'PENDING' AND is_deleted = FALSE 
-- ORDER BY created_at DESC;

-- View feedback statistics
-- SELECT 
--   COUNT(*) as total,
--   SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) as pending,
--   SUM(CASE WHEN status = 'APPROVED' THEN 1 ELSE 0 END) as approved,
--   SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) as rejected,
--   ROUND(AVG(rating), 1) as average_rating
-- FROM feedback 
-- WHERE is_deleted = FALSE;

-- View feedback by specific user
-- SELECT * FROM feedback 
-- WHERE user_id = ? AND is_deleted = FALSE 
-- ORDER BY created_at DESC;
