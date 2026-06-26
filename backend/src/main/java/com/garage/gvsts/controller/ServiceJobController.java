package com.garage.gvsts.controller;

import com.garage.gvsts.entity.Technician;
import com.garage.gvsts.entity.ServiceJob;
import com.garage.gvsts.repository.TechnicianRepository;
import com.garage.gvsts.service.ServiceJobService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/service-jobs")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001"})
public class ServiceJobController {

    @Autowired
    private ServiceJobService serviceJobService;

    @Autowired
    private TechnicianRepository technicianRepository;

    private Integer resolveTechnicianIdFromRequest(HttpServletRequest request) {
        String userIdHeader = request.getHeader("X-User-Id");
        if (userIdHeader == null || userIdHeader.trim().isEmpty()) {
            return null;
        }

        try {
            Integer userId = Integer.parseInt(userIdHeader.trim());
            return technicianRepository.findByUserId(userId)
                    .map(Technician::getTechnicianId)
                    .orElse(null);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    // Helper method to check if user is authorized to create/modify jobs
    private ResponseEntity<?> checkAuthorizationForJobCreation(HttpServletRequest request) {
        String userRole = request.getHeader("X-User-Role");

        // If role header is present, check if it's CUSTOMER
        if (userRole != null && "CUSTOMER".equals(userRole)) {
            Map<String, String> errorResponse = new HashMap<>();
            errorResponse.put("error", "Access Denied");
            errorResponse.put("message", "Customers cannot create service jobs. Please contact support to request a service.");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(errorResponse);
        }

        return null; // Authorization passed
    }

    // Get all service jobs
    @GetMapping
    public ResponseEntity<List<ServiceJob>> getAllServiceJobs(HttpServletRequest request) {
        String userRole = request.getHeader("X-User-Role");
        List<ServiceJob> jobs;

        if ("MECHANIC".equalsIgnoreCase(userRole)) {
            Integer technicianId = resolveTechnicianIdFromRequest(request);
            jobs = (technicianId != null)
                    ? serviceJobService.getJobsByTechnician(technicianId)
                    : List.of();
        } else {
            jobs = serviceJobService.getAllServiceJobs();
        }

        return ResponseEntity.ok(jobs);
    }

    // Get active jobs only
    @GetMapping("/active")
    public ResponseEntity<List<ServiceJob>> getActiveJobs(HttpServletRequest request) {
        String userRole = request.getHeader("X-User-Role");
        List<ServiceJob> jobs;

        if ("MECHANIC".equalsIgnoreCase(userRole)) {
            Integer technicianId = resolveTechnicianIdFromRequest(request);
            jobs = (technicianId != null)
                    ? serviceJobService.getJobsByTechnician(technicianId)
                    : List.of();
        } else {
            jobs = serviceJobService.getActiveJobs();
        }

        return ResponseEntity.ok(jobs);
    }

    // Get unassigned appointments (for manager badge)
    @GetMapping("/unassigned")
    public ResponseEntity<List<ServiceJob>> getUnassignedAppointments(HttpServletRequest request) {
        String userRole = request.getHeader("X-User-Role");

        // Only managers can view unassigned appointments
        if (!"MANAGER".equalsIgnoreCase(userRole)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(List.of());
        }

        List<ServiceJob> unassignedJobs = serviceJobService.getUnassignedAppointments();
        return ResponseEntity.ok(unassignedJobs);
    }

    // Get jobs by vehicle
    @GetMapping("/vehicle/{vehicleId}")
    public ResponseEntity<List<ServiceJob>> getJobsByVehicle(@PathVariable Integer vehicleId) {
        List<ServiceJob> jobs = serviceJobService.getJobsByVehicle(vehicleId);
        return ResponseEntity.ok(jobs);
    }

    @GetMapping("/customer/{customerId}/vehicle/{vehicleId}/history")
    public ResponseEntity<?> getCustomerVehicleHistory(@PathVariable Integer customerId, @PathVariable Integer vehicleId, HttpServletRequest request) {
        String userRole = request.getHeader("X-User-Role");
        String customerIdHeader = request.getHeader("X-User-Customer-Id");

        if ("CUSTOMER".equalsIgnoreCase(userRole)) {
            if (customerIdHeader == null || customerIdHeader.trim().isEmpty()) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new ErrorResponse("Customer history access requires customer identity"));
            }

            try {
                Integer authenticatedCustomerId = Integer.parseInt(customerIdHeader.trim());
                if (!authenticatedCustomerId.equals(customerId)) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new ErrorResponse("Customers can only view history for their own vehicles"));
                }
            } catch (NumberFormatException ex) {
                return ResponseEntity.badRequest().body(new ErrorResponse("Invalid customer ID header"));
            }
        }

        List<ServiceJob> jobs = serviceJobService.getCustomerVehicleHistory(customerId, vehicleId);
        return ResponseEntity.ok(jobs);
    }

    // Get jobs by technician
    @GetMapping("/technician/{technicianId}")
    public ResponseEntity<List<ServiceJob>> getJobsByTechnician(@PathVariable Integer technicianId) {
        List<ServiceJob> jobs = serviceJobService.getJobsByTechnician(technicianId);
        return ResponseEntity.ok(jobs);
    }

    // Get job by ID
    @GetMapping("/{id}")
    public ResponseEntity<ServiceJob> getJobById(@PathVariable Integer id) {
        Optional<ServiceJob> job = serviceJobService.getJobById(id);
        return job.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Create new service job
    @PostMapping
    public ResponseEntity<?> createServiceJob(@RequestBody ServiceJob serviceJob, HttpServletRequest request) {
        // Check authorization
        ResponseEntity<?> authCheck = checkAuthorizationForJobCreation(request);
        if (authCheck != null) {
            return authCheck;
        }

        try {
            ServiceJob createdJob = serviceJobService.createServiceJob(serviceJob);
            return ResponseEntity.status(HttpStatus.CREATED).body(createdJob);
        } catch (Exception e) {
            e.printStackTrace();
            Map<String, String> errorResponse = new HashMap<>();
            errorResponse.put("error", "Failed to create service job");
            errorResponse.put("message", e.getMessage());
            return ResponseEntity.badRequest().body(errorResponse);
        }
    }

    // Update service job
    @PutMapping("/{id}")
    public ResponseEntity<?> updateServiceJob(@PathVariable Integer id, @RequestBody ServiceJob serviceJob, HttpServletRequest request) {
        // Check authorization
        ResponseEntity<?> authCheck = checkAuthorizationForJobCreation(request);
        if (authCheck != null) {
            return authCheck;
        }

        try {
            ServiceJob updatedJob = serviceJobService.updateServiceJob(id, serviceJob);
            if (updatedJob != null) {
                return ResponseEntity.ok(updatedJob);
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    // Partial update (PATCH)
    @PatchMapping("/{id}")
    public ResponseEntity<?> patchServiceJob(@PathVariable Integer id, @RequestBody ServiceJob serviceJob, HttpServletRequest request) {
        // Check authorization
        ResponseEntity<?> authCheck = checkAuthorizationForJobCreation(request);
        if (authCheck != null) {
            return authCheck;
        }

        try {
            ServiceJob updatedJob = serviceJobService.updateServiceJob(id, serviceJob);
            if (updatedJob != null) {
                return ResponseEntity.ok(updatedJob);
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    // Delete service job
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteServiceJob(@PathVariable Integer id, HttpServletRequest request) {
        // Check authorization
        ResponseEntity<?> authCheck = checkAuthorizationForJobCreation(request);
        if (authCheck != null) {
            return authCheck;
        }

        try {
            boolean deleted = serviceJobService.deleteServiceJob(id);
            if (deleted) {
                Map<String, String> response = new HashMap<>();
                response.put("message", "Service job deleted successfully");
                return ResponseEntity.ok(response);
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    // Archive service job
    @PostMapping("/{id}/archive")
    public ResponseEntity<?> archiveServiceJob(@PathVariable Integer id, HttpServletRequest request) {
        // Check authorization
        ResponseEntity<?> authCheck = checkAuthorizationForJobCreation(request);
        if (authCheck != null) {
            return authCheck;
        }

        try {
            ServiceJob archivedJob = serviceJobService.archiveServiceJob(id);
            if (archivedJob != null) {
                return ResponseEntity.ok(archivedJob);
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    // Restore archived service job
    @PostMapping("/{id}/restore")
    public ResponseEntity<?> restoreServiceJob(@PathVariable Integer id, HttpServletRequest request) {
        // Check authorization
        ResponseEntity<?> authCheck = checkAuthorizationForJobCreation(request);
        if (authCheck != null) {
            return authCheck;
        }

        try {
            ServiceJob restoredJob = serviceJobService.restoreServiceJob(id);
            if (restoredJob != null) {
                return ResponseEntity.ok(restoredJob);
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
}
