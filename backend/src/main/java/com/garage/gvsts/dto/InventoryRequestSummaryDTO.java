package com.garage.gvsts.dto;

public class InventoryRequestSummaryDTO {
    private Long totalRequests;
    private Long serviceRequests;
    private Long collisionRepairRequests;
    private Long inStockCount;
    private Long outOfStockCount;
    private Double totalCostEstimated;
    private Double totalCostOfInStock;
    private Double totalCostOfOutOfStock;

    public InventoryRequestSummaryDTO(Long totalRequests, Long serviceRequests, Long collisionRepairRequests,
                                      Long inStockCount, Long outOfStockCount, Double totalCostEstimated,
                                      Double totalCostOfInStock, Double totalCostOfOutOfStock) {
        this.totalRequests = totalRequests;
        this.serviceRequests = serviceRequests;
        this.collisionRepairRequests = collisionRepairRequests;
        this.inStockCount = inStockCount;
        this.outOfStockCount = outOfStockCount;
        this.totalCostEstimated = totalCostEstimated;
        this.totalCostOfInStock = totalCostOfInStock;
        this.totalCostOfOutOfStock = totalCostOfOutOfStock;
    }

    // Getters and Setters
    public Long getTotalRequests() { return totalRequests; }
    public void setTotalRequests(Long totalRequests) { this.totalRequests = totalRequests; }

    public Long getServiceRequests() { return serviceRequests; }
    public void setServiceRequests(Long serviceRequests) { this.serviceRequests = serviceRequests; }

    public Long getCollisionRepairRequests() { return collisionRepairRequests; }
    public void setCollisionRepairRequests(Long collisionRepairRequests) { this.collisionRepairRequests = collisionRepairRequests; }

    public Long getInStockCount() { return inStockCount; }
    public void setInStockCount(Long inStockCount) { this.inStockCount = inStockCount; }

    public Long getOutOfStockCount() { return outOfStockCount; }
    public void setOutOfStockCount(Long outOfStockCount) { this.outOfStockCount = outOfStockCount; }

    public Double getTotalCostEstimated() { return totalCostEstimated; }
    public void setTotalCostEstimated(Double totalCostEstimated) { this.totalCostEstimated = totalCostEstimated; }

    public Double getTotalCostOfInStock() { return totalCostOfInStock; }
    public void setTotalCostOfInStock(Double totalCostOfInStock) { this.totalCostOfInStock = totalCostOfInStock; }

    public Double getTotalCostOfOutOfStock() { return totalCostOfOutOfStock; }
    public void setTotalCostOfOutOfStock(Double totalCostOfOutOfStock) { this.totalCostOfOutOfStock = totalCostOfOutOfStock; }
}
