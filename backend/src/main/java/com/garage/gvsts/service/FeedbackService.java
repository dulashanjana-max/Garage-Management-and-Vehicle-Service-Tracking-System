package com.garage.gvsts.service;

import com.garage.gvsts.dto.FeedbackDTO;
import com.garage.gvsts.dto.FeedbackSubmitDTO;
import com.garage.gvsts.entity.Feedback;
import com.garage.gvsts.entity.User;
import com.garage.gvsts.repository.FeedbackRepository;
import com.garage.gvsts.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class FeedbackService {
    
    private static final Logger logger = LoggerFactory.getLogger(FeedbackService.class);
    
    @Autowired
    private FeedbackRepository feedbackRepository;
    
    @Autowired
    private UserRepository userRepository;
    
    /**
     * Submit new feedback from a user
     */
    public FeedbackDTO submitFeedback(Integer userId, FeedbackSubmitDTO feedbackSubmitDTO) {
        try {
            // Verify user exists
            Optional<User> userOptional = userRepository.findById(userId);
            if (!userOptional.isPresent()) {
                throw new RuntimeException("User not found with ID: " + userId);
            }
            
            // Create new feedback entity
            Feedback feedback = new Feedback();
            feedback.setUserId(userId);
            feedback.setUser(userOptional.get());
            feedback.setTitle(feedbackSubmitDTO.getTitle());
            feedback.setMessage(feedbackSubmitDTO.getMessage());
            feedback.setRating(feedbackSubmitDTO.getRating());
            feedback.setStatus(Feedback.FeedbackStatus.PENDING);
            feedback.setIsPublic(false);
            feedback.setIsDeleted(false);
            
            Feedback savedFeedback = feedbackRepository.save(feedback);
            logger.info("Feedback submitted successfully by user: {}", userId);
            
            return new FeedbackDTO(savedFeedback);
        } catch (Exception e) {
            logger.error("Error submitting feedback: {}", e.getMessage(), e);
            throw new RuntimeException("Error submitting feedback: " + e.getMessage());
        }
    }
    
    /**
     * Get approved and public feedback for landing page (including all CUSTOMER reviews for development)
     */
    public List<FeedbackDTO.PublicTestimonialDTO> getPublicTestimonials() {
        try {
            List<Feedback> allReviews = feedbackRepository.findAll();
            return allReviews.stream()
                    .filter(f -> f.getUser() != null && "CUSTOMER".equals(f.getUser().getRole().toString()))
                    .filter(f -> !f.getIsDeleted())
                    .map(FeedbackDTO.PublicTestimonialDTO::new)
                    .collect(Collectors.toList());
        } catch (Exception e) {
            logger.error("Error fetching public testimonials: {}", e.getMessage(), e);
            return List.of();
        }
    }
    
    /**
     * Get feedback submitted by a specific user
     */
    public List<FeedbackDTO> getMyFeedback(Integer userId) {
        try {
            // Verify user exists
            if (!userRepository.findById(userId).isPresent()) {
                throw new RuntimeException("User not found with ID: " + userId);
            }
            
            List<Feedback> userFeedback = feedbackRepository.findByUserId(userId);
            return userFeedback.stream()
                    .map(FeedbackDTO::new)
                    .collect(Collectors.toList());
        } catch (Exception e) {
            logger.error("Error fetching user feedback for user {}: {}", userId, e.getMessage(), e);
            throw new RuntimeException("Error fetching feedback: " + e.getMessage());
        }
    }
    
    /**
     * Get pending feedback (for admin review)
     */
    public List<FeedbackDTO> getPendingFeedback() {
        try {
            List<Feedback> pendingFeedback = feedbackRepository.findPendingFeedback();
            return pendingFeedback.stream()
                    .map(FeedbackDTO::new)
                    .collect(Collectors.toList());
        } catch (Exception e) {
            logger.error("Error fetching pending feedback: {}", e.getMessage(), e);
            throw new RuntimeException("Error fetching pending feedback: " + e.getMessage());
        }
    }
    
    /**
     * Get all feedback (for admin)
     */
    public List<FeedbackDTO> getAllFeedback() {
        try {
            List<Feedback> allFeedback = feedbackRepository.findAllActive();
            return allFeedback.stream()
                    .map(FeedbackDTO::new)
                    .collect(Collectors.toList());
        } catch (Exception e) {
            logger.error("Error fetching all feedback: {}", e.getMessage(), e);
            throw new RuntimeException("Error fetching feedback: " + e.getMessage());
        }
    }
    
    /**
     * Get feedback by status
     */
    public List<FeedbackDTO> getFeedbackByStatus(String status) {
        try {
            List<Feedback> feedbackByStatus = feedbackRepository.findByStatus(status);
            return feedbackByStatus.stream()
                    .map(FeedbackDTO::new)
                    .collect(Collectors.toList());
        } catch (Exception e) {
            logger.error("Error fetching feedback by status {}: {}", status, e.getMessage(), e);
            throw new RuntimeException("Error fetching feedback: " + e.getMessage());
        }
    }
    
    /**
     * Get feedback by ID
     */
    public Optional<FeedbackDTO> getFeedbackById(Integer feedbackId) {
        try {
            Optional<Feedback> feedback = feedbackRepository.findByIdAndNotDeleted(feedbackId);
            return feedback.map(FeedbackDTO::new);
        } catch (Exception e) {
            logger.error("Error fetching feedback by ID {}: {}", feedbackId, e.getMessage(), e);
            return Optional.empty();
        }
    }
    
    /**
     * Approve feedback and optionally make it public
     */
    public FeedbackDTO approveFeedback(Integer feedbackId, Boolean makePublic, String adminNotes) {
        try {
            Optional<Feedback> feedbackOptional = feedbackRepository.findByIdAndNotDeleted(feedbackId);
            if (!feedbackOptional.isPresent()) {
                throw new RuntimeException("Feedback not found with ID: " + feedbackId);
            }
            
            Feedback feedback = feedbackOptional.get();
            feedback.setStatus(Feedback.FeedbackStatus.APPROVED);
            feedback.setIsPublic(makePublic != null ? makePublic : false);
            if (adminNotes != null) {
                feedback.setAdminNotes(adminNotes);
            }
            
            Feedback updatedFeedback = feedbackRepository.save(feedback);
            logger.info("Feedback {} approved by admin", feedbackId);
            
            return new FeedbackDTO(updatedFeedback);
        } catch (Exception e) {
            logger.error("Error approving feedback {}: {}", feedbackId, e.getMessage(), e);
            throw new RuntimeException("Error approving feedback: " + e.getMessage());
        }
    }
    
    /**
     * Reject feedback
     */
    public FeedbackDTO rejectFeedback(Integer feedbackId, String rejectionReason) {
        try {
            Optional<Feedback> feedbackOptional = feedbackRepository.findByIdAndNotDeleted(feedbackId);
            if (!feedbackOptional.isPresent()) {
                throw new RuntimeException("Feedback not found with ID: " + feedbackId);
            }
            
            Feedback feedback = feedbackOptional.get();
            feedback.setStatus(Feedback.FeedbackStatus.REJECTED);
            feedback.setAdminNotes(rejectionReason);
            
            Feedback updatedFeedback = feedbackRepository.save(feedback);
            logger.info("Feedback {} rejected by admin", feedbackId);
            
            return new FeedbackDTO(updatedFeedback);
        } catch (Exception e) {
            logger.error("Error rejecting feedback {}: {}", feedbackId, e.getMessage(), e);
            throw new RuntimeException("Error rejecting feedback: " + e.getMessage());
        }
    }
    
    /**
     * Delete feedback (soft delete)
     */
    public void deleteFeedback(Integer feedbackId) {
        try {
            Optional<Feedback> feedbackOptional = feedbackRepository.findByIdAndNotDeleted(feedbackId);
            if (!feedbackOptional.isPresent()) {
                throw new RuntimeException("Feedback not found with ID: " + feedbackId);
            }
            
            Feedback feedback = feedbackOptional.get();
            feedback.setIsDeleted(true);
            feedbackRepository.save(feedback);
            logger.info("Feedback {} deleted", feedbackId);
        } catch (Exception e) {
            logger.error("Error deleting feedback {}: {}", feedbackId, e.getMessage(), e);
            throw new RuntimeException("Error deleting feedback: " + e.getMessage());
        }
    }
    
    /**
     * Get feedback statistics
     */
    public java.util.Map<String, Object> getFeedbackStats() {
        try {
            java.util.Map<String, Object> stats = new java.util.HashMap<>();
            stats.put("total", feedbackRepository.findAllActive().size());
            stats.put("pending", feedbackRepository.countByStatus("PENDING"));
            stats.put("approved", feedbackRepository.countByStatus("APPROVED"));
            stats.put("rejected", feedbackRepository.countByStatus("REJECTED"));
            
            List<Feedback> allFeedback = feedbackRepository.findAllActive();
            double avgRating = allFeedback.stream()
                    .mapToInt(Feedback::getRating)
                    .average()
                    .orElse(0.0);
            stats.put("averageRating", Math.round(avgRating * 10.0) / 10.0);
            
            return stats;
        } catch (Exception e) {
            logger.error("Error fetching feedback stats: {}", e.getMessage(), e);
            throw new RuntimeException("Error fetching stats: " + e.getMessage());
        }
    }
    
    /**
     * Update feedback by user (only their own feedback)
     */
    public FeedbackDTO updateUserFeedback(Integer feedbackId, Integer userId, FeedbackSubmitDTO feedbackSubmitDTO) throws IllegalAccessException {
        try {
            Optional<Feedback> feedbackOptional = feedbackRepository.findByIdAndNotDeleted(feedbackId);
            if (!feedbackOptional.isPresent()) {
                throw new RuntimeException("Feedback not found with ID: " + feedbackId);
            }
            
            Feedback feedback = feedbackOptional.get();
            
            // Verify that the user owns this feedback
            if (!feedback.getUserId().equals(userId)) {
                throw new IllegalAccessException("User can only update their own feedback");
            }
            
            // Update feedback fields
            feedback.setTitle(feedbackSubmitDTO.getTitle());
            feedback.setMessage(feedbackSubmitDTO.getMessage());
            feedback.setRating(feedbackSubmitDTO.getRating());
            
            // Reset status to PENDING after user update
            feedback.setStatus(Feedback.FeedbackStatus.PENDING);
            feedback.setIsPublic(false);
            
            Feedback updatedFeedback = feedbackRepository.save(feedback);
            logger.info("Feedback {} updated by user {}", feedbackId, userId);
            
            return new FeedbackDTO(updatedFeedback);
        } catch (IllegalAccessException e) {
            throw e;
        } catch (Exception e) {
            logger.error("Error updating feedback {}: {}", feedbackId, e.getMessage(), e);
            throw new RuntimeException("Error updating feedback: " + e.getMessage());
        }
    }
    
    /**
     * Delete feedback by user (only their own feedback)
     */
    public void deleteUserFeedback(Integer feedbackId, Integer userId) throws IllegalAccessException {
        try {
            Optional<Feedback> feedbackOptional = feedbackRepository.findByIdAndNotDeleted(feedbackId);
            if (!feedbackOptional.isPresent()) {
                throw new RuntimeException("Feedback not found with ID: " + feedbackId);
            }
            
            Feedback feedback = feedbackOptional.get();
            
            // Verify that the user owns this feedback
            if (!feedback.getUserId().equals(userId)) {
                throw new IllegalAccessException("User can only delete their own feedback");
            }
            
            // Soft delete
            feedback.setIsDeleted(true);
            feedbackRepository.save(feedback);
            logger.info("Feedback {} deleted by user {}", feedbackId, userId);
        } catch (IllegalAccessException e) {
            throw e;
        } catch (Exception e) {
            logger.error("Error deleting feedback {}: {}", feedbackId, e.getMessage(), e);
            throw new RuntimeException("Error deleting feedback: " + e.getMessage());
        }
    }
}
