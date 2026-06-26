package com.garage.gvsts.controller;

import com.garage.gvsts.entity.User;
import com.garage.gvsts.entity.UserRole;
import com.garage.gvsts.entity.Customer;
import com.garage.gvsts.repository.UserRepository;
import com.garage.gvsts.repository.CustomerRepository;
import lombok.AllArgsConstructor;
import lombok.Data;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Authentication Controller with Role-Based Access Control
 * 
 * Security Features:
 * - Password hashing with BCrypt
 * - Admin-only account creation for MANAGER/MECHANIC roles
 * - Privilege escalation prevention
 */
@RestController
@RequestMapping("/auth")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001"})
public class AuthController {
    
    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CustomerRepository customerRepository;
    
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    
    // DTOs
    public static class LoginRequest {
        private String email;
        private String password;

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }

        public String getPassword() {
            return password;
        }

        public void setPassword(String password) {
            this.password = password;
        }
    }
    
    public static class SignUpRequest {
        private String email;
        private String password;
        private String fullName;
        private String contactNumber;
        private String role; // MANAGER, MECHANIC, CUSTOMER
        private String technicianId; // Only for MECHANIC

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }

        public String getPassword() {
            return password;
        }

        public void setPassword(String password) {
            this.password = password;
        }

        public String getFullName() {
            return fullName;
        }

        public void setFullName(String fullName) {
            this.fullName = fullName;
        }

        public String getContactNumber() {
            return contactNumber;
        }

        public void setContactNumber(String contactNumber) {
            this.contactNumber = contactNumber;
        }

        public String getRole() {
            return role;
        }

        public void setRole(String role) {
            this.role = role;
        }

        public String getTechnicianId() {
            return technicianId;
        }

        public void setTechnicianId(String technicianId) {
            this.technicianId = technicianId;
        }
    }
    
    @Data
    public static class AuthResponse {
        private Integer userId;
        private String email;
        private String fullName;
        private String mobileNumber;
        private String role;
        private String technicianId;
        private Integer customerId;
        private String message;
        public AuthResponse(Integer userId, String email, String fullName, String mobileNumber, String role, String technicianId, Integer customerId, String message) {
            this.userId = userId;
            this.email = email;
            this.fullName = fullName;
            this.mobileNumber = mobileNumber;
            this.role = role;
            this.technicianId = technicianId;
            this.customerId = customerId;
            this.message = message;
        }
    }
    
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        try {
            if (request.getEmail() == null || request.getEmail().trim().isEmpty() ||
                request.getPassword() == null || request.getPassword().trim().isEmpty()) {
                return ResponseEntity.badRequest().body("Email and password are required");
            }
            
            User user = userRepository.findByEmail(request.getEmail())
                    .orElse(null);
            
            if (user == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body("Invalid email or password");
            }
            
            // Check password - support both hashed (BCrypt) and plain text (for backward compatibility)
            boolean passwordValid = false;
            
            // Try BCrypt validation first
            if (user.getPassword().startsWith("$2a$") || user.getPassword().startsWith("$2b$")) {
                passwordValid = passwordEncoder.matches(request.getPassword(), user.getPassword());
            } else {
                // Fallback to plain text comparison for existing users (backward compatibility)
                passwordValid = user.getPassword().equals(request.getPassword());
                
                // If password matches (plain text), hash it for future use
                if (passwordValid) {
                    user.setPassword(passwordEncoder.encode(request.getPassword()));
                    userRepository.save(user);
                    System.out.println("[MIGRATION] Password hashed for user: " + user.getEmail());
                }
            }
            
            if (!passwordValid) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body("Invalid email or password");
            }
            
            if (!user.getIsActive()) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body("User account is inactive");
            }
            
            // Get customer ID for customers
            Integer customerId = null;
            if ("CUSTOMER".equals(user.getRole().toString())) {
                var customer = customerRepository.findByUserId(user.getUserId());
                if (customer.isPresent()) {
                    customerId = customer.get().getCustomerId();
                }
            }
            
            return ResponseEntity.ok(new AuthResponse(
                    user.getUserId(),
                    user.getEmail(),
                    user.getFullName(),
                    user.getMobileNumber(),
                    user.getRole().toString(),
                    user.getTechnicianId(),
                    customerId,
                    "Login successful"
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Login error: " + e.getMessage());
        }
    }
    
    /**
     * Account Creation Endpoint
     * 
     * Authorization Rules:
    * - CUSTOMER role: Anyone can sign up (public registration)
    * - MANAGER/MECHANIC/RECEPTION/INVENTORY_MANAGER/ADMIN roles: ONLY MANAGER users can create these accounts
     * 
     * Frontend headers:
     * - X-User-Id: The ID of the requesting user (0 if unauthenticated)
     * - X-User-Role: The role of the requesting user (null if unauthenticated)
     */
    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody SignUpRequest request, HttpServletRequest servletRequest) {
        try {
            // Validate input
            if (request.getEmail() == null || request.getEmail().trim().isEmpty() ||
                request.getPassword() == null || request.getPassword().trim().isEmpty() ||
                request.getFullName() == null || request.getFullName().trim().isEmpty() ||
                request.getContactNumber() == null || request.getContactNumber().trim().isEmpty() ||
                request.getRole() == null || request.getRole().trim().isEmpty()) {
                return ResponseEntity.badRequest().body("All fields are required");
            }

            String digitsOnly = request.getContactNumber().replaceAll("\\D", "");
            if (digitsOnly.length() != 10) {
                return ResponseEntity.badRequest().body("Contact number must be exactly 10 digits");
            }
            
            // ========== CRITICAL RBAC CHECK ==========
            String requestingUserRole = servletRequest.getHeader("X-User-Role");
            String requestedRole = request.getRole().toUpperCase();
            
            // Define roles that require Manager authorization (Manager is now the highest level)
            boolean isProtectedRole = "MANAGER".equals(requestedRole) || 
                                     "MECHANIC".equals(requestedRole) || 
                                     "RECEPTION".equals(requestedRole) || 
                                     "INVENTORY_MANAGER".equals(requestedRole) || 
                                     "ADMIN".equals(requestedRole);
            
            if (isProtectedRole && !("MANAGER".equals(requestingUserRole))) {
                // Reject non-manager users trying to create protected roles
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                    new ErrorResponse(
                        "Account Creation Denied",
                        "Only Manager users can create " + requestedRole + " accounts. Current role: " + (requestingUserRole != null ? requestingUserRole : "UNAUTHENTICATED")
                    )
                );
            }
            
            // CUSTOMER role can be created by anyone
            if ("CUSTOMER".equals(requestedRole)) {
                // Allowed for everyone (public registration)
            }
            
            // ========== END RBAC CHECK ==========
            
            // Check if email already exists
            if (userRepository.existsByEmail(request.getEmail())) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body("Email already registered");
            }
            
            // For MECHANIC, check technician ID
            if ("MECHANIC".equals(request.getRole())) {
                if (request.getTechnicianId() == null || request.getTechnicianId().trim().isEmpty()) {
                    return ResponseEntity.badRequest().body("Technician ID is required for mechanics");
                }
                if (userRepository.existsByTechnicianId(request.getTechnicianId())) {
                    return ResponseEntity.status(HttpStatus.CONFLICT)
                            .body("Technician ID already exists");
                }
            }
            
            // Create new user with hashed password
            User user = new User();
            user.setEmail(request.getEmail());
            user.setPassword(passwordEncoder.encode(request.getPassword())); // Hash password
            user.setFullName(request.getFullName());
            user.setMobileNumber(digitsOnly);
            user.setRole(UserRole.valueOf(requestedRole)); // Use uppercase version for enum conversion
            if ("MECHANIC".equals(requestedRole)) {
                user.setTechnicianId(request.getTechnicianId());
            }
            user.setIsActive(true);
            
            User savedUser = userRepository.save(user);
            
            // Create customer profile for customers
            Integer customerId = null;
            if ("CUSTOMER".equals(savedUser.getRole().toString())) {
                Customer newCustomer = new Customer();
                newCustomer.setUserId(savedUser.getUserId());
                newCustomer.setPhone(request.getContactNumber());
                Customer savedCustomer = customerRepository.save(newCustomer);
                customerId = savedCustomer.getCustomerId();
            }
            
            // Log account creation (admin audit trail)
            String createdBy = requestingUserRole != null ? requestingUserRole : "PUBLIC_SIGNUP";
            System.out.println("[ACCOUNT CREATED] User: " + savedUser.getEmail() + " | Role: " + savedUser.getRole() + " | Created by: " + createdBy);
            
            return ResponseEntity.status(HttpStatus.CREATED).body(new AuthResponse(
                    savedUser.getUserId(),
                    savedUser.getEmail(),
                    savedUser.getFullName(),
                    savedUser.getMobileNumber(),
                    savedUser.getRole().toString(),
                    savedUser.getTechnicianId(),
                    customerId,
                    "Account created successfully"
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body("Invalid role: " + request.getRole());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Signup error: " + e.getMessage());
        }
    }
    
    /**
     * Manager-only endpoint to create accounts for other users
     * This is the preferred method for managers to create MANAGER/MECHANIC/ADMIN accounts
     * Managers act as the system administrators
     */
    @PostMapping("/manager/create-user")
    public ResponseEntity<?> createUserAsManager(
            @RequestBody SignUpRequest request, 
            HttpServletRequest servletRequest) {
        
        // Check if requesting user is MANAGER
        String requestingUserRole = servletRequest.getHeader("X-User-Role");
        if (!("MANAGER".equals(requestingUserRole))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                new ErrorResponse("Access Denied", "Only Manager users can use this endpoint")
            );
        }
        
        // Delegate to signup method (which will now allow the creation)
        return signup(request, servletRequest);
    }
    
    /**
     * Get all staff users excluding CUSTOMER role
    * Returns only active non-customer staff users
     * Used by Inventory and Suppliers pages for staff selection
     */
    @GetMapping("/staff-users")
    public ResponseEntity<?> getStaffUsers() {
        try {
            List<User> staffUsers = userRepository.findAll().stream()
                    .filter(user -> !UserRole.CUSTOMER.equals(user.getRole()) && user.getIsActive())
                    .map(user -> {
                        User filteredUser = new User();
                        filteredUser.setUserId(user.getUserId());
                        filteredUser.setEmail(user.getEmail());
                        filteredUser.setFullName(user.getFullName());
                        filteredUser.setMobileNumber(user.getMobileNumber());
                        filteredUser.setRole(user.getRole());
                        filteredUser.setTechnicianId(user.getTechnicianId());
                        return filteredUser;
                    })
                    .collect(java.util.stream.Collectors.toList());
            
            return ResponseEntity.ok(staffUsers);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error fetching staff users: " + e.getMessage());
        }
    }
}
