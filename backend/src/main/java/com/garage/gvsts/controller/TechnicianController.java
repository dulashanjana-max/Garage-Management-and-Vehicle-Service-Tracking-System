package com.garage.gvsts.controller;

import com.garage.gvsts.entity.Technician;
import com.garage.gvsts.service.TechnicianService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/technicians")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001"})
public class TechnicianController {

    public record TechnicianResponse(
            Integer technicianId,
            Integer userId,
            String fullName,
            String technicianCode,
            String specialization,
            Boolean isAvailable
    ) {}
    
    @Autowired
    private TechnicianService technicianService;
    
    // Get all technicians
    @GetMapping
    public ResponseEntity<List<TechnicianResponse>> getAllTechnicians() {
        List<Technician> technicians = technicianService.getAllTechnicians();
        return ResponseEntity.ok(technicians.stream().map(this::toResponse).toList());
    }
    
    // Get available technicians only
    @GetMapping("/available")
    public ResponseEntity<List<TechnicianResponse>> getAvailableTechnicians() {
        List<Technician> technicians = technicianService.getAvailableTechnicians();
        return ResponseEntity.ok(technicians.stream().map(this::toResponse).toList());
    }
    
    // Get technician by ID
    @GetMapping("/{id}")
    public ResponseEntity<TechnicianResponse> getTechnicianById(@PathVariable Integer id) {
        Optional<Technician> technician = technicianService.getTechnicianById(id);
        return technician.map(this::toResponse)
                        .map(ResponseEntity::ok)
                        .orElseGet(() -> ResponseEntity.notFound().build());
    }

    private TechnicianResponse toResponse(Technician technician) {
        return new TechnicianResponse(
                technician.getTechnicianId(),
                technician.getUserId(),
                technician.getUser() != null ? technician.getUser().getFullName() : null,
                technician.getUser() != null ? technician.getUser().getTechnicianId() : null,
                technician.getSpecialization(),
                technician.getIsAvailable()
        );
    }
}
