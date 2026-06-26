package com.garage.gvsts.dto;

public class FeedbackSubmitDTO {
    
    private String title;
    private String message;
    private Integer rating;
    
    // Constructors
    public FeedbackSubmitDTO() {}
    
    public FeedbackSubmitDTO(String title, String message, Integer rating) {
        this.title = title;
        this.message = message;
        this.rating = rating;
    }
    
    // Getters and Setters
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    
    public Integer getRating() { return rating; }
    public void setRating(Integer rating) { this.rating = rating; }
}
