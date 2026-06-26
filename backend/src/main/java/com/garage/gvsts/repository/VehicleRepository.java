package com.garage.gvsts.repository;

import com.garage.gvsts.entity.Vehicle;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface VehicleRepository extends JpaRepository<Vehicle, Integer> {
    Optional<Vehicle> findByVehicleRegistration(String vehicleRegistration);

    @Query("SELECT CASE WHEN COUNT(v) > 0 THEN true ELSE false END FROM Vehicle v WHERE LOWER(TRIM(v.vehicleRegistration)) = LOWER(TRIM(:vehicleRegistration))")
    boolean existsByVehicleRegistrationNormalized(@Param("vehicleRegistration") String vehicleRegistration);

    List<Vehicle> findByVehicleRegistrationContainingIgnoreCase(String registration);
    List<Vehicle> findByCustomerId(Integer customerId);
    List<Vehicle> findByIsActiveTrue();
    Optional<Vehicle> findByVin(String vin);
    boolean existsByVinIgnoreCase(String vin);
}
