package com.garage.gvsts.repository;

import com.garage.gvsts.entity.Supplier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SupplierRepository extends JpaRepository<Supplier, Integer> {
    Optional<Supplier> findByEmail(String email);
    List<Supplier> findByStatus(String status);
    List<Supplier> findByCategory(String category);
}
