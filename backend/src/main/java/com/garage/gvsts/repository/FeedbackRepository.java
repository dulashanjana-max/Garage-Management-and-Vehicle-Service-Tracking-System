package com.garage.gvsts.repository;

import com.garage.gvsts.entity.Feedback;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FeedbackRepository extends JpaRepository<Feedback, Integer> {
    
    // Get all approved and public feedback (for landing page)
    @Query("SELECT f FROM Feedback f WHERE f.status = 'APPROVED' AND f.isPublic = true AND f.isDeleted = false ORDER BY f.createdAt DESC")
    List<Feedback> findApprovedPublicFeedback();
    
    // Get feedback by user
    @Query("SELECT f FROM Feedback f WHERE f.userId = :userId AND f.isDeleted = false ORDER BY f.createdAt DESC")
    List<Feedback> findByUserId(@Param("userId") Integer userId);
    
    // Get pending feedback (for admin)
    @Query("SELECT f FROM Feedback f WHERE f.status = 'PENDING' AND f.isDeleted = false ORDER BY f.createdAt DESC")
    List<Feedback> findPendingFeedback();
    
    // Get all non-deleted feedback (for admin)
    @Query("SELECT f FROM Feedback f WHERE f.isDeleted = false ORDER BY f.createdAt DESC")
    List<Feedback> findAllActive();
    
    // Get feedback by status
    @Query("SELECT f FROM Feedback f WHERE f.status = :status AND f.isDeleted = false ORDER BY f.createdAt DESC")
    List<Feedback> findByStatus(@Param("status") String status);
    
    // Count by status
    @Query("SELECT COUNT(f) FROM Feedback f WHERE f.status = :status AND f.isDeleted = false")
    Long countByStatus(@Param("status") String status);
    
    // Find by ID and ensure not deleted
    @Query("SELECT f FROM Feedback f WHERE f.feedbackId = :feedbackId AND f.isDeleted = false")
    Optional<Feedback> findByIdAndNotDeleted(@Param("feedbackId") Integer feedbackId);
}
