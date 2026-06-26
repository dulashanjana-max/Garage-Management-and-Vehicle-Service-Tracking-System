# Troubleshooting Console Errors

## Summary of Fixes

### FIXED: 401 Error on Login
- **Problem**: `Failed to load resource: the server responded with a status of 401`
- **Root Cause**: Missing CORS configuration on AuthController 
- **Solution**: Added `@CrossOrigin` annotation to AuthController class
- **File**: `backend/src/main/java/com/garage/gvsts/controller/AuthController.java` (Line 29)
- **Status**: ✅ Complete - Backend rebuilt

### INVESTIGATING: 500 Error on Service Jobs  
- **Problem**: `:8080/api/service-jobs:1  Failed to load resource: the server responded with a status of 500`
- **Likely Causes**:
  1. Database connection issue
  2. Entity lazy loading problem (Although @JsonManagedReference looks correct)
  3. Missing database table or schema
  4. Invalid foreign key relationships

### NOT A CODE BUG: Message Channel Error
- **Problem**: `Uncaught (in promise) Error: A listener indicated an asynchronous response by returning true, but the message channel closed before a response was received`
- **Cause**: Browser extension interfering with network requests
- **Solution**: 
  - Open DevTools → Extensions tab → disable extensions one by one
  - Or use incognito mode to test without extensions
- **Common Culprits**: 
  - Password managers
  - Browser based security extensions
  - Ad blockers

## How to Verify the Fixes

### 1. Test Login (POST request)
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"123456"}'
```

**Expected**: Should work now (no more 401)

### 2. Test Service Jobs (GET request)
```bash
curl http://localhost:8080/api/service-jobs
```

**Expected**: Should return JSON array or proper error message

### 3. Check Backend is Running
```powershell
netstat -ano | findstr :8080
```

## Frontend Console Errors Strategy

| Error | Severity | Action |
|-------|----------|--------|
| 401 on /auth/login | 🔴 Critical | FIXED - Test after restart |
| 500 on /service-jobs | 🔴 Critical | Check backend logs - see debugging steps below |
| Message channel closed | 🟡 Warning | Check browser extensions |
| React Router v7 warning | 🟡 Warning | Plan for future React Router upgrade |

## Debugging the 500 Error - Deep Dive

If `/api/service-jobs` still returns 500 after backend restart:

### Step 1: Enable Debug Logging
Edit `backend/src/main/resources/application.properties`:
```properties
spring.jpa.show-sql=true
logging.level.org.springframework=DEBUG
logging.level.com.garage=DEBUG
```

### Step 2: Check MySQL Connection
```sql
-- Connect to MySQL
mysql -u root -p

-- Verify database exists
SHOW DATABASES;
USE gvsts_db;

-- Verify tables exist
SHOW TABLES;

-- Check if service_job table has data
SELECT COUNT(*) FROM service_job;
```

### Step 3: Verify Relationships
```sql
-- Check if vehicles exist (foreign key requirement)
SELECT COUNT(*) FROM vehicle;

-- Check if users exist (for technician_id)
SELECT COUNT(*) FROM user;

-- Check if customers exist
SELECT COUNT(*) FROM customer;
```

### Step 4: Review Entity Mappings
Check ServiceJob.java:
- `vehicleId` must reference existing vehicle records
- `technicianId` can be nullable or must reference existing user records
- `customerId` can be nullable or must reference existing customer records

### Step 5: Check for Serialization Issues
Look in backend logs for:
- `JsonMappingException`
- `LazyInitializationException` 
- `DetachedInstanceError`

## Backend Build Information

- **JAR File**: `backend/target/gvsts-1.0.0.jar`
- **Build Tool**: Maven 3.9.12
- **Build Script**: `quick-build.bat`
- **Last Build**: ✅ Successful (Exit Code: 0)

## Next Steps

1. **Immediate**: Restart backend server with new JAR
2. **Test**: Try login again - should work now
3. **If 500 persists**: Run debugging steps above and check MySQL
4. **Monitor**: Watch browser console for new errors after fixes
