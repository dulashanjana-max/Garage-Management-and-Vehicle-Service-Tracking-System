package com.garage.gvsts.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.garage.gvsts.entity.JobCard;
import com.garage.gvsts.entity.JobCard.JobCardStatus;
import com.garage.gvsts.entity.JobCardPart;
import com.garage.gvsts.entity.JobCardPart.PartStatus;
import com.garage.gvsts.entity.Priority;
import com.garage.gvsts.service.JobCardService;
import com.garage.gvsts.service.JobCardService.JobCardCostSummary;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/job-cards")
@CrossOrigin(origins = "*", maxAge = 3600)
public class JobCardController {
    
    @Autowired
    private JobCardService jobCardService;
    
    // ==================== Job Card Endpoints ====================
    
    /**
     * GET /api/job-cards - Get all active job cards
     */
    @GetMapping
    public ResponseEntity<List<JobCard>> getAllJobCards() {
        try {
            List<JobCard> jobCards = jobCardService.getAllActiveJobCards();
            return ResponseEntity.ok(jobCards);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    /**
     * GET /api/job-cards/{id} - Get job card by ID with all details
     */
    @GetMapping("/{jobCardId}")
    public ResponseEntity<?> getJobCardById(@PathVariable Integer jobCardId) {
        try {
            JobCard jobCard = jobCardService.getJobCardById(jobCardId);
            return ResponseEntity.ok(jobCard);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", e.getMessage()));
        }
    }
    
    /**
     * POST /api/job-cards - Create a new job card (Technician)
     */
    @PostMapping
    public ResponseEntity<?> createJobCard(@RequestBody Map<String, Object> requestBody) {
        try {
            Integer vehicleId = ((Number) requestBody.get("vehicleId")).intValue();
            Integer customerId = ((Number) requestBody.get("customerId")).intValue();
            Integer technicianId = ((Number) requestBody.get("technicianId")).intValue();
            String issueDescription = (String) requestBody.get("issueDescription");
            String priorityStr = (String) requestBody.getOrDefault("priority", "MEDIUM");
            
            Priority priority = Priority.valueOf(priorityStr);
            
            JobCard jobCard = jobCardService.createJobCard(vehicleId, customerId, technicianId,
                                                          issueDescription, priority);
            return ResponseEntity.status(HttpStatus.CREATED).body(jobCard);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", e.getMessage()));
        }
    }
    
    /**
     * GET /api/job-cards/technician/{technicianId} - Get job cards for a technician
     */
    @GetMapping("/technician/{technicianId}")
    public ResponseEntity<List<JobCard>> getJobCardsByTechnician(@PathVariable Integer technicianId) {
        try {
            List<JobCard> jobCards = jobCardService.getJobCardsByTechnician(technicianId);
            return ResponseEntity.ok(jobCards);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    /**
     * GET /api/job-cards/status/{status} - Get job cards by status
     */
    @GetMapping("/status/{status}")
    public ResponseEntity<List<JobCard>> getJobCardsByStatus(@PathVariable String status) {
        try {
            JobCardStatus jobStatus = JobCardStatus.valueOf(status.toUpperCase());
            List<JobCard> jobCards = jobCardService.getJobCardsByStatus(jobStatus);
            return ResponseEntity.ok(jobCards);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(List.of());
        }
    }
    
    // ==================== Job Card Parts Endpoints ====================
    
    /**
     * GET /api/job-cards/{jobCardId}/parts - Get all parts for a job card
     */
    @GetMapping("/{jobCardId}/parts")
    public ResponseEntity<?> getJobCardParts(@PathVariable Integer jobCardId) {
        try {
            List<JobCardPart> parts = jobCardService.getJobCardParts(jobCardId);
            return ResponseEntity.ok(parts);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", e.getMessage()));
        }
    }
    
    /**
     * POST /api/job-cards/{jobCardId}/parts - Technician adds a part to job card
     * This triggers auto-matching to inventory
     */
    @PostMapping("/{jobCardId}/parts")
    public ResponseEntity<?> addPartToJobCard(@PathVariable Integer jobCardId,
                                             @RequestBody Map<String, Object> requestBody) {
        try {
            String partName = (String) requestBody.get("partName");
            String specification = (String) requestBody.get("specification");
            Integer quantity = ((Number) requestBody.get("quantity")).intValue();
            
            if (partName == null || partName.isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Part name is required"));
            }
            
            if (quantity == null || quantity <= 0) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Quantity must be greater than 0"));
            }
            
            JobCardPart part = jobCardService.addPartToJobCard(jobCardId, partName, specification, quantity);
            return ResponseEntity.status(HttpStatus.CREATED).body(part);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", e.getMessage()));
        }
    }
    
    /**
     * PUT /api/job-cards/{jobCardId}/parts/{partId}/status - Update part status
     * Manager/Inventory Manager uses this to approve/reject parts
     */
    @PutMapping("/{jobCardId}/parts/{partId}/status")
    public ResponseEntity<?> updatePartStatus(@PathVariable Integer jobCardId,
                                             @PathVariable Integer partId,
                                             @RequestBody Map<String, Object> requestBody) {
        try {
            String statusStr = (String) requestBody.get("status");
            String notes = (String) requestBody.getOrDefault("notes", "");
            
            if (statusStr == null || statusStr.isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Status is required"));
            }
            
            PartStatus status = PartStatus.valueOf(statusStr.toUpperCase());
            JobCardPart part = jobCardService.updatePartStatus(partId, status, notes);
            return ResponseEntity.ok(part);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", "Invalid status: " + e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", e.getMessage()));
        }
    }
    
    /**
     * GET /api/job-cards/{jobCardId}/cost-summary - Get detailed cost breakdown
     * Shows in-stock vs out-of-stock costs, part counts, and totals
     */
    @GetMapping("/{jobCardId}/cost-summary")
    public ResponseEntity<?> getCostSummary(@PathVariable Integer jobCardId) {
        try {
            JobCardCostSummary summary = jobCardService.getCostSummary(jobCardId);
            return ResponseEntity.ok(summary);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", e.getMessage()));
        }
    }
    
    // ==================== Job Card Workflow Endpoints ====================
    
    /**
     * POST /api/job-cards/{jobCardId}/submit-manager-approval - Technician submits job card
     */
    @PostMapping("/{jobCardId}/submit-manager-approval")
    public ResponseEntity<?> submitForManagerApproval(@PathVariable Integer jobCardId,
                                                     @RequestBody(required = false) Map<String, String> requestBody) {
        try {
            String notes = requestBody != null ? requestBody.get("notes") : "";
            JobCard jobCard = jobCardService.submitForManagerApproval(jobCardId, notes);
            return ResponseEntity.ok(jobCard);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", e.getMessage()));
        }
    }
    
    /**
     * POST /api/job-cards/{jobCardId}/manager-approve - Manager approves job card
     */
    @PostMapping("/{jobCardId}/manager-approve")
    public ResponseEntity<?> approveByManager(@PathVariable Integer jobCardId,
                                             @RequestBody Map<String, Object> requestBody) {
        try {
            Integer managerId = ((Number) requestBody.get("managerId")).intValue();
            String approvalNotes = (String) requestBody.getOrDefault("approvalNotes", "");
            
            JobCard jobCard = jobCardService.approveByManager(jobCardId, managerId, approvalNotes);
            return ResponseEntity.ok(jobCard);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", e.getMessage()));
        }
    }
    
    /**
     * POST /api/job-cards/{jobCardId}/manager-reject - Manager rejects job card
     */
    @PostMapping("/{jobCardId}/manager-reject")
    public ResponseEntity<?> rejectByManager(@PathVariable Integer jobCardId,
                                            @RequestBody Map<String, Object> requestBody) {
        try {
            Integer managerId = ((Number) requestBody.get("managerId")).intValue();
            String rejectReason = (String) requestBody.getOrDefault("rejectReason", "");
            
            JobCard jobCard = jobCardService.rejectByManager(jobCardId, managerId, rejectReason);
            return ResponseEntity.ok(jobCard);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", e.getMessage()));
        }
    }
    
    /**
     * POST /api/job-cards/{jobCardId}/inventory-approve - Inventory manager approves job card
     * Also allocates inventory items for approved parts
     */
    @PostMapping("/{jobCardId}/inventory-approve")
    public ResponseEntity<?> approveByInventoryManager(@PathVariable Integer jobCardId,
                                                      @RequestBody Map<String, Object> requestBody) {
        try {
            Integer inventoryManagerId = ((Number) requestBody.get("inventoryManagerId")).intValue();
            String approvalNotes = (String) requestBody.getOrDefault("approvalNotes", "");
            
            JobCard jobCard = jobCardService.approveByInventoryManager(jobCardId, inventoryManagerId, approvalNotes);
            return ResponseEntity.ok(jobCard);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", e.getMessage()));
        }
    }
    
    /**
     * POST /api/job-cards/{jobCardId}/complete - Mark job card as completed
     */
    @PostMapping("/{jobCardId}/complete")
    public ResponseEntity<?> completeJobCard(@PathVariable Integer jobCardId,
                                            @RequestBody(required = false) Map<String, String> requestBody) {
        try {
            String completionNotes = requestBody != null ? requestBody.get("completionNotes") : "";
            JobCard jobCard = jobCardService.completeJobCard(jobCardId, completionNotes);
            return ResponseEntity.ok(jobCard);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", e.getMessage()));
        }
    }
    
    /**
     * POST /api/job-cards/{jobCardId}/archive - Archive job card
     */
    @PostMapping("/{jobCardId}/archive")
    public ResponseEntity<?> archiveJobCard(@PathVariable Integer jobCardId) {
        try {
            JobCard jobCard = jobCardService.archiveJobCard(jobCardId);
            return ResponseEntity.ok(jobCard);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("error", e.getMessage()));
        }
    }
}
