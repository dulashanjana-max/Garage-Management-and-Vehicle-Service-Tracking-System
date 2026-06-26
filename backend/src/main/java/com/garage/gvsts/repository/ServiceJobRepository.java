package com.garage.gvsts.repository;

import com.garage.gvsts.entity.ServiceJob;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ServiceJobRepository extends JpaRepository<ServiceJob, Integer> {

    Optional<ServiceJob> findByJobCode(String jobCode);

    List<ServiceJob> findByVehicleId(Integer vehicleId);

    List<ServiceJob> findByTechnicianId(Integer technicianId);

    List<ServiceJob> findByTechnicianIdIsNull();

    List<ServiceJob> findByStatus(ServiceJob.JobStatus status);

    List<ServiceJob> findByIsArchivedFalse();

    @Query("SELECT sj FROM ServiceJob sj WHERE sj.isArchived = false AND sj.status != 'COMPLETED' ORDER BY sj.priority DESC, sj.createdAt ASC")
    List<ServiceJob> findActiveJobs();
}
