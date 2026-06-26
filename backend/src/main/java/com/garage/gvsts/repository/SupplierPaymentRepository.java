package com.garage.gvsts.repository;

import com.garage.gvsts.entity.SupplierPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupplierPaymentRepository extends JpaRepository<SupplierPayment, Long> {
    List<SupplierPayment> findBySupplierId(Integer supplierId);
    List<SupplierPayment> findByStatus(String status);
}
