package com.garage.gvsts.controller;

import com.garage.gvsts.entity.Customer;
import com.garage.gvsts.service.CustomerService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/customers")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001"})
public class CustomerController {

    private static final Logger logger = LoggerFactory.getLogger(CustomerController.class);

    @Autowired
    private CustomerService customerService;

    @GetMapping
    public ResponseEntity<?> getAllCustomers() {
        try {
            List<Customer> customers = customerService.getAllCustomers();
            return ResponseEntity.ok(customers);
        } catch (Exception e) {
            logger.error("Error fetching customers", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ErrorResponse("Error fetching customers", e.getMessage()));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getCustomerById(@PathVariable Integer id) {
        try {
            return customerService.getCustomerById(id)
                    .map(ResponseEntity::ok)
                    .orElseGet(() -> ResponseEntity.notFound().build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getCustomerByUserId(@PathVariable Integer userId) {
        try {
            return customerService.getCustomerByUserId(userId)
                    .map(ResponseEntity::ok)
                    .orElseGet(() -> ResponseEntity.notFound().build());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    // Search customer by name
    @GetMapping("/search/name")
    public ResponseEntity<?> searchCustomerByName(@RequestParam String name) {
        try {
            List<Customer> customers = customerService.searchByName(name);
            return ResponseEntity.ok(customers);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    // Search customer by vehicle registration
    @GetMapping("/search/registration")
    public ResponseEntity<?> searchByVehicleRegistration(@RequestParam String registration) {
        try {
            List<Customer> customers = customerService.searchByVehicleRegistration(registration);
            return ResponseEntity.ok(customers);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @PostMapping
    public ResponseEntity<?> createCustomer(@RequestBody Customer customer) {
        try {
            Customer createdCustomer = customerService.createCustomer(customer);
            return ResponseEntity.ok(createdCustomer);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateCustomer(@PathVariable Integer id, @RequestBody Customer customer) {
        try {
            Customer updatedCustomer = customerService.updateCustomer(id, customer);
            return ResponseEntity.ok(updatedCustomer);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCustomer(@PathVariable Integer id) {
        try {
            customerService.deleteCustomer(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    // Soft delete endpoint
    @DeleteMapping("/{id}/soft")
    public ResponseEntity<?> softDeleteCustomer(@PathVariable Integer id) {
        try {
            customerService.softDeleteCustomer(id);
            return ResponseEntity.ok().body(new SuccessResponse("Customer marked as inactive"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    // Restore soft-deleted customer
    @PostMapping("/{id}/restore")
    public ResponseEntity<?> restoreCustomer(@PathVariable Integer id) {
        try {
            customerService.restoreCustomer(id);
            return ResponseEntity.ok().body(new SuccessResponse("Customer restored"));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    // Get deleted customers (admin only)
    @GetMapping("/deleted/list")
    public ResponseEntity<?> getDeletedCustomers() {
        try {
            List<Customer> deletedCustomers = customerService.getDeletedCustomers();
            return ResponseEntity.ok(deletedCustomers);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(new ErrorResponse(e.getMessage()));
        }
    }

    // Error response helper class
    public static class ErrorResponse {
        public String message;
        public String details;
        public ErrorResponse(String message, String details) {
            this.message = message;
            this.details = details;
        }
        public ErrorResponse(String message) {
            this.message = message;
            this.details = null;
        }
        public String getMessage() {
            return message;
        }
        public String getDetails() {
            return details;
        }
    }

    // Success response helper class
    public static class SuccessResponse {
        public String message;
        public SuccessResponse(String message) {
            this.message = message;
        }
        public String getMessage() {
            return message;
        }
    }
}
