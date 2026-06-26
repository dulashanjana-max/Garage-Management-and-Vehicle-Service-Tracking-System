package com.garage.gvsts.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonManagedReference;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "service_job")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ServiceJob {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer jobId;
    
    @Column(unique = true, nullable = false)
    private String jobCode;
    
    @Column(columnDefinition = "TEXT")
    private String description;
    
    @Column(nullable = false)
    private Integer vehicleId;
    
    private Integer customerId;
    
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "customer_id", insertable = false, updatable = false)
    private Customer customer;
    
    private Integer technicianId;
    
    @Enumerated(EnumType.STRING)
    private JobStatus status = JobStatus.OPEN;
    
    @Enumerated(EnumType.STRING)
    private Priority priority = Priority.MEDIUM;
    
    private LocalDateTime startDate;
    
    private LocalDateTime completionDate;
    
    private LocalDate estimatedCompletion;
    
    private BigDecimal totalHoursSpent = BigDecimal.ZERO;
    
    private BigDecimal totalCost;
    
    @Column(columnDefinition = "TEXT")
    private String replacedParts;
    
    @Column(columnDefinition = "LONGTEXT")
    private String replacePartPhotoUrl;
    
    @Column(columnDefinition = "LONGTEXT")
    private String removableSparePartsPhotoUrl;
    
    @Column(columnDefinition = "TEXT")
    private String customerNotes;
    
    @Column(columnDefinition = "TEXT")
    private String technicianNotes;

    @Column(columnDefinition = "TEXT")
    private String statusUpdateNote;

    private LocalDateTime statusUpdateTime;
    
    private Boolean isArchived = false;
    
    private LocalDateTime archivedDate;
    
    @Column(updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
    
    private LocalDateTime updatedAt = LocalDateTime.now();
    
    @OneToMany(mappedBy = "serviceJob", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    @JsonManagedReference
    private List<TaskChecklist> tasks;
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
    
    public enum JobStatus {
        OPEN, IN_PROGRESS, ON_HOLD, COMPLETED, CANCELLED
    }
    
    public enum Priority {
        LOW, MEDIUM, HIGH, URGENT
    }
}
