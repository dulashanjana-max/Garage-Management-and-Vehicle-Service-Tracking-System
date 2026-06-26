package com.garage.gvsts.repository;

import com.garage.gvsts.entity.VehiclePartCatalogItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface VehiclePartCatalogRepository extends JpaRepository<VehiclePartCatalogItem, Integer> {

    List<VehiclePartCatalogItem> findAllByOrderByNameAsc();

    List<VehiclePartCatalogItem> findByNameContainingIgnoreCaseOrCategoryContainingIgnoreCaseOrderByNameAsc(String name, String category);

    boolean existsByNameIgnoreCase(String name);

    Optional<VehiclePartCatalogItem> findByNameIgnoreCase(String name);
}
