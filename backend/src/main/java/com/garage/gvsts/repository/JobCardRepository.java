package com.garage.gvsts.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.garage.gvsts.entity.JobCard;
import com.garage.gvsts.entity.JobCard.JobCardStatus;

import java.util.List;
import java.util.Optional;

@Repository
public interface JobCardRepository extends JpaRepository<JobCard, Integer> {
    Optional<JobCard> findByJobCardCode(String jobCardCode);
    
    List<JobCard> findByVehicleId(Integer vehicleId);
    
    List<JobCard> findByCustomerId(Integer customerId);
    
    List<JobCard> findByTechnicianId(Integer technicianId);
    
    List<JobCard> findByStatus(JobCardStatus status);
    
    List<JobCard> findByStatusAndIsArchived(JobCardStatus status, Boolean isArchived);
    
    List<JobCard> findByIsArchivedFalseOrderByCreatedAtDesc();
    
    List<JobCard> findByStatusAndIsArchivedFalse(JobCardStatus status);
    
    List<JobCard> findAllByOrderByCreatedAtDesc();
}
