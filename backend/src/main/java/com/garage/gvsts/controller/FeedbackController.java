package com.garage.gvsts.controller;

import com.garage.gvsts.dto.FeedbackDTO;
import com.garage.gvsts.dto.FeedbackSubmitDTO;
import com.garage.gvsts.service.FeedbackService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/feedback")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001"})
public class FeedbackController {
    
    private static final Logger logger = LoggerFactory.getLogger(FeedbackController.class);
    
    @Autowired
    private FeedbackService feedbackService;
    
    /**
     * Submit new feedback (authenticated users only)
     */
    @PostMapping("/submit")
    public ResponseEntity<?> submitFeedback(
            @RequestHeader(value = "X-User-Id", required = true) Integer userId,
            @RequestBody FeedbackSubmitDTO feedbackSubmitDTO) {
        try {
            if (userId == null || userId <= 0) {
                return ResponseEntity.badRequest()
                        .body(new ErrorResponse("Invalid user ID"));
            }
            
            FeedbackDTO feedback = feedbackService.submitFeedback(userId, feedbackSubmitDTO);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of("message", "Feedback submitted successfully", "data", feedback));
        } catch (Exception e) {
            logger.error("Error submitting feedback: {}", e.getMessage(), e);
            return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Error submitting feedback", e.getMessage()));
        }
    }
    
    /**
     * Get public testimonials for landing page (public endpoint - no auth required)
     */
    @GetMapping("/public/testimonials")
    public ResponseEntity<?> getPublicTestimonials() {
        try {
            List<FeedbackDTO.PublicTestimonialDTO> testimonials = feedbackService.getPublicTestimonials();
            return ResponseEntity.ok(Map.of(
                    "message", "Public testimonials retrieved successfully",
                    "data", testimonials,
                    "count", testimonials.size()
            ));
        } catch (Exception e) {
            logger.error("Error fetching public testimonials: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Error fetching testimonials", e.getMessage()));
        }
    }
    
    /**
     * Get user's own feedback
     */
    @GetMapping("/my-feedback")
    public ResponseEntity<?> getMyFeedback(
            @RequestHeader(value = "X-User-Id", required = true) Integer userId) {
        try {
            if (userId == null || userId <= 0) {
                return ResponseEntity.badRequest()
                        .body(new ErrorResponse("Invalid user ID"));
            }
            
            List<FeedbackDTO> myFeedback = feedbackService.getMyFeedback(userId);
            return ResponseEntity.ok(Map.of(
                    "message", "Your feedback retrieved successfully",
                    "data", myFeedback,
                    "count", myFeedback.size()
            ));
        } catch (Exception e) {
            logger.error("Error fetching user feedback: {}", e.getMessage(), e);
            return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Error fetching feedback", e.getMessage()));
        }
    }
    
    /**
     * Get feedback by ID
     */
    @GetMapping("/{feedbackId}")
    public ResponseEntity<?> getFeedbackById(@PathVariable Integer feedbackId) {
        try {
            return feedbackService.getFeedbackById(feedbackId)
                    .map(feedback -> ResponseEntity.ok(Map.of(
                            "message", "Feedback retrieved successfully",
                            "data", feedback
                    )))
                    .orElseGet(() -> ResponseEntity.notFound().build());
        } catch (Exception e) {
            logger.error("Error fetching feedback: {}", e.getMessage(), e);
            return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Error fetching feedback", e.getMessage()));
        }
    }
    
    /**
     * ADMIN ONLY: Get all feedback
     */
    @GetMapping("/admin/all")
    public ResponseEntity<?> getAllFeedback(
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        try {
            if (!"ADMIN".equalsIgnoreCase(userRole)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new ErrorResponse("Access denied. Admin role required."));
            }
            
            List<FeedbackDTO> allFeedback = feedbackService.getAllFeedback();
            return ResponseEntity.ok(Map.of(
                    "message", "All feedback retrieved successfully",
                    "data", allFeedback,
                    "count", allFeedback.size()
            ));
        } catch (Exception e) {
            logger.error("Error fetching all feedback: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Error fetching feedback", e.getMessage()));
        }
    }
    
    /**
     * ADMIN ONLY: Get pending feedback
     */
    @GetMapping("/admin/pending")
    public ResponseEntity<?> getPendingFeedback(
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        try {
            if (!"ADMIN".equalsIgnoreCase(userRole)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new ErrorResponse("Access denied. Admin role required."));
            }
            
            List<FeedbackDTO> pendingFeedback = feedbackService.getPendingFeedback();
            return ResponseEntity.ok(Map.of(
                    "message", "Pending feedback retrieved successfully",
                    "data", pendingFeedback,
                    "count", pendingFeedback.size()
            ));
        } catch (Exception e) {
            logger.error("Error fetching pending feedback: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Error fetching feedback", e.getMessage()));
        }
    }
    
    /**
     * ADMIN ONLY: Get feedback statistics
     */
    @GetMapping("/admin/stats")
    public ResponseEntity<?> getFeedbackStats(
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        try {
            if (!"ADMIN".equalsIgnoreCase(userRole)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new ErrorResponse("Access denied. Admin role required."));
            }
            
            Map<String, Object> stats = feedbackService.getFeedbackStats();
            return ResponseEntity.ok(Map.of(
                    "message", "Feedback statistics retrieved successfully",
                    "data", stats
            ));
        } catch (Exception e) {
            logger.error("Error fetching feedback stats: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Error fetching statistics", e.getMessage()));
        }
    }
    
    /**
     * ADMIN ONLY: Approve feedback
     */
    @PutMapping("/admin/approve/{feedbackId}")
    public ResponseEntity<?> approveFeedback(
            @PathVariable Integer feedbackId,
            @RequestParam(value = "makePublic", required = false, defaultValue = "false") Boolean makePublic,
            @RequestParam(value = "adminNotes", required = false) String adminNotes,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        try {
            if (!"ADMIN".equalsIgnoreCase(userRole)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new ErrorResponse("Access denied. Admin role required."));
            }
            
            FeedbackDTO approvedFeedback = feedbackService.approveFeedback(feedbackId, makePublic, adminNotes);
            return ResponseEntity.ok(Map.of(
                    "message", "Feedback approved successfully",
                    "data", approvedFeedback
            ));
        } catch (Exception e) {
            logger.error("Error approving feedback: {}", e.getMessage(), e);
            return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Error approving feedback", e.getMessage()));
        }
    }
    
    /**
     * ADMIN ONLY: Reject feedback
     */
    @PutMapping("/admin/reject/{feedbackId}")
    public ResponseEntity<?> rejectFeedback(
            @PathVariable Integer feedbackId,
            @RequestParam(value = "reason", required = false) String rejectionReason,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        try {
            if (!"ADMIN".equalsIgnoreCase(userRole)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new ErrorResponse("Access denied. Admin role required."));
            }
            
            FeedbackDTO rejectedFeedback = feedbackService.rejectFeedback(feedbackId, rejectionReason);
            return ResponseEntity.ok(Map.of(
                    "message", "Feedback rejected successfully",
                    "data", rejectedFeedback
            ));
        } catch (Exception e) {
            logger.error("Error rejecting feedback: {}", e.getMessage(), e);
            return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Error rejecting feedback", e.getMessage()));
        }
    }
    
    /**
     * ADMIN ONLY: Delete feedback
     */
    @DeleteMapping("/admin/delete/{feedbackId}")
    public ResponseEntity<?> deleteFeedback(
            @PathVariable Integer feedbackId,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        try {
            if (!"ADMIN".equalsIgnoreCase(userRole)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(new ErrorResponse("Access denied. Admin role required."));
            }
            
            feedbackService.deleteFeedback(feedbackId);
            return ResponseEntity.ok(Map.of(
                    "message", "Feedback deleted successfully"
            ));
        } catch (Exception e) {
            logger.error("Error deleting feedback: {}", e.getMessage(), e);
            return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Error deleting feedback", e.getMessage()));
        }
    }
    
    /**
     * User: Update their own feedback
     */
    @PutMapping("/update/{feedbackId}")
    public ResponseEntity<?> updateUserFeedback(
            @PathVariable Integer feedbackId,
            @RequestHeader(value = "X-User-Id", required = true) Integer userId,
            @RequestBody FeedbackSubmitDTO feedbackSubmitDTO) {
        try {
            if (userId == null || userId <= 0) {
                return ResponseEntity.badRequest()
                        .body(new ErrorResponse("Invalid user ID"));
            }
            
            FeedbackDTO updatedFeedback = feedbackService.updateUserFeedback(feedbackId, userId, feedbackSubmitDTO);
            return ResponseEntity.ok(Map.of(
                    "message", "Feedback updated successfully",
                    "data", updatedFeedback
            ));
        } catch (IllegalAccessException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new ErrorResponse("Cannot update feedback of other users"));
        } catch (Exception e) {
            logger.error("Error updating feedback: {}", e.getMessage(), e);
            return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Error updating feedback", e.getMessage()));
        }
    }
    
    /**
     * User: Delete their own feedback
     */
    @DeleteMapping("/delete/{feedbackId}")
    public ResponseEntity<?> deleteUserFeedback(
            @PathVariable Integer feedbackId,
            @RequestHeader(value = "X-User-Id", required = true) Integer userId) {
        try {
            if (userId == null || userId <= 0) {
                return ResponseEntity.badRequest()
                        .body(new ErrorResponse("Invalid user ID"));
            }
            
            feedbackService.deleteUserFeedback(feedbackId, userId);
            return ResponseEntity.ok(Map.of(
                    "message", "Feedback deleted successfully"
            ));
        } catch (IllegalAccessException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new ErrorResponse("Cannot delete feedback of other users"));
        } catch (Exception e) {
            logger.error("Error deleting feedback: {}", e.getMessage(), e);
            return ResponseEntity.badRequest()
                    .body(new ErrorResponse("Error deleting feedback", e.getMessage()));
        }
    }
}
