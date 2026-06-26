package com.garage.gvsts.controller;

import com.garage.gvsts.entity.Vehicle;
import com.garage.gvsts.service.VehicleService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/vehicles")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001"})
public class VehicleController {
    
    @Autowired
    private VehicleService vehicleService;
    
    @PostMapping
    public ResponseEntity<?> createVehicle(@RequestBody Vehicle vehicle, HttpServletRequest request) {
        try {
            String userRole = request.getHeader("X-User-Role");
            String customerIdHeader = request.getHeader("X-User-Customer-Id");

            // Customers can create vehicles only for their own customer profile.
            if ("CUSTOMER".equalsIgnoreCase(userRole)) {
                if (customerIdHeader == null || customerIdHeader.trim().isEmpty()) {
                    return ResponseEntity.badRequest().body(new ErrorResponse("Customer ID header is required for customer vehicle creation"));
                }
                try {
                    vehicle.setCustomerId(Integer.parseInt(customerIdHeader.trim()));
                } catch (NumberFormatException ex) {
                    return ResponseEntity.badRequest().body(new ErrorResponse("Invalid customer ID header"));
                }
            }

            // Validate required fields
            if (vehicle.getVehicleRegistration() == null || vehicle.getVehicleRegistration().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(new ErrorResponse("Vehicle registration is required"));
            }
            if (vehicle.getMake() == null || vehicle.getMake().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(new ErrorResponse("Make is required"));
            }
            if (vehicle.getModel() == null || vehicle.getModel().trim().isEmpty()) {
                return ResponseEntity.badRequest().body(new ErrorResponse("Model is required"));
            }
            if (vehicle.getYear() == null) {
                return ResponseEntity.badRequest().body(new ErrorResponse("Year is required"));
            }
            
            System.out.println("Creating vehicle: " + vehicle.getVehicleRegistration());
            Vehicle createdVehicle = vehicleService.createVehicle(vehicle);
            System.out.println("Vehicle created successfully with ID: " + createdVehicle.getVehicleId());
            return ResponseEntity.ok(createdVehicle);
        } catch (Exception e) {
            e.printStackTrace();
            String errorMessage = e.getMessage();
            if (errorMessage == null) {
                errorMessage = "An error occurred while creating the vehicle";
            }
            if (errorMessage.contains("Duplicate entry")) {
                if (errorMessage.contains("vehicle_registration")) {
                    return ResponseEntity.badRequest().body(new ErrorResponse("Vehicle registration already exists. Please use a different registration number."));
                } else if (errorMessage.contains("vin")) {
                    return ResponseEntity.badRequest().body(new ErrorResponse("VIN already exists. Please use a different VIN."));
                }
            }
            return ResponseEntity.badRequest().body(new ErrorResponse(errorMessage));
        }
    }
    
    @GetMapping
    public ResponseEntity<List<Vehicle>> getAllVehicles() {
        try {
            List<Vehicle> vehicles = vehicleService.getAllVehicles();
            return ResponseEntity.ok(vehicles);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    @GetMapping("/active")
    public ResponseEntity<List<Vehicle>> getActiveVehicles() {
        try {
            List<Vehicle> vehicles = vehicleService.getActiveVehicles();
            return ResponseEntity.ok(vehicles);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<Vehicle> getVehicleById(@PathVariable Integer id) {
        try {
            Vehicle vehicle = vehicleService.getVehicleById(id);
            return ResponseEntity.ok(vehicle);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    @GetMapping("/registration/{registration}")
    public ResponseEntity<Vehicle> getVehicleByRegistration(@PathVariable String registration) {
        try {
            Vehicle vehicle = vehicleService.getVehicleByRegistration(registration);
            return ResponseEntity.ok(vehicle);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    @GetMapping("/customer/{customerId}")
    public ResponseEntity<List<Vehicle>> getVehiclesByCustomerId(@PathVariable Integer customerId) {
        try {
            List<Vehicle> vehicles = vehicleService.getVehiclesByCustomerId(customerId);
            return ResponseEntity.ok(vehicles);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/search/registration")
    public ResponseEntity<List<Vehicle>> searchVehiclesByRegistration(@RequestParam String registration) {
        try {
            List<Vehicle> vehicles = vehicleService.searchByRegistration(registration);
            return ResponseEntity.ok(vehicles);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    @PutMapping("/{id}")
    public ResponseEntity<?> updateVehicle(@PathVariable Integer id, @RequestBody Vehicle vehicleDetails, HttpServletRequest request) {
        try {
            String userRole = request.getHeader("X-User-Role");
            Vehicle updatedVehicle;

            if ("MECHANIC".equalsIgnoreCase(userRole)) {
                if (vehicleDetails.getMileage() == null) {
                    return ResponseEntity.badRequest().body(new ErrorResponse("Mileage is required for technician updates"));
                }
                updatedVehicle = vehicleService.updateVehicleMileage(id, vehicleDetails.getMileage());
            } else {
                updatedVehicle = vehicleService.updateVehicle(id, vehicleDetails);
            }

            return ResponseEntity.ok(updatedVehicle);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }
    
    @PutMapping("/{id}/archive")
    public ResponseEntity<Void> archiveVehicle(@PathVariable Integer id) {
        try {
            vehicleService.deleteVehicle(id);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/{id}/restore")
    public ResponseEntity<Void> restoreVehicle(@PathVariable Integer id) {
        try {
            vehicleService.restoreVehicle(id);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteVehicle(@PathVariable Integer id) {
        try {
            vehicleService.permanentlyDeleteVehicle(id);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    public static class ErrorResponse {
        public String message;

        public ErrorResponse(String message) {
            this.message = message;
        }

        public String getMessage() {
            return message;
        }
    }
}
