package com.garage.gvsts.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.garage.gvsts.entity.Customer;
import com.garage.gvsts.entity.InventoryItem;
import com.garage.gvsts.entity.JobCard;
import com.garage.gvsts.entity.JobCard.JobCardStatus;
import com.garage.gvsts.entity.JobCardPart;
import com.garage.gvsts.entity.JobCardPart.PartStatus;
import com.garage.gvsts.entity.Priority;
import com.garage.gvsts.entity.Technician;
import com.garage.gvsts.entity.Vehicle;
import com.garage.gvsts.repository.CustomerRepository;
import com.garage.gvsts.repository.InventoryItemRepository;
import com.garage.gvsts.repository.JobCardPartRepository;
import com.garage.gvsts.repository.JobCardRepository;
import com.garage.gvsts.repository.TechnicianRepository;
import com.garage.gvsts.repository.VehicleRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class JobCardService {
    
    @Autowired
    private JobCardRepository jobCardRepository;
    
    @Autowired
    private JobCardPartRepository jobCardPartRepository;
    
    @Autowired
    private InventoryItemRepository inventoryRepository;
    
    @Autowired
    private VehicleRepository vehicleRepository;
    
    @Autowired
    private CustomerRepository customerRepository;
    
    @Autowired
    private TechnicianRepository technicianRepository;
    
    // ==================== Job Card CRUD Operations ====================
    
    /**
     * Create a new job card for collision repair
     */
    public JobCard createJobCard(Integer vehicleId, Integer customerId, Integer technicianId,
                                 String issueDescription, Priority priority) {
        Vehicle vehicle = vehicleRepository.findById(vehicleId)
            .orElseThrow(() -> new IllegalArgumentException("Vehicle not found"));
        
        Customer customer = customerRepository.findById(customerId)
            .orElseThrow(() -> new IllegalArgumentException("Customer not found"));
        
        Technician technician = technicianRepository.findById(technicianId)
            .orElseThrow(() -> new IllegalArgumentException("Technician not found"));
        
        JobCard jobCard = new JobCard();
        jobCard.setJobCardCode(generateJobCardCode());
        jobCard.setVehicleId(vehicleId);
        jobCard.setCustomerId(customerId);
        jobCard.setTechnicianId(technicianId);
        jobCard.setIssueDescription(issueDescription);
        jobCard.setPriority(priority != null ? priority : Priority.MEDIUM);
        jobCard.setStatus(JobCardStatus.DRAFT);
        jobCard.setCreatedAt(LocalDateTime.now());
        jobCard.setUpdatedAt(LocalDateTime.now());
        
        return jobCardRepository.save(jobCard);
    }
    
    /**
     * Get job card by ID
     */
    public JobCard getJobCardById(Integer jobCardId) {
        return jobCardRepository.findById(jobCardId)
            .orElseThrow(() -> new IllegalArgumentException("Job Card not found"));
    }
    
    /**
     * Get all active job cards
     */
    public List<JobCard> getAllActiveJobCards() {
        return jobCardRepository.findByIsArchivedFalseOrderByCreatedAtDesc();
    }
    
    /**
     * Get job cards by technician ID
     */
    public List<JobCard> getJobCardsByTechnician(Integer technicianId) {
        return jobCardRepository.findByTechnicianId(technicianId);
    }
    
    /**
     * Get job cards by status
     */
    public List<JobCard> getJobCardsByStatus(JobCardStatus status) {
        return jobCardRepository.findByStatusAndIsArchivedFalse(status);
    }
    
    // ==================== Job Card Part Management ====================
    
    /**
     * Add a part request to a job card (Technician adds what parts are needed)
     * This is the key entry point where technician requests parts
     * Auto-matching to inventory happens here
     */
    public JobCardPart addPartToJobCard(Integer jobCardId, String partName, 
                                       String specification, Integer quantity) {
        if (quantity == null || quantity <= 0) {
            throw new IllegalArgumentException("Quantity must be greater than 0");
        }
        
        JobCard jobCard = getJobCardById(jobCardId);
        
        // Create the part request
        JobCardPart part = new JobCardPart();
        part.setJobCard(jobCard);
        part.setPartName(partName);
        part.setSpecification(specification);
        part.setQuantity(quantity);
        part.setStatus(PartStatus.REQUESTED);
        part.setCreatedAt(LocalDateTime.now());
        part.setUpdatedAt(LocalDateTime.now());
        
        // Auto-match the part to inventory
        autoMatchPartToInventory(part);
        
        return jobCardPartRepository.save(part);
    }
    
    /**
     * Core auto-matching logic: Match requested part to inventory items
     * Senior developer approach: Case-insensitive fuzzy matching, exact match preferred
     */
    private void autoMatchPartToInventory(JobCardPart jobCardPart) {
        String partName = jobCardPart.getPartName().toLowerCase().trim();
        
        // First: Try exact name match (case-insensitive)
        Optional<InventoryItem> exactMatch = inventoryRepository.findAll().stream()
            .filter(item -> item.getName().toLowerCase().equals(partName))
            .filter(item -> "Active".equals(item.getStatus()))
            .findFirst();
        
        if (exactMatch.isPresent()) {
            InventoryItem inventory = exactMatch.get();
            linkPartToInventory(jobCardPart, inventory);
            return;
        }
        
        // Second: Try category + partial name match
        Optional<InventoryItem> categoryMatch = inventoryRepository.findAll().stream()
            .filter(item -> item.getName().toLowerCase().contains(partName) ||
                           partName.contains(item.getName().toLowerCase()))
            .filter(item -> "Active".equals(item.getStatus()))
            .findFirst();
        
        if (categoryMatch.isPresent()) {
            InventoryItem inventory = categoryMatch.get();
            linkPartToInventory(jobCardPart, inventory);
            return;
        }
        
        // No match found
        jobCardPart.setStatus(PartStatus.UNMATCHED);
        jobCardPart.setIsInStock(false);
        jobCardPart.setInventoryMatchNotes("No matching inventory item found. Part will need to be ordered.");
    }
    
    /**
     * Link a job card part to an inventory item and set pricing
     */
    private void linkPartToInventory(JobCardPart jobCardPart, InventoryItem inventoryItem) {
        jobCardPart.setInventoryItemId(inventoryItem.getItemId());
        jobCardPart.setUnitPrice(inventoryItem.getUnitPrice());
        jobCardPart.setTotalPrice(inventoryItem.getUnitPrice() * jobCardPart.getQuantity());
        
        // Check if in stock
        boolean inStock = inventoryItem.getQuantity() != null && inventoryItem.getQuantity() > 0;
        jobCardPart.setIsInStock(inStock);
        
        if (inStock) {
            jobCardPart.setStatus(PartStatus.MATCHED);
            jobCardPart.setInventoryMatchNotes("Found in inventory: " + inventoryItem.getQuantity() + 
                                              " units available at $" + String.format("%.2f", inventoryItem.getUnitPrice()));
        } else {
            jobCardPart.setStatus(PartStatus.MATCHED);
            jobCardPart.setInventoryMatchNotes("Item exists in inventory but out of stock. " +
                                              "Last restocked: " + (inventoryItem.getLastRestocked() != null ? 
                                              inventoryItem.getLastRestocked().toString() : "N/A"));
        }
    }
    
    /**
     * Update a part's status (used by manager during approval)
     */
    public JobCardPart updatePartStatus(Integer partId, PartStatus newStatus, String notes) {
        JobCardPart part = jobCardPartRepository.findById(partId)
            .orElseThrow(() -> new IllegalArgumentException("Part not found"));
        
        part.setStatus(newStatus);
        if (notes != null && !notes.isEmpty()) {
            part.setInventoryMatchNotes(notes);
        }
        part.setUpdatedAt(LocalDateTime.now());
        
        // Recalculate job card total costs
        recalculateJobCardCosts(part.getJobCard().getJobCardId());
        
        return jobCardPartRepository.save(part);
    }
    
    /**
     * Get all parts for a job card
     */
    public List<JobCardPart> getJobCardParts(Integer jobCardId) {
        return jobCardPartRepository.findByJobCardId(jobCardId);
    }
    
    // ==================== Job Card Workflow/Approval ====================
    
    /**
     * Technician submits job card for manager approval
     */
    public JobCard submitForManagerApproval(Integer jobCardId, String notes) {
        JobCard jobCard = getJobCardById(jobCardId);
        
        if (!JobCardStatus.DRAFT.equals(jobCard.getStatus())) {
            throw new IllegalStateException("Only DRAFT job cards can be submitted");
        }
        
        jobCard.setStatus(JobCardStatus.PENDING_MANAGER_APPROVAL);
        jobCard.setTechnicianNotes(notes);
        jobCard.setUpdatedAt(LocalDateTime.now());
        
        return jobCardRepository.save(jobCard);
    }
    
    /**
     * Manager approves job card and forwards to inventory manager
     */
    public JobCard approveByManager(Integer jobCardId, Integer managerId, String approvalNotes) {
        JobCard jobCard = getJobCardById(jobCardId);
        
        if (!JobCardStatus.PENDING_MANAGER_APPROVAL.equals(jobCard.getStatus())) {
            throw new IllegalStateException("Job card is not pending manager approval");
        }
        
        jobCard.setStatus(JobCardStatus.PENDING_INVENTORY_APPROVAL);
        jobCard.setApprovedByManagerId(managerId);
        jobCard.setManagerApprovalNotes(approvalNotes);
        jobCard.setUpdatedAt(LocalDateTime.now());
        
        return jobCardRepository.save(jobCard);
    }
    
    /**
     * Manager rejects job card
     */
    public JobCard rejectByManager(Integer jobCardId, Integer managerId, String rejectReason) {
        JobCard jobCard = getJobCardById(jobCardId);
        jobCard.setStatus(JobCardStatus.DRAFT);
        jobCard.setManagerApprovalNotes("REJECTED: " + rejectReason);
        jobCard.setUpdatedAt(LocalDateTime.now());
        
        return jobCardRepository.save(jobCard);
    }
    
    /**
     * Inventory manager approves parts and moves job card to IN_PROGRESS
     */
    public JobCard approveByInventoryManager(Integer jobCardId, Integer inventoryManagerId, String approvalNotes) {
        JobCard jobCard = getJobCardById(jobCardId);
        
        if (!JobCardStatus.PENDING_INVENTORY_APPROVAL.equals(jobCard.getStatus())) {
            throw new IllegalStateException("Job card is not pending inventory manager approval");
        }
        
        // Validate all parts are either approved or rejected
        List<JobCardPart> pendingParts = jobCardPartRepository.findByJobCardIdAndStatus(
            jobCardId, PartStatus.REQUESTED);
        
        if (!pendingParts.isEmpty()) {
            throw new IllegalStateException("All parts must be approved or rejected before inventory approval");
        }
        
        jobCard.setStatus(JobCardStatus.APPROVED);
        jobCard.setApprovedByInventoryManagerId(inventoryManagerId);
        jobCard.setInventoryApprovalNotes(approvalNotes);
        jobCard.setStartDate(LocalDateTime.now());
        jobCard.setUpdatedAt(LocalDateTime.now());
        
        // Allocate inventory items
        allocateInventoryForJobCard(jobCardId);
        
        jobCard.setStatus(JobCardStatus.IN_PROGRESS);
        
        return jobCardRepository.save(jobCard);
    }
    
    /**
     * Allocate inventory items for approved parts
     */
    private void allocateInventoryForJobCard(Integer jobCardId) {
        List<JobCardPart> approvedParts = jobCardPartRepository.findByJobCardIdAndStatus(
            jobCardId, PartStatus.APPROVED);
        
        for (JobCardPart part : approvedParts) {
            if (part.getInventoryItemId() != null) {
                InventoryItem item = inventoryRepository.findById(part.getInventoryItemId())
                    .orElse(null);
                
                if (item != null && part.getQuantity() <= item.getQuantity()) {
                    // Deduct from inventory
                    item.setQuantity(item.getQuantity() - part.getQuantity());
                    item.setUpdatedAt(LocalDateTime.now());
                    inventoryRepository.save(item);
                    
                    part.setStatus(PartStatus.ALLOCATED);
                } else {
                    part.setStatus(PartStatus.UNMATCHED);
                    part.setInventoryMatchNotes("Insufficient quantity in inventory for allocation");
                }
            }
            jobCardPartRepository.save(part);
        }
    }
    
    /**
     * Complete the job card
     */
    public JobCard completeJobCard(Integer jobCardId, String completionNotes) {
        JobCard jobCard = getJobCardById(jobCardId);
        jobCard.setStatus(JobCardStatus.COMPLETED);
        jobCard.setCompletionDate(LocalDateTime.now());
        jobCard.setTechnicianNotes(completionNotes);
        jobCard.setUpdatedAt(LocalDateTime.now());
        
        return jobCardRepository.save(jobCard);
    }
    
    /**
     * Archive job card
     */
    public JobCard archiveJobCard(Integer jobCardId) {
        JobCard jobCard = getJobCardById(jobCardId);
        if (JobCardStatus.COMPLETED.equals(jobCard.getStatus()) || 
            JobCardStatus.CANCELLED.equals(jobCard.getStatus())) {
            jobCard.setIsArchived(true);
            jobCard.setArchivedDate(LocalDateTime.now());
            jobCard.setUpdatedAt(LocalDateTime.now());
            return jobCardRepository.save(jobCard);
        }
        throw new IllegalStateException("Only completed or cancelled job cards can be archived");
    }
    
    // ==================== Cost Calculations ====================
    
    /**
     * Recalculate estimated and actual costs for a job card
     */
    public void recalculateJobCardCosts(Integer jobCardId) {
        JobCard jobCard = getJobCardById(jobCardId);
        List<JobCardPart> parts = getJobCardParts(jobCardId);
        
        double estimatedCost = 0.0;
        double actualCost = 0.0;
        
        for (JobCardPart part : parts) {
            if (part.getTotalPrice() != null) {
                if (PartStatus.APPROVED.equals(part.getStatus()) || 
                    PartStatus.ALLOCATED.equals(part.getStatus())) {
                    estimatedCost += part.getTotalPrice();
                    actualCost += part.getTotalPrice();
                } else if (PartStatus.MATCHED.equals(part.getStatus()) && part.getIsInStock()) {
                    // Estimate includes in-stock matched parts
                    estimatedCost += part.getTotalPrice();
                }
            }
        }
        
        jobCard.setEstimatedTotalCost(estimatedCost);
        jobCard.setActualTotalCost(actualCost);
        jobCard.setUpdatedAt(LocalDateTime.now());
        jobCardRepository.save(jobCard);
    }
    
    /**
     * Get cost breakdown for a job card
     */
    public JobCardCostSummary getCostSummary(Integer jobCardId) {
        JobCard jobCard = getJobCardById(jobCardId);
        List<JobCardPart> parts = getJobCardParts(jobCardId);
        
        double inStockCost = parts.stream()
            .filter(p -> p.getIsInStock() && p.getTotalPrice() != null)
            .mapToDouble(JobCardPart::getTotalPrice)
            .sum();
        
        double outOfStockCost = parts.stream()
            .filter(p -> !p.getIsInStock() && p.getTotalPrice() != null)
            .mapToDouble(JobCardPart::getTotalPrice)
            .sum();
        
        long inStockCount = parts.stream()
            .filter(p -> p.getIsInStock())
            .count();
        
        long outOfStockCount = parts.stream()
            .filter(p -> !p.getIsInStock())
            .count();
        
        return new JobCardCostSummary(
            jobCard.getEstimatedTotalCost(),
            jobCard.getActualTotalCost(),
            inStockCost,
            outOfStockCost,
            inStockCount,
            outOfStockCount,
            parts.size()
        );
    }
    
    // ==================== Utility Methods ====================
    
    /**
     * Generate unique job card code
     */
    private String generateJobCardCode() {
        String prefix = "JC-";
        long count = jobCardRepository.count() + 1;
        return prefix + String.format("%06d", count);
    }
    
    /**
     * Search job cards by multiple criteria
     */
    public List<JobCard> searchJobCards(Integer vehicleId, Integer customerId, JobCardStatus status) {
        if (vehicleId != null) {
            return jobCardRepository.findByVehicleId(vehicleId);
        } else if (customerId != null) {
            return jobCardRepository.findByCustomerId(customerId);
        } else if (status != null) {
            return jobCardRepository.findByStatus(status);
        }
        return jobCardRepository.findAllByOrderByCreatedAtDesc();
    }
    
    // ==================== Cost Summary DTO ====================
    
    public static class JobCardCostSummary {
        public Double estimatedTotal;
        public Double actualTotal;
        public Double inStockCost;
        public Double outOfStockCost;
        public Long inStockPartsCount;
        public Long outOfStockPartsCount;
        public Integer totalPartsCount;
        
        public JobCardCostSummary(Double estimatedTotal, Double actualTotal, 
                                 Double inStockCost, Double outOfStockCost,
                                 Long inStockCount, Long outOfStockCount, Integer totalCount) {
            this.estimatedTotal = estimatedTotal;
            this.actualTotal = actualTotal;
            this.inStockCost = inStockCost;
            this.outOfStockCost = outOfStockCost;
            this.inStockPartsCount = inStockCount;
            this.outOfStockPartsCount = outOfStockCount;
            this.totalPartsCount = totalCount;
        }
    }
}
