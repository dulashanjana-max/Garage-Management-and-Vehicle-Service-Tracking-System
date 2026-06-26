package com.garage.gvsts.service;

import com.garage.gvsts.dto.VehiclePartCatalogItemDTO;
import com.garage.gvsts.entity.VehiclePartCatalogItem;
import com.garage.gvsts.repository.VehiclePartCatalogRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class VehiclePartCatalogService {

    @Autowired
    private VehiclePartCatalogRepository vehiclePartCatalogRepository;

    @PostConstruct
    public void seedDefaultPartsIfEmpty() {
        List<VehiclePartCatalogItem> defaults = new ArrayList<>();
        defaults.add(new VehiclePartCatalogItem("Alternator", "Electrical"));
        defaults.add(new VehiclePartCatalogItem("A/C Compressor", "Cooling"));
        defaults.add(new VehiclePartCatalogItem("Battery", "Electrical"));
        defaults.add(new VehiclePartCatalogItem("Ball Joint", "Suspension"));
        defaults.add(new VehiclePartCatalogItem("Brake Disc", "Braking"));
        defaults.add(new VehiclePartCatalogItem("Brake Drum", "Braking"));
        defaults.add(new VehiclePartCatalogItem("Brake Fluid", "Fluids"));
        defaults.add(new VehiclePartCatalogItem("Brake Hose", "Braking"));
        defaults.add(new VehiclePartCatalogItem("Brake Master Cylinder", "Braking"));
        defaults.add(new VehiclePartCatalogItem("Brake Pads", "Braking"));
        defaults.add(new VehiclePartCatalogItem("Brake Shoe", "Braking"));
        defaults.add(new VehiclePartCatalogItem("Bumper", "Body"));
        defaults.add(new VehiclePartCatalogItem("Cabin Air Filter", "Filters"));
        defaults.add(new VehiclePartCatalogItem("Camshaft Sensor", "Engine"));
        defaults.add(new VehiclePartCatalogItem("Catalytic Converter", "Exhaust"));
        defaults.add(new VehiclePartCatalogItem("Clutch Kit", "Transmission"));
        defaults.add(new VehiclePartCatalogItem("Control Arm", "Suspension"));
        defaults.add(new VehiclePartCatalogItem("Coolant Reservoir", "Cooling"));
        defaults.add(new VehiclePartCatalogItem("Crankshaft Sensor", "Engine"));
        defaults.add(new VehiclePartCatalogItem("CV Joint", "Drivetrain"));
        defaults.add(new VehiclePartCatalogItem("Cylinder Head Gasket", "Engine"));
        defaults.add(new VehiclePartCatalogItem("Door Mirror", "Body"));
        defaults.add(new VehiclePartCatalogItem("Drive Belt", "Engine"));
        defaults.add(new VehiclePartCatalogItem("Engine Belt", "Engine"));
        defaults.add(new VehiclePartCatalogItem("Engine Mount", "Engine"));
        defaults.add(new VehiclePartCatalogItem("Exhaust Pipe", "Exhaust"));
        defaults.add(new VehiclePartCatalogItem("Fan Belt", "Engine"));
        defaults.add(new VehiclePartCatalogItem("Fender", "Body"));
        defaults.add(new VehiclePartCatalogItem("Fuel Filter", "Filters"));
        defaults.add(new VehiclePartCatalogItem("Fuel Injector", "Fuel System"));
        defaults.add(new VehiclePartCatalogItem("Fuel Pump", "Fuel System"));
        defaults.add(new VehiclePartCatalogItem("Fuel Tank", "Fuel System"));
        defaults.add(new VehiclePartCatalogItem("Fuse", "Electrical"));
        defaults.add(new VehiclePartCatalogItem("Headlight Bulb", "Lighting"));
        defaults.add(new VehiclePartCatalogItem("Ignition Coil", "Electrical"));
        defaults.add(new VehiclePartCatalogItem("Muffler", "Exhaust"));
        defaults.add(new VehiclePartCatalogItem("Oil Filter", "Filters"));
        defaults.add(new VehiclePartCatalogItem("Oil Pan", "Engine"));
        defaults.add(new VehiclePartCatalogItem("Oxygen Sensor", "Exhaust"));
        defaults.add(new VehiclePartCatalogItem("Piston Ring", "Engine"));
        defaults.add(new VehiclePartCatalogItem("Power Steering Pump", "Steering"));
        defaults.add(new VehiclePartCatalogItem("Radiator", "Cooling"));
        defaults.add(new VehiclePartCatalogItem("Radiator Hose", "Cooling"));
        defaults.add(new VehiclePartCatalogItem("Rear Shock Absorber", "Suspension"));
        defaults.add(new VehiclePartCatalogItem("Serpentine Belt", "Engine"));
        defaults.add(new VehiclePartCatalogItem("Shock Absorber", "Suspension"));
        defaults.add(new VehiclePartCatalogItem("Side Indicator", "Lighting"));
        defaults.add(new VehiclePartCatalogItem("Spark Plug", "Ignition"));
        defaults.add(new VehiclePartCatalogItem("Starter Motor", "Electrical"));
        defaults.add(new VehiclePartCatalogItem("Steering Rack", "Steering"));
        defaults.add(new VehiclePartCatalogItem("Strut Assembly", "Suspension"));
        defaults.add(new VehiclePartCatalogItem("Suspension Bush", "Suspension"));
        defaults.add(new VehiclePartCatalogItem("Tail Light", "Lighting"));
        defaults.add(new VehiclePartCatalogItem("Thermostat", "Cooling"));
        defaults.add(new VehiclePartCatalogItem("Tie Rod End", "Steering"));
        defaults.add(new VehiclePartCatalogItem("Tire", "Wheels"));
        defaults.add(new VehiclePartCatalogItem("Tire Valve Stem", "Wheels"));
        defaults.add(new VehiclePartCatalogItem("Timing Belt", "Engine"));
        defaults.add(new VehiclePartCatalogItem("Transmission Fluid", "Fluids"));
        defaults.add(new VehiclePartCatalogItem("Water Pump", "Cooling"));
        defaults.add(new VehiclePartCatalogItem("Wheel Bearing", "Suspension"));
        defaults.add(new VehiclePartCatalogItem("Wheel Rim", "Wheels"));
        defaults.add(new VehiclePartCatalogItem("Wiper Blade", "Body"));
        defaults.add(new VehiclePartCatalogItem("Brake Caliper", "Braking"));
        defaults.add(new VehiclePartCatalogItem("Air Filter", "Filters"));

        List<VehiclePartCatalogItem> missingDefaults = defaults.stream()
            .filter(item -> !vehiclePartCatalogRepository.existsByNameIgnoreCase(item.getName()))
            .collect(Collectors.toList());

        if (!missingDefaults.isEmpty()) {
            vehiclePartCatalogRepository.saveAll(missingDefaults);
        }
    }

    public List<VehiclePartCatalogItemDTO> getParts(String query) {
        List<VehiclePartCatalogItem> parts = vehiclePartCatalogRepository.findAllByOrderByNameAsc();

        if (query != null && !query.isBlank()) {
            List<String> queryTokens = tokenize(query);
            List<VehiclePartCatalogItem> strictMatches = parts.stream()
                .filter(item -> matchesQueryTokens(item, queryTokens))
                .collect(Collectors.toList());

            parts = strictMatches.isEmpty()
                ? parts.stream().filter(item -> matchesAnyQueryToken(item, queryTokens)).collect(Collectors.toList())
                : strictMatches;
        }

        return parts.stream()
            .map(item -> new VehiclePartCatalogItemDTO(item.getId(), item.getName(), item.getCategory()))
            .collect(Collectors.toList());
    }

    private List<String> tokenize(String value) {
        return List.of(normalize(value).split("\\s+"))
            .stream()
            .filter(token -> !token.isBlank())
            .collect(Collectors.toList());
    }

    private boolean matchesQueryTokens(VehiclePartCatalogItem item, List<String> queryTokens) {
        String normalizedName = normalize(item.getName());
        String normalizedCategory = normalize(item.getCategory());
        return queryTokens.stream().allMatch(token -> normalizedName.contains(token) || normalizedCategory.contains(token));
    }

    private boolean matchesAnyQueryToken(VehiclePartCatalogItem item, List<String> queryTokens) {
        String normalizedName = normalize(item.getName());
        String normalizedCategory = normalize(item.getCategory());
        return queryTokens.stream().anyMatch(token -> normalizedName.contains(token) || normalizedCategory.contains(token));
    }

    private String normalize(String value) {
        if (value == null) {
            return "";
        }

        String normalized = value.toLowerCase(Locale.ROOT).trim();
        normalized = normalized.replace("tyres", "tires");
        normalized = normalized.replace("tyre", "tire");
        return normalized;
    }

    public VehiclePartCatalogItemDTO createPart(VehiclePartCatalogItemDTO request) {
        validateRequest(request);

        if (vehiclePartCatalogRepository.existsByNameIgnoreCase(request.getName().trim())) {
            throw new IllegalArgumentException("Part name already exists in catalog");
        }

        VehiclePartCatalogItem saved = vehiclePartCatalogRepository.save(
            new VehiclePartCatalogItem(request.getName().trim(), request.getCategory().trim())
        );
        return new VehiclePartCatalogItemDTO(saved.getId(), saved.getName(), saved.getCategory());
    }

    public VehiclePartCatalogItemDTO updatePart(Integer id, VehiclePartCatalogItemDTO request) {
        Integer safeId = Objects.requireNonNull(id, "Part id is required");
        validateRequest(request);

        VehiclePartCatalogItem existing = vehiclePartCatalogRepository.findById(safeId)
            .orElseThrow(() -> new IllegalArgumentException("Part not found"));

        vehiclePartCatalogRepository.findByNameIgnoreCase(request.getName().trim())
            .filter(found -> !found.getId().equals(safeId))
            .ifPresent(found -> {
                throw new IllegalArgumentException("Part name already exists in catalog");
            });

        existing.setName(request.getName().trim());
        existing.setCategory(request.getCategory().trim());
        VehiclePartCatalogItem saved = vehiclePartCatalogRepository.save(existing);
        return new VehiclePartCatalogItemDTO(saved.getId(), saved.getName(), saved.getCategory());
    }

    public void deletePart(Integer id) {
        Integer safeId = Objects.requireNonNull(id, "Part id is required");
        if (!vehiclePartCatalogRepository.existsById(safeId)) {
            throw new IllegalArgumentException("Part not found");
        }
        vehiclePartCatalogRepository.deleteById(safeId);
    }

    private void validateRequest(VehiclePartCatalogItemDTO request) {
        if (request == null || request.getName() == null || request.getName().isBlank()) {
            throw new IllegalArgumentException("Part name is required");
        }
        if (request.getCategory() == null || request.getCategory().isBlank()) {
            throw new IllegalArgumentException("Part category is required");
        }
    }
}