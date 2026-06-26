package com.garage.gvsts.dto;

import com.garage.gvsts.entity.Feedback;
import java.time.LocalDateTime;

public class FeedbackDTO {
    private Integer feedbackId;
    private Integer userId;
    private String userName;
    private String userEmail;
    private Integer rating;
    private String title;
    private String message;
    private String status;
    private Boolean isPublic;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String adminNotes;
    
    // Constructor from Feedback entity
    public FeedbackDTO(Feedback feedback) {
        this.feedbackId = feedback.getFeedbackId();
        this.userId = feedback.getUserId();
        if (feedback.getUser() != null) {
            this.userName = feedback.getUser().getFullName();
            this.userEmail = feedback.getUser().getEmail();
        }
        this.rating = feedback.getRating();
        this.title = feedback.getTitle();
        this.message = feedback.getMessage();
        this.status = feedback.getStatus().toString();
        this.isPublic = feedback.getIsPublic();
        this.createdAt = feedback.getCreatedAt();
        this.updatedAt = feedback.getUpdatedAt();
        this.adminNotes = feedback.getAdminNotes();
    }
    
    // Public testimonial DTO (minimal info for public display)
    public static class PublicTestimonialDTO {
        private Integer feedbackId;
        private Integer userId;
        private String userRole;
        private String title;
        private String message;
        private Integer rating;
        private String userName;
        private LocalDateTime createdAt;
        
        public PublicTestimonialDTO(Feedback feedback) {
            this.feedbackId = feedback.getFeedbackId();
            this.userId = feedback.getUserId();
            this.userRole = feedback.getUser() != null ? feedback.getUser().getRole().toString() : null;
            this.title = feedback.getTitle();
            this.message = feedback.getMessage();
            this.rating = feedback.getRating();
            this.userName = feedback.getUser() != null ? feedback.getUser().getFullName() : "Anonymous";
            this.createdAt = feedback.getCreatedAt();
        }
        
        // Getters
        public Integer getFeedbackId() { return feedbackId; }
        public Integer getUserId() { return userId; }
        public String getUserRole() { return userRole; }
        public String getTitle() { return title; }
        public String getMessage() { return message; }
        public Integer getRating() { return rating; }
        public String getUserName() { return userName; }
        public LocalDateTime getCreatedAt() { return createdAt; }
    }
    
    // Getters and Setters
    public Integer getFeedbackId() { return feedbackId; }
    public void setFeedbackId(Integer feedbackId) { this.feedbackId = feedbackId; }
    
    public Integer getUserId() { return userId; }
    public void setUserId(Integer userId) { this.userId = userId; }
    
    public String getUserName() { return userName; }
    public void setUserName(String userName) { this.userName = userName; }
    
    public String getUserEmail() { return userEmail; }
    public void setUserEmail(String userEmail) { this.userEmail = userEmail; }
    
    public Integer getRating() { return rating; }
    public void setRating(Integer rating) { this.rating = rating; }
    
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    
    public Boolean getIsPublic() { return isPublic; }
    public void setIsPublic(Boolean isPublic) { this.isPublic = isPublic; }
    
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
    
    public String getAdminNotes() { return adminNotes; }
    public void setAdminNotes(String adminNotes) { this.adminNotes = adminNotes; }
}
