package com.garage.gvsts.controller;

import com.garage.gvsts.entity.SupplierPayment;
import com.garage.gvsts.service.SupplierPaymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/supplier-payments")
public class SupplierPaymentController {

    @Autowired
    private SupplierPaymentService supplierPaymentService;

    @PostMapping
    public ResponseEntity<?> create(@RequestBody SupplierPayment payment) {
        try {
            SupplierPayment saved = supplierPaymentService.createPayment(payment);
            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(supplierPaymentService.getPayment(id));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<List<SupplierPayment>> list(@RequestParam(required = false) Integer supplierId,
                                                     @RequestParam(required = false) String status) {
        return ResponseEntity.ok(supplierPaymentService.listPayments(supplierId, status));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody SupplierPayment payload) {
        try {
            return ResponseEntity.ok(supplierPaymentService.updatePayment(id, payload));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        try {
            supplierPaymentService.deletePayment(id);
            return ResponseEntity.ok(Map.of("success", true));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    @GetMapping("/reports/payment-summary")
    public ResponseEntity<Map<String, Object>> paymentSummary() {
        return ResponseEntity.ok(supplierPaymentService.getPaymentsReport());
    }
}
