package com.garage.gvsts.service;

import com.garage.gvsts.entity.SupplierPayment;
import com.garage.gvsts.repository.SupplierPaymentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class SupplierPaymentService {

    @Autowired
    private SupplierPaymentRepository supplierPaymentRepository;

    public SupplierPayment createPayment(SupplierPayment payment) {
        return supplierPaymentRepository.save(payment);
    }

    public SupplierPayment updatePayment(Long paymentId, SupplierPayment payload) {
        SupplierPayment existing = supplierPaymentRepository.findById(paymentId)
            .orElseThrow(() -> new RuntimeException("Supplier payment not found"));

        existing.setSupplierId(payload.getSupplierId());
        existing.setInvoiceId(payload.getInvoiceId());
        existing.setPaymentDate(payload.getPaymentDate());
        existing.setAmount(payload.getAmount());
        existing.setMethod(payload.getMethod());
        existing.setStatus(payload.getStatus());
        existing.setNotes(payload.getNotes());

        return supplierPaymentRepository.save(existing);
    }

    public SupplierPayment getPayment(Long paymentId) {
        return supplierPaymentRepository.findById(paymentId)
            .orElseThrow(() -> new RuntimeException("Supplier payment not found"));
    }

    public List<SupplierPayment> listPayments(Integer supplierId, String status) {
        if (supplierId != null) {
            return supplierPaymentRepository.findBySupplierId(supplierId);
        }
        if (status != null && !status.isBlank()) {
            return supplierPaymentRepository.findByStatus(status.toUpperCase());
        }
        return supplierPaymentRepository.findAll();
    }

    public void deletePayment(Long paymentId) {
        if (!supplierPaymentRepository.existsById(paymentId)) {
            throw new RuntimeException("Supplier payment not found");
        }
        supplierPaymentRepository.deleteById(paymentId);
    }

    public Map<String, Object> getPaymentsReport() {
        List<SupplierPayment> all = supplierPaymentRepository.findAll();

        BigDecimal total = all.stream()
            .map(SupplierPayment::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        long totalCount = all.size();
        long paid = all.stream().filter(p -> "PAID".equalsIgnoreCase(p.getStatus())).count();
        long pending = all.stream().filter(p -> "PENDING".equalsIgnoreCase(p.getStatus())).count();

        Map<String, Object> report = new HashMap<>();
        report.put("totalPayments", totalCount);
        report.put("totalAmount", total);
        report.put("paid", paid);
        report.put("pending", pending);

        return report;
    }
}
