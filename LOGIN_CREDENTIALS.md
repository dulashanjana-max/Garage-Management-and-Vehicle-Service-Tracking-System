# Login Credentials & Authentication Fix

## Issue Resolution Summary

**Problem**: Login was failing with "Invalid email or password" error even with correct credentials because the database lacked the default manager account.

**Root Cause**: The `DatabaseInitializer.java` was disabled, preventing automatic account creation on startup.

**Solutions Applied**:
1. ✅ Re-enabled `initializeAdminUser()` in DatabaseInitializer.java
2. ✅ Rebuilt backend with Maven (BUILD SUCCESS)
3. ✅ Manually inserted manager account into MySQL database
4. ✅ Verified account exists and password is correctly hashed with bcrypt
5. ✅ Confirmed password verification passes (authentication will work)

---

## Default Manager Credentials

Use these credentials to log in to the Garage Management System:

```
Email:    manager@garage.local
Password: Manager@123
Role:     MANAGER (System Administrator)
```

**Status**: ✅ Account verified in database
- User ID: 8
- Full Name: System Manager
- Role: MANAGER
- Active: Yes
- Password: Bcrypt hashed and verified

---

## What Was Fixed

### Backend Code Changes

**File**: `backend/src/main/java/com/garage/gvsts/util/DatabaseInitializer.java`

Changed from:
```java
@Override
public void run(String... args) throws Exception {
    // initializeAdminUser(); // Disabled - run manually or drop users table first
    System.out.println("[INIT] Admin initialization disabled...");
}
```

Changed to:
```java
@Override
public void run(String... args) throws Exception {
    initializeAdminUser();
}
```

**Impact**: When the backend starts, it will now automatically create the default manager account if it doesn't exist.

### Database Changes

Manager account was inserted into the `users` table with:
- Bcrypt-hashed password (secure)
- MANAGER role (highest permission level)
- Active status enabled

---

## Testing the Login

1. **Start the Backend** (if not already running):
   ```bash
   cd backend
   mvn spring-boot:run
   ```
   Or use the JAR directly:
   ```bash
   java -jar backend/target/gvsts-1.0.0.jar
   ```

2. **Access Frontend** at `http://localhost:3000`

3. **Click Login** and enter:
   - Email: `manager@garage.local`
   - Password: `Manager@123`

4. **Expected Result**: Login succeeds → Redirected to Manager Dashboard

---

## Manager Dashboard Features

Once logged in as a Manager, you can:
- 🔧 Create Technician accounts (MECHANIC role)
- ☎️ Create Reception accounts (RECEPTION role)
- 👤 Create Customer accounts (CUSTOMER role)
- 📋 View security guidelines
- 🏠 Navigate back to home

---

## Security Notes

1. **Default Password**: The password `Manager@123` is the default. **Change it immediately after first login** for security.

2. **Password Hashing**: All passwords are stored using bcrypt encryption (Spring Security standard).

3. **Role-Based Access Control**: Only Manager accounts can create other user accounts.

4. **Database Security**: Credentials are stored in `backend/src/main/resources/application.properties`:
   - Database: gvsts_db
   - User: root
   - Host: localhost:3306

---

## If Login Still Fails

1. **Verify Backend is Running**:
   ```bash
   curl http://localhost:8080/api/health
   ```
   Should return: `{"status":"UP"}`

2. **Check Database Connection**:
   - MySQL server must be running on localhost:3306
   - Database `gvsts_db` must exist
   - User `root` with password `heshan@1235phd` must have access

3. **Verify Account in Database**:
   ```sql
   SELECT user_id, email, full_name, role, is_active FROM users WHERE email = 'manager@garage.local';
   ```
   Should return one row with MANAGER role and is_active = 1/true

4. **Check Frontend Logs**:
   Open browser DevTools (F12) → Console tab for any error messages

5. **Check Backend Logs**:
   Look for error messages when starting the backend

---

## Account Created Details

- **Created**: March 23, 2026
- **Database**: gvsts_db
- **Table**: users
- **User ID**: 8
- **Email**: manager@garage.local
- **Full Name**: System Manager
- **Role**: MANAGER
- **Password Hash**: Bcrypt encrypted (verified working)
- **Status**: Active and ready for login

---

## Next Steps

1. ✅ Restart the backend (it will now auto-initialize on startup)
2. ✅ Log in with the manager credentials provided above
3. ✅ Navigate to the Manager Dashboard
4. ✅ Create additional user accounts as needed (Technician, Reception, Customer)
5. ⚠️ Change the default manager password after first login

---

**System Ready**: The authentication issue has been resolved. You can now log in successfully!
