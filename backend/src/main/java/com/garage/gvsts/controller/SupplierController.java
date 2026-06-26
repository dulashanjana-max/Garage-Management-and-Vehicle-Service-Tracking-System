package com.garage.gvsts.controller;

import com.garage.gvsts.entity.Supplier;
import com.garage.gvsts.entity.SupplierHistory;
import com.garage.gvsts.service.SupplierService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/suppliers")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001"})
public class SupplierController {

    public static class ReturnItemRequest {
        private String itemName;
        private Integer quantity;
        private String reason;

        public String getItemName() {
            return itemName;
        }

        public void setItemName(String itemName) {
            this.itemName = itemName;
        }

        public Integer getQuantity() {
            return quantity;
        }

        public void setQuantity(Integer quantity) {
            this.quantity = quantity;
        }

        public String getReason() {
            return reason;
        }

        public void setReason(String reason) {
            this.reason = reason;
        }
    }

    private static final String MANAGER_ROLE = "MANAGER";
    private static final String INVENTORY_MANAGER_ROLE = "INVENTORY_MANAGER";

    @Autowired
    private SupplierService supplierService;

    private ResponseEntity<?> validateSupplierAccess(String userRole) {
        if (MANAGER_ROLE.equals(userRole) || INVENTORY_MANAGER_ROLE.equals(userRole)) {
            return null;
        }

        return ResponseEntity.status(403)
                .body(new ErrorResponse("Access denied. Supplier access requires MANAGER or INVENTORY_MANAGER role."));
    }

    @GetMapping
    public ResponseEntity<?> getAllSuppliers(@RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateSupplierAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            List<Supplier> suppliers = supplierService.getAllSuppliers();
            return ResponseEntity.ok(suppliers);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getSupplierById(@PathVariable Integer id,
                                             @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateSupplierAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            return supplierService.getSupplierById(id)
                    .map(ResponseEntity::ok)
                    .orElseGet(() -> ResponseEntity.notFound().build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @GetMapping("/{id}/history")
    public ResponseEntity<?> getSupplierHistory(@PathVariable Integer id,
                                                @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateSupplierAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            List<SupplierHistory> history = supplierService.getSupplierHistory(id);
            return ResponseEntity.ok(history);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @GetMapping("/email/{email}")
    public ResponseEntity<?> getSupplierByEmail(@PathVariable String email,
                                                @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateSupplierAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            return supplierService.getSupplierByEmail(email)
                    .map(ResponseEntity::ok)
                    .orElseGet(() -> ResponseEntity.notFound().build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<?> getSuppliersByStatus(@PathVariable String status,
                                                  @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateSupplierAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            List<Supplier> suppliers = supplierService.getSuppliersByStatus(status);
            return ResponseEntity.ok(suppliers);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/category/{category}")
    public ResponseEntity<?> getSuppliersByCategory(@PathVariable String category,
                                                    @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateSupplierAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            List<Supplier> suppliers = supplierService.getSuppliersByCategory(category);
            return ResponseEntity.ok(suppliers);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/active")
    public ResponseEntity<?> getActiveSuppliers(@RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateSupplierAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            List<Supplier> suppliers = supplierService.getActiveSuppliers();
            return ResponseEntity.ok(suppliers);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/inactive")
    public ResponseEntity<?> getInactiveSuppliers(@RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateSupplierAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            List<Supplier> suppliers = supplierService.getInactiveSuppliers();
            return ResponseEntity.ok(suppliers);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping
    public ResponseEntity<?> createSupplier(@RequestBody Supplier supplier,
                                            @RequestHeader(value = "X-User-Role", required = false) String userRole,
                                            @RequestHeader(value = "X-User-Id", required = false) Integer userId) {
        ResponseEntity<?> accessError = validateSupplierAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            if (supplier.getName() == null || supplier.getName().isEmpty()) {
                return ResponseEntity.badRequest().body(new ErrorResponse("Supplier name is required"));
            }
            if (supplier.getEmail() == null || supplier.getEmail().isEmpty()) {
                return ResponseEntity.badRequest().body(new ErrorResponse("Email is required"));
            }
            if (supplier.getPhone() == null || supplier.getPhone().isEmpty()) {
                return ResponseEntity.badRequest().body(new ErrorResponse("Phone is required"));
            }
            
            Supplier createdSupplier = supplierService.createSupplier(supplier, userId, userRole);
            return ResponseEntity.ok(createdSupplier);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateSupplier(@PathVariable Integer id,
                                            @RequestBody Supplier supplier,
                                            @RequestHeader(value = "X-User-Role", required = false) String userRole,
                                            @RequestHeader(value = "X-User-Id", required = false) Integer userId) {
        ResponseEntity<?> accessError = validateSupplierAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            Supplier updatedSupplier = supplierService.updateSupplier(id, supplier, userId, userRole);
            if (updatedSupplier != null) {
                return ResponseEntity.ok(updatedSupplier);
            }
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @PutMapping("/{id}/rating")
    public ResponseEntity<?> updateSupplierRating(@PathVariable Integer id,
                                                  @RequestParam Double rating,
                                                  @RequestHeader(value = "X-User-Role", required = false) String userRole,
                                                  @RequestHeader(value = "X-User-Id", required = false) Integer userId) {
        ResponseEntity<?> accessError = validateSupplierAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            Supplier updatedSupplier = supplierService.updateSupplierRating(id, rating, userId, userRole);
            if (updatedSupplier != null) {
                return ResponseEntity.ok(updatedSupplier);
            }
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @PostMapping("/{id}/returns")
    public ResponseEntity<?> addReturnItem(@PathVariable Integer id,
                                           @RequestBody ReturnItemRequest request,
                                           @RequestHeader(value = "X-User-Role", required = false) String userRole,
                                           @RequestHeader(value = "X-User-Id", required = false) Integer userId) {
        ResponseEntity<?> accessError = validateSupplierAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            Supplier updatedSupplier = supplierService.addReturnItem(
                    id,
                    request.getItemName(),
                    request.getQuantity(),
                    request.getReason(),
                    userId,
                    userRole
            );
            return ResponseEntity.ok(updatedSupplier);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteSupplier(@PathVariable Integer id,
                                            @RequestHeader(value = "X-User-Role", required = false) String userRole,
                                            @RequestHeader(value = "X-User-Id", required = false) Integer userId) {
        ResponseEntity<?> accessError = validateSupplierAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            supplierService.deleteSupplier(id, userId, userRole);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }
}
