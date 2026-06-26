-- ============================================================================
-- USER DATA BACKUP AND RECOVERY SCRIPT
-- ============================================================================
-- Purpose: Safely backup and restore user data from the garage system
-- Usage: Run before/after major updates or when data loss occurs
-- Database: gvsts_db
-- ============================================================================

-- ============================================================================
-- SECTION 1: BACKUP CURRENT USER DATA
-- ============================================================================
-- Run this BEFORE making major changes or restarting backend

-- Create backup table (only if it doesn't exist)
CREATE TABLE IF NOT EXISTS users_backup AS 
SELECT * FROM users WHERE 1=0; -- Creates empty backup table with same structure

-- Backup current users
INSERT INTO users_backup 
SELECT * FROM users 
WHERE 1=1; -- This backs up all current users

-- Verify backup
SELECT COUNT(*) as 'Users Backed Up' FROM users_backup;

-- ============================================================================
-- SECTION 2: VIEW CURRENT USERS
-- ============================================================================
-- Check what users currently exist

SELECT 
    user_id,
    email,
    full_name,
    role,
    is_active,
    created_at
FROM users
ORDER BY user_id;

-- ============================================================================
-- SECTION 3: VIEW BACKED UP USERS
-- ============================================================================
-- Check what was backed up

SELECT 
    user_id,
    email,
    full_name,
    role,
    is_active,
    created_at
FROM users_backup
ORDER BY user_id;

-- ============================================================================
-- SECTION 4: RESTORE FROM BACKUP (EMERGENCY RECOVERY)
-- ============================================================================
-- WARNING: Only run if current data is lost and you need to restore

-- First, check if backup has data
SELECT COUNT(*) as 'Users in Backup' FROM users_backup;

-- CAREFUL: This will restore backed-up users (commented out for safety)
-- UNCOMMENT ONLY IF YOU NEED EMERGENCY RECOVERY!
/*
DELETE FROM users;
INSERT INTO users 
SELECT * FROM users_backup;

-- Verify restoration
SELECT COUNT(*) as 'Users Restored' FROM users;
*/

-- ============================================================================
-- SECTION 5: COMPARE BACKUP VS CURRENT
-- ============================================================================
-- See what changed since backup

-- Users that exist now but weren't in backup
SELECT 'NEW' as status, u.* FROM users u
LEFT JOIN users_backup ub ON u.user_id = ub.user_id
WHERE ub.user_id IS NULL;

-- Users that were in backup but don't exist now
SELECT 'DELETED' as status, ub.* FROM users_backup ub
LEFT JOIN users u ON u.user_id = ub.user_id
WHERE u.user_id IS NULL;

-- Users with changed data
SELECT 'MODIFIED' as status,
    u.user_id,
    CONCAT('OLD: ', ub.email, ' -> NEW: ', u.email) as email_change,
    CONCAT('OLD: ', ub.full_name, ' -> NEW: ', u.full_name) as name_change,
    CONCAT('OLD: ', ub.role, ' -> NEW: ', u.role) as role_change
FROM users u
JOIN users_backup ub ON u.user_id = ub.user_id
WHERE u.email != ub.email 
   OR u.full_name != ub.full_name 
   OR u.role != ub.role;

-- ============================================================================
-- SECTION 6: SUMMARY STATISTICS
-- ============================================================================

SELECT 
    'Current Users' as Category,
    COUNT(*) as Count,
    SUM(CASE WHEN is_active = TRUE THEN 1 ELSE 0 END) as Active,
    SUM(CASE WHEN is_active = FALSE THEN 1 ELSE 0 END) as Inactive
FROM users

UNION ALL

SELECT 
    'Backed Up Users' as Category,
    COUNT(*) as Count,
    SUM(CASE WHEN is_active = TRUE THEN 1 ELSE 0 END) as Active,
    SUM(CASE WHEN is_active = FALSE THEN 1 ELSE 0 END) as Inactive
FROM users_backup;

-- Users by role (current)
SELECT 
    CONCAT('Current - ', IFNULL(role, 'NULL')) as Category,
    COUNT(*) as Count
FROM users
GROUP BY role
ORDER BY Count DESC;

-- Users by role (backup)
SELECT 
    CONCAT('Backup - ', IFNULL(role, 'NULL')) as Category,
    COUNT(*) as Count
FROM users_backup
GROUP BY role
ORDER BY Count DESC;

-- ============================================================================
-- NOTES
-- ============================================================================
/*
HOW TO USE THIS SCRIPT:

1. BACKUP BEFORE CHANGES:
   - Run Section 1 before restarting backend
   - Verify with Section 2 and 3

2. AFTER DATA LOSS:
   - Check Section 4 to see if backup has data
   - Run emergency restore only if needed
   - Uncomment the DELETE/INSERT lines

3. TROUBLESHOOTING:
   - Use Section 5 to see what changed
   - Use Section 6 to verify restoration

4. REGULAR MAINTENANCE:
   - Run this monthly to backup data
   - Archive backups separately
   - Test restore procedures quarterly

IMPORTANT WARNINGS:
⚠️  Do NOT uncomment Section 4 unless you're sure you need recovery
⚠️  Always verify what you're about to delete before DELETE statements
⚠️  Keep multiple backup copies in different locations
⚠️  Test restores on a non-production database first

MANAGER DEFAULT ACCOUNT:
- Email: manager@demo.com
- Password: password123
- Role: MANAGER
- This account is recreated by DatabaseInitializer on startup if missing
*/
