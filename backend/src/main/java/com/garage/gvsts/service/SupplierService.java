package com.garage.gvsts.service;

import com.garage.gvsts.entity.Supplier;
import com.garage.gvsts.entity.SupplierHistory;
import com.garage.gvsts.repository.SupplierHistoryRepository;
import com.garage.gvsts.repository.SupplierRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class SupplierService {

    @Autowired
    private SupplierRepository supplierRepository;

    @Autowired
    private SupplierHistoryRepository supplierHistoryRepository;

    public List<Supplier> getAllSuppliers() {
        return supplierRepository.findAll();
    }

    public Optional<Supplier> getSupplierById(Integer supplierId) {
        return supplierRepository.findById(supplierId);
    }

    public Optional<Supplier> getSupplierByEmail(String email) {
        return supplierRepository.findByEmail(email);
    }

    public List<Supplier> getSuppliersByStatus(String status) {
        return supplierRepository.findByStatus(status);
    }

    public List<Supplier> getSuppliersByCategory(String category) {
        return supplierRepository.findByCategory(category);
    }

    public Supplier createSupplier(Supplier supplier) {
        supplier.setCreatedAt(LocalDateTime.now());
        supplier.setUpdatedAt(LocalDateTime.now());
        supplier.setContractStartDate(LocalDateTime.now());
        Supplier savedSupplier = supplierRepository.save(supplier);
        logSupplierHistory(savedSupplier, "CREATED", "Supplier created", null, null);
        return savedSupplier;
    }

    public Supplier createSupplier(Supplier supplier, Integer actorUserId, String actorRole) {
        supplier.setCreatedAt(LocalDateTime.now());
        supplier.setUpdatedAt(LocalDateTime.now());
        supplier.setContractStartDate(LocalDateTime.now());
        Supplier savedSupplier = supplierRepository.save(supplier);
        logSupplierHistory(savedSupplier, "CREATED", "Supplier created", actorUserId, actorRole);
        return savedSupplier;
    }

    public Supplier updateSupplier(Integer supplierId, Supplier supplierDetails) {
        return updateSupplier(supplierId, supplierDetails, null, null);
    }

    public Supplier updateSupplier(Integer supplierId, Supplier supplierDetails, Integer actorUserId, String actorRole) {
        Optional<Supplier> existingSupplier = supplierRepository.findById(supplierId);
        if (existingSupplier.isPresent()) {
            Supplier supplier = existingSupplier.get();
            String previousStatus = supplier.getStatus();
            
            if (supplierDetails.getName() != null) {
                supplier.setName(supplierDetails.getName());
            }
            if (supplierDetails.getContactPerson() != null) {
                supplier.setContactPerson(supplierDetails.getContactPerson());
            }
            if (supplierDetails.getEmail() != null) {
                supplier.setEmail(supplierDetails.getEmail());
            }
            if (supplierDetails.getPhone() != null) {
                supplier.setPhone(supplierDetails.getPhone());
            }
            if (supplierDetails.getAddress() != null) {
                supplier.setAddress(supplierDetails.getAddress());
            }
            if (supplierDetails.getCity() != null) {
                supplier.setCity(supplierDetails.getCity());
            }
            if (supplierDetails.getPostalCode() != null) {
                supplier.setPostalCode(supplierDetails.getPostalCode());
            }
            if (supplierDetails.getCountry() != null) {
                supplier.setCountry(supplierDetails.getCountry());
            }
            if (supplierDetails.getCategory() != null) {
                supplier.setCategory(supplierDetails.getCategory());
            }
            if (supplierDetails.getPaymentTerms() != null) {
                supplier.setPaymentTerms(supplierDetails.getPaymentTerms());
            }
            if (supplierDetails.getStatus() != null) {
                supplier.setStatus(supplierDetails.getStatus());
            }
            if (supplierDetails.getRating() != null) {
                supplier.setRating(supplierDetails.getRating());
            }
            if (supplierDetails.getNotes() != null) {
                supplier.setNotes(supplierDetails.getNotes());
            }
            
            supplier.setUpdatedAt(LocalDateTime.now());
            Supplier savedSupplier = supplierRepository.save(supplier);

            String nextStatus = savedSupplier.getStatus();
            String actionType = "UPDATED";
            String description = "Supplier details updated";
            if (!normalizeStatus(previousStatus).equals(normalizeStatus(nextStatus))) {
                if ("archived".equals(normalizeStatus(nextStatus))) {
                    actionType = "ARCHIVED";
                    description = "Supplier archived";
                } else if ("active".equals(normalizeStatus(nextStatus))) {
                    actionType = "RESTORED";
                    description = "Supplier restored to active";
                } else {
                    actionType = "STATUS_CHANGED";
                    description = "Supplier status changed from " + defaultStatus(previousStatus)
                            + " to " + defaultStatus(nextStatus);
                }
            }

            logSupplierHistory(savedSupplier, actionType, description, actorUserId, actorRole);
            return savedSupplier;
        }
        return null;
    }

    public void deleteSupplier(Integer supplierId) {
        deleteSupplier(supplierId, null, null);
    }

    public void deleteSupplier(Integer supplierId, Integer actorUserId, String actorRole) {
        Supplier supplier = supplierRepository.findById(supplierId).orElse(null);
        if (supplier != null) {
            logSupplierHistory(supplier, "DELETED", "Supplier deleted", actorUserId, actorRole);
        }
        supplierRepository.deleteById(supplierId);
    }

    public List<Supplier> getActiveSuppliers() {
        return supplierRepository.findByStatus("Active");
    }

    public List<Supplier> getInactiveSuppliers() {
        return supplierRepository.findByStatus("Inactive");
    }

    public Supplier updateSupplierRating(Integer supplierId, Double rating) {
        return updateSupplierRating(supplierId, rating, null, null);
    }

    public Supplier updateSupplierRating(Integer supplierId, Double rating, Integer actorUserId, String actorRole) {
        if (rating == null) {
            throw new IllegalArgumentException("Rating is required");
        }
        if (rating < 0.0 || rating > 5.0) {
            throw new IllegalArgumentException("Rating must be between 0 and 5");
        }

        Optional<Supplier> existingSupplier = supplierRepository.findById(supplierId);
        if (existingSupplier.isPresent()) {
            Supplier supplier = existingSupplier.get();
            supplier.setRating(rating);
            supplier.setUpdatedAt(LocalDateTime.now());
            Supplier savedSupplier = supplierRepository.save(supplier);
            logSupplierHistory(savedSupplier, "RATING_UPDATED", "Supplier rating updated", actorUserId, actorRole);
            return savedSupplier;
        }
        return null;
    }

    public List<SupplierHistory> getSupplierHistory(Integer supplierId) {
        return supplierHistoryRepository.findBySupplierIdOrderByCreatedAtDesc(supplierId);
    }

    public Supplier addReturnItem(Integer supplierId,
                                  String itemName,
                                  Integer quantity,
                                  String reason,
                                  Integer actorUserId,
                                  String actorRole) {
        if (itemName == null || itemName.trim().isEmpty()) {
            throw new IllegalArgumentException("Return item name is required");
        }
        if (quantity == null || quantity <= 0) {
            throw new IllegalArgumentException("Return quantity must be greater than 0");
        }

        Supplier supplier = supplierRepository.findById(supplierId)
                .orElseThrow(() -> new IllegalArgumentException("Supplier not found"));

        supplier.setUpdatedAt(LocalDateTime.now());
        Supplier savedSupplier = supplierRepository.save(supplier);

        String returnReason = (reason == null || reason.trim().isEmpty()) ? "Not specified" : reason.trim();
        String description = "Return item recorded: " + itemName.trim() + " x" + quantity + " (Reason: " + returnReason + ")";
        logSupplierHistory(savedSupplier, "RETURN_ITEM", description, actorUserId, actorRole);
        return savedSupplier;
    }

    private void logSupplierHistory(Supplier supplier,
                                    String actionType,
                                    String description,
                                    Integer actorUserId,
                                    String actorRole) {
        SupplierHistory history = new SupplierHistory();
        history.setSupplierId(supplier.getSupplierId());
        history.setSupplierName(supplier.getName() == null ? "Unknown Supplier" : supplier.getName());
        history.setActionType(actionType);
        history.setDescription(description);
        history.setPerformedByUserId(actorUserId);
        history.setPerformedByRole(actorRole);
        history.setCreatedAt(LocalDateTime.now());
        supplierHistoryRepository.save(history);
    }

    private String normalizeStatus(String status) {
        return status == null ? "" : status.trim().toLowerCase(Locale.ROOT);
    }

    private String defaultStatus(String status) {
        return status == null || status.trim().isEmpty() ? "Unknown" : status;
    }
}
