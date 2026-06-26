package com.garage.gvsts.repository;

import com.garage.gvsts.entity.Technician;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TechnicianRepository extends JpaRepository<Technician, Integer> {
    
    Optional<Technician> findByLicenseNumber(String licenseNumber);
    
    List<Technician> findByIsAvailableTrue();
    
    Optional<Technician> findByUserId(Integer userId);
}
