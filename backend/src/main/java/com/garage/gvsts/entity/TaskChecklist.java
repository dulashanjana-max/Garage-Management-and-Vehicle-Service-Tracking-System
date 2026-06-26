package com.garage.gvsts.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonBackReference;
import java.time.LocalDateTime;

@Entity
@Table(name = "task_checklist")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TaskChecklist {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer taskId;
    
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "jobId", nullable = false)
    @JsonBackReference
    private ServiceJob serviceJob;
    
    @Transient
    public Integer getJobId() {
        return serviceJob != null ? serviceJob.getJobId() : null;
    }
    
    @Column(nullable = false)
    private String taskDescription;
    
    private Integer taskOrder;
    
    private Boolean isCompleted = false;
    
    private Integer completedBy;
    
    private LocalDateTime completedDate;
    
    private Integer estimatedDuration; // in minutes
    
    private Integer timeSpent; // in minutes
    
    @Column(columnDefinition = "TEXT")
    private String notes;
    
    @Column(updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
    
    private LocalDateTime updatedAt = LocalDateTime.now();
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
