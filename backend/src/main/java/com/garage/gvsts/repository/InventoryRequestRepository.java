package com.garage.gvsts.repository;

import com.garage.gvsts.entity.InventoryRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface InventoryRequestRepository extends JpaRepository<InventoryRequest, Long> {
    List<InventoryRequest> findByServiceJobId(Long serviceJobId);
    List<InventoryRequest> findByStatus(String status);
    List<InventoryRequest> findByRequestedByUser(String requestedByUser);
    List<InventoryRequest> findAll();
}
