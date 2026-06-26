package com.garage.gvsts.repository;

import com.garage.gvsts.entity.TaskChecklist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TaskChecklistRepository extends JpaRepository<TaskChecklist, Integer> {
    
    List<TaskChecklist> findByServiceJobJobId(Integer jobId);
    
    List<TaskChecklist> findByServiceJobJobIdAndIsCompletedFalse(Integer jobId);
}
