package com.garage.gvsts.controller;

import com.garage.gvsts.dto.AggregatedPartRequestDTO;
import com.garage.gvsts.dto.InventoryRequestSummaryDTO;
import com.garage.gvsts.service.InventoryRequestAggregatorService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/inventory-manager")
public class InventoryManagerController {

    @Autowired
    private InventoryRequestAggregatorService aggregatorService;

    /**
     * Get all part requests from both inventory service and collision repair
     */
    @GetMapping("/part-requests")
    public ResponseEntity<?> getAllPartRequests(
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        try {
            // Verify user is INVENTORY_MANAGER
            if (userRole == null || (!userRole.equals("INVENTORY_MANAGER") && !userRole.equals("MANAGER"))) {
                return ResponseEntity.status(403).body(
                    new ErrorResponse("Forbidden", "Only Inventory Managers and Managers can access this")
                );
            }

            List<AggregatedPartRequestDTO> requests = aggregatorService.getAllPartRequests();
            return ResponseEntity.ok(requests);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                new ErrorResponse("Error", "Failed to fetch part requests: " + e.getMessage())
            );
        }
    }

    /**
     * Get summary statistics of all part requests
     */
    @GetMapping("/part-requests/summary")
    public ResponseEntity<?> getRequestsSummary(
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        try {
            if (userRole == null || (!userRole.equals("INVENTORY_MANAGER") && !userRole.equals("MANAGER"))) {
                return ResponseEntity.status(403).body(
                    new ErrorResponse("Forbidden", "Only Inventory Managers and Managers can access this")
                );
            }

            InventoryRequestSummaryDTO summary = aggregatorService.getRequestsSummary();
            return ResponseEntity.ok(summary);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                new ErrorResponse("Error", "Failed to fetch summary: " + e.getMessage())
            );
        }
    }

    /**
     * Get pending part requests (needing action)
     */
    @GetMapping("/part-requests/pending")
    public ResponseEntity<?> getPendingPartRequests(
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        try {
            if (userRole == null || (!userRole.equals("INVENTORY_MANAGER") && !userRole.equals("MANAGER"))) {
                return ResponseEntity.status(403).body(
                    new ErrorResponse("Forbidden", "Only Inventory Managers and Managers can access this")
                );
            }

            List<AggregatedPartRequestDTO> requests = aggregatorService.getPendingPartRequests();
            return ResponseEntity.ok(requests);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                new ErrorResponse("Error", "Failed to fetch pending requests: " + e.getMessage())
            );
        }
    }

    /**
     * Get out-of-stock part requests
     */
    @GetMapping("/part-requests/out-of-stock")
    public ResponseEntity<?> getOutOfStockRequests(
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        try {
            if (userRole == null || (!userRole.equals("INVENTORY_MANAGER") && !userRole.equals("MANAGER"))) {
                return ResponseEntity.status(403).body(
                    new ErrorResponse("Forbidden", "Only Inventory Managers and Managers can access this")
                );
            }

            List<AggregatedPartRequestDTO> requests = aggregatorService.getOutOfStockRequests();
            return ResponseEntity.ok(requests);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                new ErrorResponse("Error", "Failed to fetch out-of-stock requests: " + e.getMessage())
            );
        }
    }

    /**
     * Get part requests by source (SERVICE or COLLISION_REPAIR)
     */
    @GetMapping("/part-requests/by-source/{source}")
    public ResponseEntity<?> getPartRequestsBySource(
            @PathVariable String source,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        try {
            if (userRole == null || (!userRole.equals("INVENTORY_MANAGER") && !userRole.equals("MANAGER"))) {
                return ResponseEntity.status(403).body(
                    new ErrorResponse("Forbidden", "Only Inventory Managers and Managers can access this")
                );
            }

            List<AggregatedPartRequestDTO> requests = aggregatorService.getPartRequestsBySource(source);
            return ResponseEntity.ok(requests);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                new ErrorResponse("Error", "Failed to fetch requests by source: " + e.getMessage())
            );
        }
    }

    /**
     * Get part requests by status
     */
    @GetMapping("/part-requests/by-status/{status}")
    public ResponseEntity<?> getPartRequestsByStatus(
            @PathVariable String status,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        try {
            if (userRole == null || (!userRole.equals("INVENTORY_MANAGER") && !userRole.equals("MANAGER"))) {
                return ResponseEntity.status(403).body(
                    new ErrorResponse("Forbidden", "Only Inventory Managers and Managers can access this")
                );
            }

            List<AggregatedPartRequestDTO> requests = aggregatorService.getPartRequestsByStatus(status);
            return ResponseEntity.ok(requests);
        } catch (Exception e) {
            return ResponseEntity.status(500).body(
                new ErrorResponse("Error", "Failed to fetch requests by status: " + e.getMessage())
            );
        }
    }
}
