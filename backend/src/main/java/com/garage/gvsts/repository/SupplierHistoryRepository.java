package com.garage.gvsts.repository;

import com.garage.gvsts.entity.SupplierHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupplierHistoryRepository extends JpaRepository<SupplierHistory, Long> {

    List<SupplierHistory> findBySupplierIdOrderByCreatedAtDesc(Integer supplierId);
}
