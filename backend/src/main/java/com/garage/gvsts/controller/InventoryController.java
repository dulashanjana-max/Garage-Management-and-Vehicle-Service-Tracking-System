package com.garage.gvsts.controller;

import com.garage.gvsts.dto.VehiclePartCatalogItemDTO;
import com.garage.gvsts.entity.InventoryItem;
import com.garage.gvsts.service.InventoryItemService;
import com.garage.gvsts.service.VehiclePartCatalogService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/inventory")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001"})
public class InventoryController {

    private static final String MANAGER_ROLE = "MANAGER";
    private static final String INVENTORY_MANAGER_ROLE = "INVENTORY_MANAGER";

    @Autowired
    private InventoryItemService inventoryItemService;

    @Autowired
    private VehiclePartCatalogService vehiclePartCatalogService;

    private ResponseEntity<?> validateInventoryAccess(String userRole) {
        if (MANAGER_ROLE.equals(userRole) || INVENTORY_MANAGER_ROLE.equals(userRole)) {
            return null;
        }

        return ResponseEntity.status(403)
                .body(new ErrorResponse("Access denied. Inventory access requires MANAGER or INVENTORY_MANAGER role."));
    }

    private ResponseEntity<?> validatePartCatalogAccess(String userRole) {
        if (MANAGER_ROLE.equals(userRole) || INVENTORY_MANAGER_ROLE.equals(userRole) || "MECHANIC".equals(userRole) || "RECEPTIONIST".equals(userRole)) {
            return null;
        }

        return ResponseEntity.status(403)
                .body(new ErrorResponse("Access denied. Parts catalog access requires a staff role."));
    }

    private ResponseEntity<?> validatePartCatalogManageAccess(String userRole) {
        if (MANAGER_ROLE.equals(userRole) || INVENTORY_MANAGER_ROLE.equals(userRole)) {
            return null;
        }

        return ResponseEntity.status(403)
                .body(new ErrorResponse("Access denied. Managing parts catalog requires MANAGER or INVENTORY_MANAGER role."));
    }

    @GetMapping("/parts-catalog")
    public ResponseEntity<?> getVehiclePartsCatalog(@RequestParam(required = false) String query,
                                                    @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validatePartCatalogAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            List<VehiclePartCatalogItemDTO> parts = vehiclePartCatalogService.getParts(query);
            return ResponseEntity.ok(parts);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @PostMapping("/parts-catalog")
    public ResponseEntity<?> createVehiclePartCatalogItem(@RequestBody VehiclePartCatalogItemDTO request,
                                                          @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validatePartCatalogManageAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            VehiclePartCatalogItemDTO created = vehiclePartCatalogService.createPart(request);
            return ResponseEntity.ok(created);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @PutMapping("/parts-catalog/{id}")
    public ResponseEntity<?> updateVehiclePartCatalogItem(@PathVariable Integer id,
                                                          @RequestBody VehiclePartCatalogItemDTO request,
                                                          @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validatePartCatalogManageAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            VehiclePartCatalogItemDTO updated = vehiclePartCatalogService.updatePart(id, request);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @DeleteMapping("/parts-catalog/{id}")
    public ResponseEntity<?> deleteVehiclePartCatalogItem(@PathVariable Integer id,
                                                          @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validatePartCatalogManageAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            vehiclePartCatalogService.deletePart(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<?> getAllItems(@RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateInventoryAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            List<InventoryItem> items = inventoryItemService.getAllItems();
            return ResponseEntity.ok(items);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getItemById(@PathVariable Integer id,
                                         @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateInventoryAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            return inventoryItemService.getItemById(id)
                    .map(ResponseEntity::ok)
                    .orElseGet(() -> ResponseEntity.notFound().build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @GetMapping("/sku/{sku}")
    public ResponseEntity<?> getItemBySku(@PathVariable String sku,
                                          @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateInventoryAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            return inventoryItemService.getItemBySku(sku)
                    .map(ResponseEntity::ok)
                    .orElseGet(() -> ResponseEntity.notFound().build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @GetMapping("/category/{category}")
    public ResponseEntity<?> getItemsByCategory(@PathVariable String category,
                                                @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateInventoryAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            List<InventoryItem> items = inventoryItemService.getItemsByCategory(category);
            return ResponseEntity.ok(items);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<?> getItemsByStatus(@PathVariable String status,
                                              @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateInventoryAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            List<InventoryItem> items = inventoryItemService.getItemsByStatus(status);
            return ResponseEntity.ok(items);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/low-stock")
    public ResponseEntity<?> getLowStockItems(@RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateInventoryAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            List<InventoryItem> items = inventoryItemService.getLowStockItems();
            return ResponseEntity.ok(items);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/out-of-stock")
    public ResponseEntity<?> getOutOfStockItems(@RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateInventoryAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            List<InventoryItem> items = inventoryItemService.getOutOfStockItems();
            return ResponseEntity.ok(items);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping
    public ResponseEntity<?> createItem(@RequestBody InventoryItem item,
                                        @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateInventoryAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            if (item.getSku() == null || item.getSku().isEmpty()) {
                return ResponseEntity.badRequest().body(new ErrorResponse("SKU is required"));
            }
            if (item.getName() == null || item.getName().isEmpty()) {
                return ResponseEntity.badRequest().body(new ErrorResponse("Item name is required"));
            }
            
            InventoryItem createdItem = inventoryItemService.createItem(item);
            return ResponseEntity.ok(createdItem);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateItem(@PathVariable Integer id,
                                        @RequestBody InventoryItem item,
                                        @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateInventoryAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            InventoryItem updatedItem = inventoryItemService.updateItem(id, item);
            if (updatedItem != null) {
                return ResponseEntity.ok(updatedItem);
            }
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @PutMapping("/{id}/stock")
    public ResponseEntity<?> updateStock(@PathVariable Integer id,
                                         @RequestParam Integer quantity,
                                         @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateInventoryAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            InventoryItem updatedItem = inventoryItemService.updateStock(id, quantity);
            if (updatedItem != null) {
                return ResponseEntity.ok(updatedItem);
            }
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteItem(@PathVariable Integer id,
                                        @RequestHeader(value = "X-User-Role", required = false) String userRole) {
        ResponseEntity<?> accessError = validateInventoryAccess(userRole);
        if (accessError != null) {
            return accessError;
        }

        try {
            inventoryItemService.deleteItem(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }
}
