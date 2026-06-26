package com.garage.gvsts.util;

import java.util.Optional;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

import com.garage.gvsts.entity.Customer;
import com.garage.gvsts.entity.User;
import com.garage.gvsts.entity.UserRole;
import com.garage.gvsts.repository.CustomerRepository;
import com.garage.gvsts.repository.UserRepository;

/**
 * Database Initializer
 * 
 * Runs on application startup to initialize default admin account if it doesn't exist.
 * This ensures the system always has at least one admin user to manage the system.
 * 
 * IMPORTANT: Change the default password immediately after first login!
 */
@Component
public class DatabaseInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CustomerRepository customerRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public DatabaseInitializer(UserRepository userRepository, CustomerRepository customerRepository) {
        this.userRepository = userRepository;
        this.customerRepository = customerRepository;
    }

    @Override
    public void run(String... args) throws Exception {
        initializeAdminUser();
        initializeDemoCustomerUser();
        syncUserMobileNumbersFromCustomerProfiles();
    }

    /**
     * Initialize manager user if not already present
     * Manager acts as the system administrator with account creation privileges.
     * 
     * This creates a default manager account with:
     * - Email: manager@demo.com
     * - Password: 123456 (MUST BE CHANGED AFTER FIRST LOGIN FOR PRODUCTION)
     * - Full Name: manager
     * - Role: MANAGER (highest permission level)
     */
    private void initializeAdminUser() {
        Optional<User> existingManager = userRepository.findByEmail("manager@demo.com");

        if (existingManager.isEmpty()) {
            User managerUser = new User();
            managerUser.setEmail("manager@demo.com");
            managerUser.setPassword(passwordEncoder.encode("123456")); // Hash the default password
            managerUser.setFullName("manager");
            managerUser.setMobileNumber("0000000001");
            managerUser.setRole(UserRole.MANAGER);  // MANAGER is now the top-level role
            managerUser.setIsActive(true);

            userRepository.save(managerUser);
            System.out.println("[INIT] Manager user created: manager@demo.com");
            System.out.println("[INFO] Demo credentials - Email: manager@demo.com | Password: 123456");
            System.out.println("[SECURITY WARNING] Change demo account credentials immediately in production!");
        } else {
            System.out.println("[INIT] Manager user already exists. Skipping initialization.");
        }
    }

    private void initializeDemoCustomerUser() {
        Optional<User> existingCustomer = userRepository.findByEmail("customer@demo.com");

        User customerUser;
        if (existingCustomer.isEmpty()) {
            customerUser = new User();
            customerUser.setEmail("customer@demo.com");
            customerUser.setPassword(passwordEncoder.encode("demo123"));
            customerUser.setFullName("Demo Customer");
            customerUser.setMobileNumber("0000000000");
            customerUser.setRole(UserRole.CUSTOMER);
            customerUser.setIsActive(true);

            customerUser = userRepository.save(customerUser);
            System.out.println("[INIT] Demo Customer user created: customer@demo.com");
            System.out.println("[INFO] Demo credentials - Email: customer@demo.com | Password: demo123");
        } else {
            customerUser = existingCustomer.get();
            System.out.println("[INIT] Demo Customer user already exists. Skipping user initialization.");
        }

        if (customerRepository.findByUserId(customerUser.getUserId()).isEmpty()) {
            Customer customerProfile = new Customer();
            customerProfile.setUserId(customerUser.getUserId());
            customerProfile.setPhone("0000000000");
            customerRepository.save(customerProfile);
            System.out.println("[INIT] Demo Customer profile created for user: customer@demo.com");
        } else {
            System.out.println("[INIT] Demo Customer profile already exists. Skipping profile initialization.");
        }
    }

    private void syncUserMobileNumbersFromCustomerProfiles() {
        int updatedCount = 0;
        for (Customer customer : customerRepository.findAll()) {
            if (customer.getUserId() == null || customer.getPhone() == null || customer.getPhone().trim().isEmpty()) {
                continue;
            }

            Optional<User> optionalUser = userRepository.findById(customer.getUserId());
            if (optionalUser.isEmpty()) {
                continue;
            }

            User user = optionalUser.get();
            if (user.getMobileNumber() == null || user.getMobileNumber().trim().isEmpty()) {
                user.setMobileNumber(customer.getPhone().trim());
                userRepository.save(user);
                updatedCount++;
            }
        }

        if (updatedCount > 0) {
            System.out.println("[INIT] Backfilled mobile numbers for " + updatedCount + " user(s) from customer profiles.");
        }
    }
}
