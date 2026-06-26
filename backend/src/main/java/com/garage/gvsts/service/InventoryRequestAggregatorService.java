package com.garage.gvsts.service;

import com.garage.gvsts.dto.AggregatedPartRequestDTO;
import com.garage.gvsts.dto.InventoryRequestSummaryDTO;
import com.garage.gvsts.entity.InventoryItem;
import com.garage.gvsts.entity.InventoryRequest;
import com.garage.gvsts.entity.JobCardPart;
import com.garage.gvsts.entity.ServiceJob;
import com.garage.gvsts.entity.Vehicle;
import com.garage.gvsts.repository.InventoryItemRepository;
import com.garage.gvsts.repository.InventoryRequestRepository;
import com.garage.gvsts.repository.JobCardPartRepository;
import com.garage.gvsts.repository.ServiceJobRepository;
import com.garage.gvsts.repository.VehicleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class InventoryRequestAggregatorService {

    private static final Pattern PART_ENTRY_PATTERN = Pattern.compile("^(.*?)(?:\\s*x(\\d+)|\\s*\\(qty:\\s*(\\d+)\\))?$", Pattern.CASE_INSENSITIVE);

    @Autowired
    private InventoryRequestRepository inventoryRequestRepository;

    @Autowired
    private JobCardPartRepository jobCardPartRepository;

    @Autowired
    private InventoryItemRepository inventoryItemRepository;

    @Autowired
    private ServiceJobRepository serviceJobRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    /**
     * Get all part requests from both inventory service and collision repair
     */
    public List<AggregatedPartRequestDTO> getAllPartRequests() {
        List<AggregatedPartRequestDTO> aggregated = new ArrayList<>();

        // Get all inventory service requests
        try {
            List<InventoryRequest> inventoryRequests = inventoryRequestRepository.findAll();
            for (InventoryRequest req : inventoryRequests) {
                if (!req.getStatus().equals("CANCELLED")) {
                    AggregatedPartRequestDTO dto = new AggregatedPartRequestDTO(
                        req.getId(),
                        req.getPartName(),
                        req.getSpecification(),
                        req.getQuantity(),
                        "SERVICE",
                        req.getStatus(),
                        req.getUnitPrice(),
                        req.getRequestedByUser(),
                        "TECHNICIAN",
                        req.getCreatedAt(),
                        "INV-" + req.getId(),
                        null,
                        req.getQuantityInStock() >= req.getQuantity()
                    );
                    aggregated.add(dto);
                }
            }
        } catch (Exception e) {
            System.err.println("Error fetching inventory requests: " + e.getMessage());
        }

        // Get all collision repair job card parts
        try {
            List<JobCardPart> jobCardParts = jobCardPartRepository.findAll();
            for (JobCardPart part : jobCardParts) {
                if (part.getStatus() != null && !part.getStatus().toString().equals("CANCELLED")) {
                    String technicianName = part.getJobCard() != null && 
                        part.getJobCard().getTechnician() != null && 
                        part.getJobCard().getTechnician().getUser() != null ? 
                        part.getJobCard().getTechnician().getUser().getFullName() : "Unknown Technician";
                    
                    String vehicleInfo = null;
                    if (part.getJobCard() != null && part.getJobCard().getVehicle() != null) {
                        vehicleInfo = part.getJobCard().getVehicle().getMake() + " " + 
                                     part.getJobCard().getVehicle().getModel() + " (" + 
                                     part.getJobCard().getVehicle().getVehicleRegistration() + ")";
                    }
                    
                    AggregatedPartRequestDTO dto = new AggregatedPartRequestDTO(
                        part.getPartId().longValue(),
                        part.getPartName(),
                        part.getSpecification(),
                        part.getQuantity(),
                        "COLLISION_REPAIR",
                        part.getStatus().toString(),
                        part.getUnitPrice(),
                        technicianName,
                        "TECHNICIAN",
                        part.getCreatedAt(),
                        "JC-" + (part.getJobCard() != null ? part.getJobCard().getJobCardId() : "?"),
                        vehicleInfo,
                        part.getIsInStock() != null ? part.getIsInStock() : false
                    );
                    aggregated.add(dto);
                }
            }
        } catch (Exception e) {
            System.err.println("Error fetching job card parts: " + e.getMessage());
        }

        // Get collision repair parts captured on service jobs
        try {
            List<ServiceJob> serviceJobs = serviceJobRepository.findByIsArchivedFalse();
            for (ServiceJob job : serviceJobs) {
                if (job.getStatus() == ServiceJob.JobStatus.CANCELLED || job.getReplacedParts() == null || job.getReplacedParts().trim().isEmpty()) {
                    continue;
                }

                String vehicleInfo = buildVehicleInfo(job.getVehicleId());
                String status = job.getStatus() == ServiceJob.JobStatus.COMPLETED ? "ALLOCATED" : "REQUESTED";
                List<ParsedPartRequest> parsedParts = parseReplacedParts(job.getReplacedParts());

                for (int index = 0; index < parsedParts.size(); index++) {
                    ParsedPartRequest parsedPart = parsedParts.get(index);
                    InventoryItem matchedItem = findInventoryItem(parsedPart.partName());
                    boolean inStock = matchedItem != null && matchedItem.getQuantity() != null && matchedItem.getQuantity() >= parsedPart.quantity();
                    Double unitPrice = matchedItem != null ? matchedItem.getUnitPrice() : 0.0;

                    AggregatedPartRequestDTO dto = new AggregatedPartRequestDTO(
                        Long.valueOf(job.getJobId() * 1000L + index + 1),
                        parsedPart.partName(),
                        matchedItem != null ? matchedItem.getCategory() : null,
                        parsedPart.quantity(),
                        "COLLISION_REPAIR",
                        status,
                        unitPrice,
                        "Collision Repair",
                        "TECHNICIAN",
                        job.getCreatedAt(),
                        "SJ-" + job.getJobId(),
                        vehicleInfo,
                        inStock
                    );
                    aggregated.add(dto);
                }
            }
        } catch (Exception e) {
            System.err.println("Error fetching collision repair service job parts: " + e.getMessage());
        }

        // Sort by created date descending (newest first)
        return aggregated.stream()
            .sorted(Comparator.comparing(AggregatedPartRequestDTO::getCreatedAt).reversed())
            .collect(Collectors.toList());
    }

    /**
     * Get part requests filtered by source
     */
    public List<AggregatedPartRequestDTO> getPartRequestsBySource(String source) {
        return getAllPartRequests().stream()
            .filter(req -> source.equalsIgnoreCase(req.getSource()))
            .collect(Collectors.toList());
    }

    /**
     * Get part requests filtered by status
     */
    public List<AggregatedPartRequestDTO> getPartRequestsByStatus(String status) {
        return getAllPartRequests().stream()
            .filter(req -> status.equalsIgnoreCase(req.getStatus()))
            .collect(Collectors.toList());
    }

    /**
     * Get summary statistics of all part requests
     */
    public InventoryRequestSummaryDTO getRequestsSummary() {
        List<AggregatedPartRequestDTO> allRequests = getAllPartRequests();
        List<InventoryItem> inventoryItems = inventoryItemRepository.findAll();

        long serviceRequests = allRequests.stream()
            .filter(r -> "SERVICE".equals(r.getSource())).count();
        long collisionRequests = allRequests.stream()
            .filter(r -> "COLLISION_REPAIR".equals(r.getSource())).count();

        // Inventory status must reflect current inventory items, not request rows.
        long inStock = inventoryItems.stream()
            .filter(item -> item.getQuantity() != null && item.getQuantity() > 0)
            .count();
        long outOfStock = inventoryItems.stream()
            .filter(item -> item.getQuantity() == null || item.getQuantity() <= 0)
            .count();

        double totalCostEstimated = allRequests.stream()
            .mapToDouble(r -> r.getTotalPrice() != null ? r.getTotalPrice() : 0.0)
            .sum();

        double totalCostInStock = allRequests.stream()
            .filter(AggregatedPartRequestDTO::getInStock)
            .mapToDouble(r -> r.getTotalPrice() != null ? r.getTotalPrice() : 0.0)
            .sum();

        double totalCostOutOfStock = totalCostEstimated - totalCostInStock;

        return new InventoryRequestSummaryDTO(
            (long) allRequests.size(),
            serviceRequests,
            collisionRequests,
            inStock,
            outOfStock,
            totalCostEstimated,
            totalCostInStock,
            totalCostOutOfStock
        );
    }

    /**
     * Get part requests that need action (pending approval or allocation)
     */
    public List<AggregatedPartRequestDTO> getPendingPartRequests() {
        return getAllPartRequests().stream()
            .filter(req -> {
                String status = req.getStatus();
                return status.equals("REQUESTED") || 
                       status.equals("PENDING_MANAGER_APPROVAL") || 
                       status.equals("PENDING_INVENTORY_APPROVAL");
            })
            .collect(Collectors.toList());
    }

    /**
     * Get part requests out of stock
     */
    public List<AggregatedPartRequestDTO> getOutOfStockRequests() {
        return getAllPartRequests().stream()
            .filter(req -> !req.getInStock())
            .collect(Collectors.toList());
    }

    private List<ParsedPartRequest> parseReplacedParts(String replacedParts) {
        return Arrays.stream(replacedParts.split(","))
            .map(String::trim)
            .filter(part -> !part.isEmpty())
            .map(this::parsePartEntry)
            .filter(Objects::nonNull)
            .collect(Collectors.toList());
    }

    private ParsedPartRequest parsePartEntry(String entry) {
        Matcher matcher = PART_ENTRY_PATTERN.matcher(entry);
        if (!matcher.matches()) {
            return null;
        }

        String partName = matcher.group(1) != null ? matcher.group(1).trim() : "";
        if (partName.isEmpty()) {
            return null;
        }

        int quantity = 1;
        String explicitQuantity = matcher.group(2) != null && !matcher.group(2).isBlank()
            ? matcher.group(2)
            : matcher.group(3);

        if (explicitQuantity != null && !explicitQuantity.isBlank()) {
            quantity = Integer.parseInt(explicitQuantity);
        }

        return new ParsedPartRequest(partName, quantity);
    }

    private InventoryItem findInventoryItem(String partName) {
        String normalizedPartName = normalizeText(partName);
        return inventoryItemRepository.findAll().stream()
            .filter(item -> normalizeText(item.getName()).equals(normalizedPartName) || normalizeText(item.getSku()).equals(normalizedPartName))
            .findFirst()
            .orElseGet(() -> inventoryItemRepository.findAll().stream()
                .filter(item -> normalizeText(item.getName()).contains(normalizedPartName) || normalizedPartName.contains(normalizeText(item.getName())))
                .findFirst()
                .orElse(null));
    }

    private String buildVehicleInfo(Integer vehicleId) {
        if (vehicleId == null) {
            return null;
        }

        Optional<Vehicle> vehicle = vehicleRepository.findById(vehicleId);
        if (vehicle.isEmpty()) {
            return null;
        }

        Vehicle value = vehicle.get();
        return value.getMake() + " " + value.getModel() + " (" + value.getVehicleRegistration() + ")";
    }

    private String normalizeText(String value) {
        return value == null ? "" : value.trim().toLowerCase();
    }

    private record ParsedPartRequest(String partName, int quantity) {}
}
