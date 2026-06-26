package com.garage.gvsts.dto;

import java.time.LocalDateTime;

public class AggregatedPartRequestDTO {
    private Long requestId;
    private String partName;
    private String specification;
    private Integer quantity;
    private String source;  // "SERVICE" or "COLLISION_REPAIR"
    private String status;  // "REQUESTED", "APPROVED", "ALLOCATED", etc.
    private Double unitPrice;
    private Double totalPrice;
    private String requesterName;
    private String requesterRole;
    private LocalDateTime createdAt;
    private String sourceReference;  // Service ID or JobCard ID
    private String vehicleInfo;  // For context
    private Boolean inStock;

    public AggregatedPartRequestDTO(Long requestId, String partName, String specification, 
                                    Integer quantity, String source, String status, 
                                    Double unitPrice, String requesterName, String requesterRole,
                                    LocalDateTime createdAt, String sourceReference, 
                                    String vehicleInfo, Boolean inStock) {
        this.requestId = requestId;
        this.partName = partName;
        this.specification = specification;
        this.quantity = quantity;
        this.source = source;
        this.status = status;
        this.unitPrice = unitPrice;
        this.totalPrice = (unitPrice != null) ? unitPrice * quantity : 0.0;
        this.requesterName = requesterName;
        this.requesterRole = requesterRole;
        this.createdAt = createdAt;
        this.sourceReference = sourceReference;
        this.vehicleInfo = vehicleInfo;
        this.inStock = inStock;
    }

    // Getters
    public Long getRequestId() { return requestId; }
    public String getPartName() { return partName; }
    public String getSpecification() { return specification; }
    public Integer getQuantity() { return quantity; }
    public String getSource() { return source; }
    public String getStatus() { return status; }
    public Double getUnitPrice() { return unitPrice; }
    public Double getTotalPrice() { return totalPrice; }
    public String getRequesterName() { return requesterName; }
    public String getRequesterRole() { return requesterRole; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public String getSourceReference() { return sourceReference; }
    public String getVehicleInfo() { return vehicleInfo; }
    public Boolean getInStock() { return inStock; }

    // Setters
    public void setRequestId(Long requestId) { this.requestId = requestId; }
    public void setPartName(String partName) { this.partName = partName; }
    public void setSpecification(String specification) { this.specification = specification; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }
    public void setSource(String source) { this.source = source; }
    public void setStatus(String status) { this.status = status; }
    public void setUnitPrice(Double unitPrice) { this.unitPrice = unitPrice; }
    public void setTotalPrice(Double totalPrice) { this.totalPrice = totalPrice; }
    public void setRequesterName(String requesterName) { this.requesterName = requesterName; }
    public void setRequesterRole(String requesterRole) { this.requesterRole = requesterRole; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public void setSourceReference(String sourceReference) { this.sourceReference = sourceReference; }
    public void setVehicleInfo(String vehicleInfo) { this.vehicleInfo = vehicleInfo; }
    public void setInStock(Boolean inStock) { this.inStock = inStock; }
}
