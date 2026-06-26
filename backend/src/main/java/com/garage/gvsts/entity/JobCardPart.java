package com.garage.gvsts.entity;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonBackReference;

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
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "job_card_part")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class JobCardPart {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "part_id")
    private Integer partId;
    
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "job_card_id", nullable = false)
    @JsonBackReference
    private JobCard jobCard;
    
    @Column(nullable = false)
    private String partName;
    
    @Column(columnDefinition = "TEXT")
    private String specification;
    
    @Column(nullable = false)
    private Integer quantity;
    
    private Integer inventoryItemId;
    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "inventory_item_id", insertable = false, updatable = false)
    private InventoryItem inventoryItem;
    
    @Column(columnDefinition = "BOOLEAN DEFAULT FALSE")
    private Boolean isInStock = false;
    
    @Column(columnDefinition = "DECIMAL(10,2)")
    private Double unitPrice = 0.0;
    
    @Column(columnDefinition = "DECIMAL(10,2)")
    private Double totalPrice = 0.0;
    
    @Enumerated(EnumType.STRING)
    private PartStatus status = PartStatus.REQUESTED;
    
    @Column(columnDefinition = "TEXT")
    private String inventoryMatchNotes;
    
    @Column(updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
    
    private LocalDateTime updatedAt = LocalDateTime.now();
    
    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
        // Calculate total price whenever unit price or quantity changes
        if (this.unitPrice != null && this.quantity != null) {
            this.totalPrice = this.unitPrice * this.quantity;
        }
    }
    
    public enum PartStatus {
        REQUESTED,           // Technician added to job card
        MATCHED,             // Auto-matched to inventory item
        UNMATCHED,          // Could not be matched to inventory
        APPROVED,           // Manager approved the part request
        REJECTED,           // Manager rejected the part request
        ALLOCATED,          // Inventory allocated
        COMPLETED           // Part used/consumed
    }
}
