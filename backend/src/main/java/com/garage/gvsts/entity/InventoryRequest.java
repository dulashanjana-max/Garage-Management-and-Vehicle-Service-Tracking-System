package com.garage.gvsts.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "inventory_request")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class InventoryRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String partName;

    private String specification;

    @Column(nullable = false)
    private Integer quantity;

    private String status = "REQUESTED"; // REQUESTED, APPROVED, ALLOCATED, CANCELLED

    private Double unitPrice;

    @Column(nullable = false)
    private String requestedByUser;

    @Column(nullable = false)
    private Long serviceJobId;

    @Column(nullable = false)
    private Integer quantityInStock = 0;

    private Boolean isMatchedToInventory = false;

    private Long matchedInventoryItemId;

    @Column(columnDefinition = "TEXT")
    private String matchNotes;

    @Column(updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
