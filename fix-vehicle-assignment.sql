-- This script assigns vehicles to heshan's customer ID
-- First, find heshan's customer ID
SELECT @heshan_customer_id := c.customer_id 
FROM user u 
LEFT JOIN customer c ON u.user_id = c.user_id 
WHERE u.full_name = 'heshan dilanka' LIMIT 1;

-- Show heshan's customer ID
SELECT @heshan_customer_id AS 'Heshan Customer ID';

-- Show all vehicles without customer assignment
SELECT vehicle_id, vehicle_registration, make, model, customer_id 
FROM vehicles 
WHERE customer_id IS NULL OR customer_id = 0;

-- Assign specific vehicles to heshan (replace with actual vehicle IDs if needed)
UPDATE vehicles 
SET customer_id = @heshan_customer_id 
WHERE vehicle_registration IN ('ABC 1235', 'BAJ -2748', 'KN1873', 'CBN4576')
AND customer_id IS NULL;

-- Verify the assignment
SELECT vehicle_id, vehicle_registration, make, model, customer_id 
FROM vehicles 
WHERE vehicle_registration IN ('ABC 1235', 'BAJ -2748', 'KN1873', 'CBN4576');
