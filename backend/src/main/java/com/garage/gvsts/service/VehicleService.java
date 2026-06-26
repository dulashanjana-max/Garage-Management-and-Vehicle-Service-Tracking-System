package com.garage.gvsts.service;

import com.garage.gvsts.entity.Vehicle;
import com.garage.gvsts.repository.VehicleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class VehicleService {
    
    @Autowired
    private VehicleRepository vehicleRepository;
    
    public Vehicle createVehicle(Vehicle vehicle) {
        if (vehicle.getVehicleRegistration() != null) {
            String registration = vehicle.getVehicleRegistration().trim();
            if (vehicleRepository.existsByVehicleRegistrationNormalized(registration)) {
                throw new RuntimeException("Vehicle registration already exists. Please use a different registration number.");
            }
            vehicle.setVehicleRegistration(registration);
        }

        if (vehicle.getVin() != null) {
            String vin = vehicle.getVin().trim();
            if (vin.isEmpty()) {
                vehicle.setVin(null);
            } else {
                if (vehicleRepository.existsByVinIgnoreCase(vin)) {
                    throw new RuntimeException("VIN already exists. Please use a different VIN.");
                }
                vehicle.setVin(vin);
            }
        }

        return vehicleRepository.save(vehicle);
    }
    
    public List<Vehicle> getAllVehicles() {
        return vehicleRepository.findAll();
    }
    
    public List<Vehicle> getActiveVehicles() {
        return vehicleRepository.findByIsActiveTrue();
    }
    
    public Vehicle getVehicleById(Integer vehicleId) {
        return vehicleRepository.findById(vehicleId)
                .orElseThrow(() -> new RuntimeException("Vehicle not found with id: " + vehicleId));
    }
    
    public Vehicle getVehicleByRegistration(String vehicleRegistration) {
        return vehicleRepository.findByVehicleRegistration(vehicleRegistration)
                .orElseThrow(() -> new RuntimeException("Vehicle not found with registration: " + vehicleRegistration));
    }
    
    public List<Vehicle> getVehiclesByCustomerId(Integer customerId) {
        return vehicleRepository.findByCustomerId(customerId);
    }

    public List<Vehicle> searchByRegistration(String registration) {
        return vehicleRepository.findByVehicleRegistrationContainingIgnoreCase(registration);
    }
    
    public Vehicle updateVehicle(Integer vehicleId, Vehicle vehicleDetails) {
        Vehicle vehicle = getVehicleById(vehicleId);
        
        if (vehicleDetails.getVehicleRegistration() != null) {
            vehicle.setVehicleRegistration(vehicleDetails.getVehicleRegistration());
        }
        if (vehicleDetails.getMake() != null) {
            vehicle.setMake(vehicleDetails.getMake());
        }
        if (vehicleDetails.getModel() != null) {
            vehicle.setModel(vehicleDetails.getModel());
        }
        if (vehicleDetails.getYear() != null) {
            vehicle.setYear(vehicleDetails.getYear());
        }
        if (vehicleDetails.getColor() != null) {
            vehicle.setColor(vehicleDetails.getColor());
        }
        if (vehicleDetails.getFuelType() != null) {
            vehicle.setFuelType(vehicleDetails.getFuelType());
        }
        if (vehicleDetails.getTransmission() != null) {
            vehicle.setTransmission(vehicleDetails.getTransmission());
        }
        if (vehicleDetails.getMileage() != null) {
            vehicle.setMileage(vehicleDetails.getMileage());
        }
        if (vehicleDetails.getLastServiceDate() != null) {
            vehicle.setLastServiceDate(vehicleDetails.getLastServiceDate());
        }
        if (vehicleDetails.getNextServiceDate() != null) {
            vehicle.setNextServiceDate(vehicleDetails.getNextServiceDate());
        }
        // Always update customerId (frontend sends it explicitly in assignment requests)
        vehicle.setCustomerId(vehicleDetails.getCustomerId());

        if (vehicleDetails.getHandoverPersonName() != null) {
            String handoverName = vehicleDetails.getHandoverPersonName().trim();
            vehicle.setHandoverPersonName(handoverName.isEmpty() ? null : handoverName);
        }
        if (vehicleDetails.getHandoverPersonIdCard() != null) {
            String handoverIdCard = vehicleDetails.getHandoverPersonIdCard().trim();
            vehicle.setHandoverPersonIdCard(handoverIdCard.isEmpty() ? null : handoverIdCard);
        }
        
        return vehicleRepository.save(vehicle);
    }

    public Vehicle updateVehicleMileage(Integer vehicleId, Integer mileage) {
        if (mileage == null || mileage < 0) {
            throw new RuntimeException("Mileage must be a valid non-negative number");
        }

        Vehicle vehicle = getVehicleById(vehicleId);
        vehicle.setMileage(mileage);
        return vehicleRepository.save(vehicle);
    }
    
    public void deleteVehicle(Integer vehicleId) {
        Vehicle vehicle = getVehicleById(vehicleId);
        vehicle.setIsActive(false);
        vehicleRepository.save(vehicle);
    }

    public void restoreVehicle(Integer vehicleId) {
        Vehicle vehicle = getVehicleById(vehicleId);
        vehicle.setIsActive(true);
        vehicleRepository.save(vehicle);
    }
    
    public void permanentlyDeleteVehicle(Integer vehicleId) {
        vehicleRepository.deleteById(vehicleId);
    }
}
