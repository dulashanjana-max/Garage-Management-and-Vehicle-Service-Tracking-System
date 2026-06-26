# Database Recovery Guide - User Data Loss

## What Happened
Your database only contains the manager account. Other users (customers, mechanics, reception staff) have been removed.

**Root Cause**: Database was reset or users table was cleared (likely during backend restart or schema updates).

---

## Solution: Restore Your Users Immediately

### Step 1: Login to System
1. Open http://localhost:3000
2. Login with:
   - **Email**: manager@demo.com
   - **Password**: password123

### Step 2: Go to Admin Dashboard
1. After login, click "Admin Dashboard" button
2. You should see tables with options to create users

### Step 3: Re-Create Your Users

**Create Customer User:**
1. Click "Add Customer" or similar button
2. Fill in:
   - Full Name: (your customer name)
   - Email: (unique email, e.g., customer1@demo.com)
   - Password: password123
   - Phone: (any valid phone number)
3. Click Submit
4. Repeat for each customer you need

**Create Mechanic User:**
1. Click "Add Mechanic" or similar button
2. Fill in:
   - Full Name: (mechanic name)
   - Email: (unique email, e.g., mechanic1@demo.com)
   - Password: password123
   - License Number: (any unique identifier)
3. Click Submit

**Create Reception Staff:**
1. Click "Add Reception" or similar button
2. Fill in similar details with RECEPTION role
3. Click Submit

### Step 4: Verify Users Were Created
1. In Admin Dashboard, check the users list
2. Should show: Manager + all newly created users
3. Database query: `SELECT * FROM users;`

---

## How to Prevent Data Loss in Future

### Enable Database Backups
1. Before restarting backend, run:
   ```sql
   -- Backup current users
   SELECT * FROM users INTO OUTFILE 'C:/garage_backup/users_backup.sql';
   ```

2. Keep backups in a safe location

### Best Practices
- ✅ Always backup before major updates
- ✅ Test changes on a development database first
- ✅ Keep git history of schema changes
- ✅ Document any manual database modifications

---

## Current Database State

**Users Table Contents:**
- 1 x Manager account (manager@demo.com)
- 0 x Customer accounts
- 0 x Mechanic accounts  
- 0 x Reception accounts

**Vehicles Table:**
- Status: Likely empty or may have orphaned records if customers were associated

---

## Quick Reference: Admin Dashboard Functions

| Feature | Location | Action |
|---------|----------|--------|
| Create Customer | Admin → Create User → Select "Customer" | Add new customer |
| Create Mechanic | Admin → Create User → Select "Mechanic" | Add new mechanic |
| Create Reception | Admin → Create User → Select "Reception" | Add new reception staff |
| View All Users | Admin → Users Section | See all users and act as filter/search |
| Delete User | Admin → Users Section → Select User | Remove user account |
| Assign Vehicle | VehicleManagement → Select Customer | Link vehicle to customer |

---

## Contact

If users still don't appear after recreation:
1. Check browser console (F12) for errors
2. Check backend logs for database errors
3. Verify MySQL is running
4. Restart both backend and frontend

**Last Updated**: March 24, 2026
