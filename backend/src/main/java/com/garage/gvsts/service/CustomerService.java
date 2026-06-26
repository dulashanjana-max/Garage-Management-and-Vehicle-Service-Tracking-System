package com.garage.gvsts.service;

import com.garage.gvsts.entity.Customer;
import com.garage.gvsts.entity.User;
import com.garage.gvsts.entity.UserRole;
import com.garage.gvsts.repository.CustomerRepository;
import com.garage.gvsts.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class CustomerService {

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private UserRepository userRepository;

    public List<Customer> getAllCustomers() {
        // Auto-sync customers with users (create missing Customer records)
        syncCustomersWithUsers();
        return customerRepository.findAll().stream()
                .filter(c -> !Boolean.TRUE.equals(c.getIsDeleted()))
                .collect(Collectors.toList());
    }

    public Optional<Customer> getCustomerById(Integer customerId) {
        Optional<Customer> customer = customerRepository.findById(customerId);
        if (customer.isPresent() && !Boolean.TRUE.equals(customer.get().getIsDeleted())) {
            return customer;
        }
        return Optional.empty();
    }

    public Optional<Customer> getCustomerByUserId(Integer userId) {
        Optional<Customer> customer = customerRepository.findByUserId(userId);
        if (customer.isPresent() && !Boolean.TRUE.equals(customer.get().getIsDeleted())) {
            return customer;
        }
        return Optional.empty();
    }

    public Customer createCustomer(Customer customer) {
        customer.setIsDeleted(false);
        return customerRepository.save(customer);
    }

    public Customer updateCustomer(Integer customerId, Customer customerDetails) {
        Optional<Customer> existingCustomer = customerRepository.findById(customerId);
        if (existingCustomer.isPresent()) {
            Customer customer = existingCustomer.get();
            
            // Don't allow updating deleted customers
            if (Boolean.TRUE.equals(customer.getIsDeleted())) {
                throw new RuntimeException("Cannot update a deleted customer");
            }

            if (customer.getIsDeleted() == null) {
                customer.setIsDeleted(false);
            }

            if (customerDetails.getUser() != null && customerDetails.getUser().getEmail() != null) {
                String normalizedEmail = customerDetails.getUser().getEmail().trim();
                if (normalizedEmail.isEmpty()) {
                    throw new RuntimeException("Email cannot be empty");
                }

                User linkedUser = userRepository.findById(customer.getUserId())
                        .orElseThrow(() -> new RuntimeException("Linked user not found for customer id: " + customerId));

                if (!normalizedEmail.equalsIgnoreCase(linkedUser.getEmail())
                        && userRepository.existsByEmail(normalizedEmail)) {
                    throw new RuntimeException("Email is already in use");
                }

                linkedUser.setEmail(normalizedEmail);
                userRepository.save(linkedUser);
                customer.setUser(linkedUser);
            }
            
            if (customerDetails.getPhone() != null) {
                customer.setPhone(customerDetails.getPhone());
            }
            if (customerDetails.getAddress() != null) {
                customer.setAddress(customerDetails.getAddress());
            }
            if (customerDetails.getCity() != null) {
                customer.setCity(customerDetails.getCity());
            }
            if (customerDetails.getPostalCode() != null) {
                customer.setPostalCode(customerDetails.getPostalCode());
            }
            if (customerDetails.getCountry() != null) {
                customer.setCountry(customerDetails.getCountry());
            }
            if (customerDetails.getPreferredContactMethod() != null) {
                customer.setPreferredContactMethod(customerDetails.getPreferredContactMethod());
            }
            return customerRepository.save(customer);
        }
        throw new RuntimeException("Customer not found with id: " + customerId);
    }

    // Soft delete - mark as deleted instead of removing from database
    public void softDeleteCustomer(Integer customerId) {
        Optional<Customer> existingCustomer = customerRepository.findById(customerId);
        if (existingCustomer.isPresent()) {
            Customer customer = existingCustomer.get();
            customer.setIsDeleted(true);
            customer.setDeletedAt(LocalDateTime.now());
            customerRepository.save(customer);
        } else {
            throw new RuntimeException("Customer not found with id: " + customerId);
        }
    }

    // Hard delete - permanently remove (admin only)
    public void deleteCustomer(Integer customerId) {
        customerRepository.deleteById(customerId);
    }

    // Restore a soft-deleted customer
    public void restoreCustomer(Integer customerId) {
        Optional<Customer> existingCustomer = customerRepository.findById(customerId);
        if (existingCustomer.isPresent()) {
            Customer customer = existingCustomer.get();
            customer.setIsDeleted(false);
            customer.setDeletedAt(null);
            customerRepository.save(customer);
        } else {
            throw new RuntimeException("Customer not found with id: " + customerId);
        }
    }

    // Search by customer name
    public List<Customer> searchByName(String name) {
        return customerRepository.searchByName(name);
    }

    // Search by vehicle registration number
    public List<Customer> searchByVehicleRegistration(String registration) {
        return customerRepository.searchByVehicleRegistration(registration);
    }

    // Get all deleted customers (for admin)
    public List<Customer> getDeletedCustomers() {
        return customerRepository.findByIsDeleted(true);
    }

    /**
     * Synchronize customers with users - creates Customer records for any
     * CUSTOMER role users that don't already have a Customer record
     */
    private void syncCustomersWithUsers() {
        try {
            // Get all users with CUSTOMER role
            List<User> customerUsers = userRepository.findAll().stream()
                    .filter(u -> u.getRole() == UserRole.CUSTOMER)
                    .toList();

            // For each customer user, check if they have a Customer record
            for (User user : customerUsers) {
                if (!customerRepository.findByUserId(user.getUserId()).isPresent()) {
                    // Create a new Customer record for this user
                    Customer newCustomer = new Customer();
                    newCustomer.setUserId(user.getUserId());
                    newCustomer.setPhone(""); // Default empty - can be updated later
                    newCustomer.setLoyaltyPoints(0);
                    newCustomer.setTotalSpent(0.0);
                    newCustomer.setIsDeleted(false);
                    newCustomer.setCreatedAt(LocalDateTime.now());
                    newCustomer.setUpdatedAt(LocalDateTime.now());
                    customerRepository.save(newCustomer);
                }
            }
        } catch (Exception e) {
            // Silent fail - don't break the application if sync fails
            System.err.println("Error syncing customers with users: " + e.getMessage());
        }
    }
}
