package com.garage.gvsts.service;

import com.garage.gvsts.entity.Invoice;
import com.garage.gvsts.repository.InvoiceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class InvoiceService {

    @Autowired
    private InvoiceRepository invoiceRepository;

    public Invoice createInvoice(Invoice invoice) {
        return invoiceRepository.save(invoice);
    }

    public Invoice updateInvoice(Long invoiceId, Invoice payload) {
        Invoice existing = invoiceRepository.findById(invoiceId)
            .orElseThrow(() -> new RuntimeException("Invoice not found"));

        existing.setInvoiceNumber(payload.getInvoiceNumber());
        existing.setCustomerName(payload.getCustomerName());
        existing.setIssueDate(payload.getIssueDate());
        existing.setDueDate(payload.getDueDate());
        existing.setAmount(payload.getAmount());
        existing.setStatus(payload.getStatus());
        existing.setNotes(payload.getNotes());

        return invoiceRepository.save(existing);
    }

    public Invoice getInvoice(Long invoiceId) {
        return invoiceRepository.findById(invoiceId)
            .orElseThrow(() -> new RuntimeException("Invoice not found"));
    }

    public List<Invoice> listInvoices(String status, String customerName) {
        if (status != null && !status.isBlank()) {
            return invoiceRepository.findByStatus(status.toUpperCase());
        }
        if (customerName != null && !customerName.isBlank()) {
            return invoiceRepository.findByCustomerNameContainingIgnoreCase(customerName);
        }
        return invoiceRepository.findAll();
    }

    public void deleteInvoice(Long invoiceId) {
        if (!invoiceRepository.existsById(invoiceId)) {
            throw new RuntimeException("Invoice not found");
        }
        invoiceRepository.deleteById(invoiceId);
    }

    public Map<String, Object> getInvoiceReport() {
        List<Invoice> all = invoiceRepository.findAll();
        BigDecimal total = all.stream()
            .map(Invoice::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        long totalCount = all.size();
        long paidCount = all.stream().filter(i -> "PAID".equalsIgnoreCase(i.getStatus())).count();
        long unpaidCount = all.stream().filter(i -> "UNPAID".equalsIgnoreCase(i.getStatus())).count();

        Map<String, Object> report = new HashMap<>();
        report.put("totalInvoices", totalCount);
        report.put("totalAmount", total);
        report.put("paid", paidCount);
        report.put("unpaid", unpaidCount);

        return report;
    }
}
