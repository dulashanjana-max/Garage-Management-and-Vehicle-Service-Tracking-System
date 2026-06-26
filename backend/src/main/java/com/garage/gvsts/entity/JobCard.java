package com.garage.gvsts.entity;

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
@Table(name = "job_card")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class JobCard {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "job_card_id")
    private Integer jobCardId;
    
    @Column(unique = true, nullable = false)
    private String jobCardCode;
    
    @Column(nullable = false)
    private Integer vehicleId;
    
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "vehicle_id", insertable = false, updatable = false)
    private Vehicle vehicle;
    
    @Column(nullable = false)
    private Integer customerId;
    
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "customer_id", insertable = false, updatable = false)
    private Customer customer;
    
    @Column(nullable = false)
    private Integer technicianId;
    
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "technician_id", insertable = false, updatable = false)
    private Technician technician;
    
    @Column(columnDefinition = "TEXT")
    private String issueDescription;
    
    @Column(columnDefinition = "TEXT")
    private String technicianNotes;
    
    @Enumerated(EnumType.STRING)
    private JobCardStatus status = JobCardStatus.DRAFT;
    
    @Enumerated(EnumType.STRING)
    private Priority priority = Priority.MEDIUM;
    
    private Integer approvedByManagerId;
    
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "approved_by_manager_id", insertable = false, updatable = false)
    private User approverManager;
    
    private Integer approvedByInventoryManagerId;
    
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "approved_by_inventory_manager_id", insertable = false, updatable = false)
    private User approverInventoryManager;
    
    @Column(columnDefinition = "TEXT")
    private String managerApprovalNotes;
    
    @Column(columnDefinition = "TEXT")
    private String inventoryApprovalNotes;
    
    @Column(columnDefinition = "DECIMAL(10,2)")
    private Double estimatedTotalCost = 0.0;
    
    @Column(columnDefinition = "DECIMAL(10,2)")
    private Double actualTotalCost = 0.0;
    
    private LocalDateTime startDate;
    
    private LocalDateTime completionDate;
    
    private LocalDateTime estimatedCompletionDate;
    
    private Boolean isArchived = false;
    
    private LocalDateTime archivedDate;
    
    @Column(updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
    
    private LocalDateTime updatedAt = LocalDateTime.now();
    
    @OneToMany(mappedBy = "jobCard", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    @JsonManagedReference
    private List<JobCardPart> requestedParts;
    
    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
    
    public enum JobCardStatus {
        DRAFT,
        PENDING_MANAGER_APPROVAL,
        PENDING_INVENTORY_APPROVAL,
        APPROVED,
        IN_PROGRESS,
        COMPLETED,
        ARCHIVED,
        CANCELLED
    }
}
