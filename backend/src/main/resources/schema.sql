-- Garage Management and Vehicle Service Tracking System - Database Schema
-- Created: February 23, 2026
-- For: Theekshana Motors

-- Drop views if they exist (for fresh setup)
DROP VIEW IF EXISTS active_jobs_view;
DROP VIEW IF EXISTS vehicle_service_history_view;
DROP VIEW IF EXISTS technician_workload_view;

-- Drop tables if they exist (for fresh setup)
DROP TABLE IF EXISTS task_checklist;
DROP TABLE IF EXISTS service_history;
DROP TABLE IF EXISTS service_job;
DROP TABLE IF EXISTS vehicle_service;
DROP TABLE IF EXISTS service;
DROP TABLE IF EXISTS vehicle;
DROP TABLE IF EXISTS customer;
DROP TABLE IF EXISTS technician;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS user;

-- Users Table (for authentication and role management)
-- This is the main authentication table for the application
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    mobile_number VARCHAR(20),
    role ENUM('CUSTOMER', 'MECHANIC', 'RECEPTION', 'INVENTORY_MANAGER', 'MANAGER', 'ADMIN') DEFAULT 'CUSTOMER',
    technician_id VARCHAR(50) UNIQUE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_technician_id (technician_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Legacy User Table (deprecated, kept for reference only - not used by new auth system)
-- CREATE TABLE user (
-- Similar structure as before...)

-- Technician Table
CREATE TABLE technician (
    technician_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    license_number VARCHAR(50) UNIQUE,
    specialization VARCHAR(100),
    hourly_rate DECIMAL(10, 2),
    total_hours_worked INT DEFAULT 0,
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL,
    INDEX idx_specialization (specialization),
    INDEX idx_available (is_available)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Customer Table
CREATE TABLE customer (
    customer_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    phone VARCHAR(15) NOT NULL,
    address VARCHAR(255),
    city VARCHAR(100),
    postal_code VARCHAR(10),
    country VARCHAR(100),
    loyalty_points INT DEFAULT 0,
    total_spent DECIMAL(10, 2) DEFAULT 0,
    preferred_contact_method VARCHAR(50),
    is_deleted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL,
    INDEX idx_phone (phone),
    INDEX idx_city (city),
    INDEX idx_is_deleted (is_deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Vehicle Table
CREATE TABLE vehicle (
    vehicle_id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_registration VARCHAR(50) UNIQUE NOT NULL,
    customer_id INT,
    make VARCHAR(50) NOT NULL,
    model VARCHAR(50) NOT NULL,
    year INT NOT NULL,
    vin VARCHAR(50) UNIQUE,
    color VARCHAR(50),
    engine_type VARCHAR(50),
    fuel_type ENUM('PETROL', 'DIESEL', 'HYBRID', 'ELECTRIC', 'LPG') DEFAULT 'PETROL',
    transmission ENUM('MANUAL', 'AUTOMATIC') DEFAULT 'MANUAL',
    mileage INT,
    last_service_date DATE,
    next_service_date DATE,
    handover_person_name VARCHAR(120),
    handover_person_id_card VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customer(customer_id) ON DELETE CASCADE,
    INDEX idx_registration (vehicle_registration),
    INDEX idx_customer (customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Service Table (types of services offered)
CREATE TABLE service (
    service_id INT AUTO_INCREMENT PRIMARY KEY,
    service_name VARCHAR(100) NOT NULL,
    service_code VARCHAR(20) UNIQUE NOT NULL,
    description TEXT,
    estimated_duration INT, -- in minutes
    base_price DECIMAL(10, 2) NOT NULL,
    parts_required TEXT,
    is_available BOOLEAN DEFAULT TRUE,
    category VARCHAR(50), -- e.g., "Maintenance", "Repair", "Inspection"
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_service_code (service_code),
    INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Vehicle Service (services performed on a vehicle)
CREATE TABLE vehicle_service (
    vehicle_service_id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id INT NOT NULL,
    service_id INT NOT NULL,
    service_date DATE NOT NULL,
    mileage_at_service INT,
    notes TEXT,
    cost DECIMAL(10, 2),
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicle(vehicle_id) ON DELETE CASCADE,
    FOREIGN KEY (service_id) REFERENCES service(service_id) ON DELETE RESTRICT,
    INDEX idx_vehicle (vehicle_id),
    INDEX idx_service_date (service_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Service Job (main job card for tracking)
CREATE TABLE service_job (
    job_id INT AUTO_INCREMENT PRIMARY KEY,
    job_code VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    vehicle_id INT NOT NULL,
    customer_id INT,
    technician_id INT,
    status ENUM('OPEN', 'IN_PROGRESS', 'ON_HOLD', 'COMPLETED', 'CANCELLED') DEFAULT 'OPEN',
    priority ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT') DEFAULT 'MEDIUM',
    start_date TIMESTAMP,
    completion_date TIMESTAMP,
    estimated_completion DATE,
    total_hours_spent DECIMAL(10, 2) DEFAULT 0,
    total_cost DECIMAL(10, 2),
    replaced_parts TEXT,
    replace_part_photo_url LONGTEXT,
    removable_spare_parts_photo_url LONGTEXT,
    customer_notes TEXT,
    technician_notes TEXT,
    is_archived BOOLEAN DEFAULT FALSE,
    archived_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicle(vehicle_id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customer(customer_id) ON DELETE SET NULL,
    FOREIGN KEY (technician_id) REFERENCES technician(technician_id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_vehicle (vehicle_id),
    INDEX idx_customer (customer_id),
    INDEX idx_technician (technician_id),
    INDEX idx_archived (is_archived)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Task Checklist (tasks within a job)
CREATE TABLE task_checklist (
    task_id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL,
    task_description VARCHAR(255) NOT NULL,
    task_order INT,
    is_completed BOOLEAN DEFAULT FALSE,
    completed_by INT,
    completed_date TIMESTAMP,
    estimated_duration INT, -- in minutes
    time_spent INT, -- in minutes
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (job_id) REFERENCES service_job(job_id) ON DELETE CASCADE,
    FOREIGN KEY (completed_by) REFERENCES technician(technician_id) ON DELETE SET NULL,
    INDEX idx_job (job_id),
    INDEX idx_completed (is_completed)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Service History (audit log for all service activities)
CREATE TABLE service_history (
    history_id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL,
    action VARCHAR(100) NOT NULL,
    performed_by INT,
    description TEXT,
    previous_status VARCHAR(50),
    new_status VARCHAR(50),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_id) REFERENCES service_job(job_id) ON DELETE CASCADE,
    FOREIGN KEY (performed_by) REFERENCES users(user_id) ON DELETE SET NULL,
    INDEX idx_job (job_id),
    INDEX idx_timestamp (timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bookings Table (Appointment reservations)
CREATE TABLE bookings (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT,
    vehicle_no VARCHAR(50) NOT NULL,
    vehicle_make VARCHAR(50) NOT NULL,
    vehicle_model VARCHAR(50),
    vehicle_type VARCHAR(50),
    vehicle_year VARCHAR(4),
    customer_name VARCHAR(100) NOT NULL,
    contact_whatsapp VARCHAR(20) NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    service_type VARCHAR(100) NOT NULL,
    notes TEXT,
    status ENUM('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW') DEFAULT 'PENDING',
    assigned_technician_id INT,
    cancellation_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    cancelled_at TIMESTAMP NULL,
    FOREIGN KEY (customer_id) REFERENCES customer(customer_id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_technician_id) REFERENCES technician(technician_id) ON DELETE SET NULL,
    INDEX idx_appointment_date (appointment_date),
    INDEX idx_status (status),
    INDEX idx_customer_name (customer_name),
    INDEX idx_vehicle_no (vehicle_no),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================


-- =====================================================
-- VIEWS (for reporting)
-- =====================================================

-- View: Active Jobs with Vehicle and Customer Info
CREATE VIEW active_jobs_view AS
SELECT 
    sj.job_id,
    sj.job_code,
    v.vehicle_registration,
    CONCAT(u.full_name) as customer_name,
    c.phone as customer_phone,
    t.user_id as technician_id,
    tu.full_name as technician_name,
    sj.status,
    sj.priority,
    sj.start_date,
    sj.estimated_completion,
    sj.created_at
FROM service_job sj
JOIN vehicle v ON sj.vehicle_id = v.vehicle_id
JOIN customer c ON v.customer_id = c.customer_id
JOIN users u ON c.user_id = u.user_id
LEFT JOIN technician t ON sj.technician_id = t.technician_id
LEFT JOIN users tu ON t.user_id = tu.user_id
WHERE sj.is_archived = FALSE AND sj.status != 'COMPLETED'
ORDER BY sj.priority DESC, sj.created_at ASC;

-- View: Vehicle Service History
CREATE VIEW vehicle_service_history_view AS
SELECT 
    v.vehicle_registration,
    s.service_name,
    vs.service_date,
    vs.mileage_at_service,
    vs.cost,
    vs.notes
FROM vehicle_service vs
JOIN vehicle v ON vs.vehicle_id = v.vehicle_id
JOIN service s ON vs.service_id = s.service_id
ORDER BY vs.service_date DESC;

-- View: Technician Workload
CREATE VIEW technician_workload_view AS
SELECT 
    t.technician_id,
    tu.full_name as technician_name,
    t.specialization,
    COUNT(sj.job_id) as active_jobs,
    SUM(sj.total_hours_spent) as total_hours_worked,
    COUNT(CASE WHEN sj.status = 'COMPLETED' THEN 1 END) as completed_jobs
FROM technician t
JOIN users tu ON t.user_id = tu.user_id
LEFT JOIN service_job sj ON t.technician_id = sj.technician_id
GROUP BY t.technician_id, tu.full_name, t.specialization;

-- =====================================================
-- INDEXES (for performance optimization)
-- =====================================================

CREATE INDEX idx_customer_email ON users(email);
CREATE INDEX idx_customer_phone ON customer(phone);

-- =====================================================
-- INVENTORY MANAGEMENT TABLES
-- =====================================================

-- Suppliers Table (supplier information)
CREATE TABLE suppliers (
    supplier_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    contact_person VARCHAR(100),
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    address VARCHAR(255),
    city VARCHAR(100),
    postal_code VARCHAR(10),
    country VARCHAR(100),
    category VARCHAR(100),
    payment_terms VARCHAR(50) DEFAULT 'Net 30',
    status ENUM('Active', 'Inactive') DEFAULT 'Active',
    rating DECIMAL(3, 2) DEFAULT 0.00,
    notes TEXT,
    contract_start_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status (status),
    INDEX idx_category (category),
    INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Inventory Items Table (spare parts and supplies)
CREATE TABLE inventory_items (
    item_id INT AUTO_INCREMENT PRIMARY KEY,
    sku VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(100),
    quantity INT DEFAULT 0,
    reorder_level INT DEFAULT 0,
    unit_price DECIMAL(10, 2) DEFAULT 0.00,
    status VARCHAR(50) DEFAULT 'Active',
    description TEXT,
    supplier_id INT,
    location VARCHAR(100),
    last_restocked TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON DELETE SET NULL,
    INDEX idx_sku (sku),
    INDEX idx_category (category),
    INDEX idx_status (status),
    INDEX idx_supplier (supplier_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_vehicle_registration ON vehicle(vehicle_registration);
CREATE INDEX idx_job_status ON service_job(status);
CREATE INDEX idx_job_created ON service_job(created_at);
CREATE INDEX idx_task_completed ON task_checklist(is_completed);
CREATE INDEX idx_history_timestamp ON service_history(timestamp);

-- =====================================================
-- DEMO DATA (Test Accounts)
-- =====================================================

-- Insert demo users for testing
-- Password: password123 (plain text - for testing only, production should use bcrypt)
INSERT INTO users (email, password, full_name, role, is_active) VALUES
('manager@demo.com', 'password123', 'Manager Demo Account', 'MANAGER', true),
('mechanic@demo.com', 'password123', 'John Mechanic', 'MECHANIC', true),
('customer@demo.com', 'password123', 'Customer Demo', 'CUSTOMER', true),
('alex.mechanic@demo.com', 'password123', 'Alex Thompson', 'MECHANIC', true),
('mike.technician@demo.com', 'password123', 'Mike Johnson', 'MECHANIC', true);

-- Insert demo technicians linked to mechanic users
INSERT INTO technician (user_id, license_number, specialization, hourly_rate, is_available) VALUES
(2, 'TECH001', 'Engine Diagnostics', 45.00, true),
(4, 'TECH002', 'Transmission Repair', 50.00, true),
(5, 'TECH003', 'Electrical Systems', 40.00, true);

-- Insert demo customer linked to customer user
INSERT INTO customer (user_id, phone, address, city, postal_code, country) VALUES
(3, '0771234567', '123 Main Street', 'Colombo', '00700', 'Sri Lanka');

-- Insert demo vehicles
INSERT INTO vehicle (vehicle_registration, customer_id, make, model, year, vin, color, engine_type, fuel_type, transmission, mileage, last_service_date, next_service_date, is_active) VALUES
('ABC-1234', 1, 'Toyota', 'Corolla', 2020, 'VIN123456789', 'Silver', '1.6L', 'PETROL', 'AUTOMATIC', 45000, '2025-12-15', '2026-03-15', true),
('XYZ-5678', 1, 'Honda', 'Civic', 2019, 'VIN987654321', 'Black', '1.8L', 'PETROL', 'AUTOMATIC', 62000, '2025-11-20', '2026-02-20', true),
('PQR-9012', 1, 'BMW', '320i', 2021, 'VIN556677889', 'Blue', '2.0L', 'PETROL', 'AUTOMATIC', 28000, '2026-01-10', '2026-04-10', true);

-- Insert demo services
INSERT INTO service (service_name, service_code, description, estimated_duration, base_price, category, is_available) VALUES
('Regular Oil Change', 'SVC001', 'Change engine oil and filter', 30, 2500.00, 'Maintenance', true),
('Tire Rotation', 'SVC002', 'Rotate and balance tires', 45, 3500.00, 'Maintenance', true),
('Brake Inspection', 'SVC003', 'Full brake system inspection', 60, 5000.00, 'Inspection', true),
('Engine Diagnostic', 'SVC004', 'Complete engine diagnostic scan', 90, 7500.00, 'Inspection', true),
('Transmission Fluid Change', 'SVC005', 'Replace transmission fluid', 120, 8500.00, 'Maintenance', true),
('Air Filter Replacement', 'SVC006', 'Replace air conditioning filter', 20, 1500.00, 'Maintenance', true),
('Wheel Alignment', 'SVC007', 'Align wheels to factory specs', 75, 6000.00, 'Maintenance', true);

-- Insert demo vehicle service records
INSERT INTO vehicle_service (vehicle_id, service_id, service_date, mileage_at_service, cost, is_completed) VALUES
(1, 1, '2025-12-15', 44500, 2500.00, true),
(1, 2, '2025-12-15', 44500, 3500.00, true),
(2, 1, '2025-11-20', 61000, 2500.00, true),
(3, 4, '2026-01-10', 28000, 7500.00, true),
(3, 6, '2026-01-10', 28000, 1500.00, true);

-- Insert demo service jobs
INSERT INTO service_job (job_code, vehicle_id, technician_id, status, priority, start_date, estimated_completion, total_cost, customer_notes, technician_notes, is_archived) VALUES
('JOB-2026-001', 1, 1, 'IN_PROGRESS', 'HIGH', NOW(), '2026-03-05', 5000.00, 'Noticed strange noise from engine', 'Engine running hot, checking cooling system', false),
('JOB-2026-002', 2, 2, 'OPEN', 'MEDIUM', NOW(), '2026-03-10', 3500.00, 'Regular service needed', NULL, false),
('JOB-2026-003', 3, 3, 'COMPLETED', 'LOW', '2026-01-10', '2026-01-11', 9000.00, 'Pre-purchase inspection', 'All systems working perfectly', false);

-- Insert demo task checklists
INSERT INTO task_checklist (job_id, task_description, task_order, is_completed, completed_by, estimated_duration, notes) VALUES
(1, 'Check engine oil level', 1, true, 1, 10, 'Oil level normal'),
(1, 'Inspect radiator coolant', 2, true, 1, 15, 'Coolant level low, topped up'),
(1, 'Test engine temperature', 3, false, NULL, 20, 'Still running hot'),
(2, 'Change engine oil and filter', 1, false, NULL, 30, 'Pending'),
(2, 'Rotate and balance tires', 2, false, NULL, 45, 'Pending'),
(3, 'Full system diagnostic', 1, true, 3, 90, 'All checks passed'),
(3, 'Document inspection results', 2, true, 3, 30, 'Report generated');
