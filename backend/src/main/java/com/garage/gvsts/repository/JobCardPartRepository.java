package com.garage.gvsts.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.garage.gvsts.entity.JobCardPart;
import com.garage.gvsts.entity.JobCardPart.PartStatus;

import java.util.List;

@Repository
public interface JobCardPartRepository extends JpaRepository<JobCardPart, Integer> {
    
    @Query("SELECT p FROM JobCardPart p WHERE p.jobCard.jobCardId = :jobCardId")
    List<JobCardPart> findByJobCardId(@Param("jobCardId") Integer jobCardId);
    
    List<JobCardPart> findByInventoryItemId(Integer inventoryItemId);
    
    List<JobCardPart> findByStatus(PartStatus status);
    
    @Query("SELECT p FROM JobCardPart p WHERE p.jobCard.jobCardId = :jobCardId AND p.status = :status")
    List<JobCardPart> findByJobCardIdAndStatus(@Param("jobCardId") Integer jobCardId, @Param("status") PartStatus status);
}
