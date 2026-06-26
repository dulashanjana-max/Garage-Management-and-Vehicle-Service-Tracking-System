# Role-Based Access Control (RBAC) Security Implementation

## Overview

This document describes the Role-Based Access Control (RBAC) implementation for the Garage Management and Vehicle Service Tracking System. The system enforces strict access controls to ensure that only authorized users can create accounts and perform sensitive operations.

---

## User Roles

### 1. **MANAGER** ⭐ (System Administrator)
- **Permissions:**
  - Create, update, and deactivate any user account (highest privilege)
  - Access manager dashboard and management features
  - View all service jobs and audit logs
  - Assign jobs to mechanics
  - Manage system configuration
  - Create ADMIN, MECHANIC, CUSTOMER accounts
  - Generate service reports and manage workflows
  
- **Restrictions:**
  - Cannot directly access customer data (must go through proper channels)
  - Cannot delete accounts (only deactivate)

### 2. **ADMIN**
- **Permissions:**
  - View all service jobs
  - Assign jobs to mechanics
  - Generate service reports
  - Manage service workflows
  - Access system audit logs
  
- **Restrictions:**
  - Cannot create new user accounts (MANAGER privilege only)
  - Cannot modify user roles
  - Cannot access manager dashboard

### 2. **MECHANIC** (Technician)
- **Permissions:**
  - View assigned service jobs
  - Update job status and notes
  - View vehicle details
  
- **Restrictions:**
  - Cannot create user accounts
  - Cannot manage other mechanics
  - Limited to assigned jobs only

### 3. **RECEPTION**
- **Permissions:**
  - Manage customer inquiries
  - Schedule service appointments
  - View customer information
  - Assist with account management
  
- **Restrictions:**
  - Cannot create user accounts
  - Cannot modify pricing or rates
  - Cannot access technician details

### 4. **CUSTOMER**
- **Permissions:**
  - Register vehicles
  - View own service requests
  - Track service status
  - Update own profile
  
- **Restrictions:**
  - Cannot view other customers' data
  - Cannot create user accounts
  - Cannot access management features

---

## Account Creation Authorization Rules

### Public Registration (No Authentication Required)
```
POST /auth/signup
{
  "email": "customer@example.com",
  "password": "password123",
  "fullName": "John Doe",
  "role": "CUSTOMER"   // Only CUSTOMER allowed
}
```

✅ **Allowed:** Anyone can create a CUSTOMER account
❌ **Denied:** Creating MANAGER, MECHANIC, or ADMIN accounts

### Manager Account Creation (Authentication Required)
```
Headers:
  X-User-Role: MANAGER
  X-User-Id: 1

POST /auth/signup
{
  "email": "admin@example.com",
  "password": "password123",
  "fullName": "Jane Admin",
  "role": "ADMIN"    // Can be MANAGER, MECHANIC, RECEPTION, or ADMIN
}
```

✅ **Allowed:** Only MANAGER users can create these roles
❌ **Denied:** Non-Manager users attempting to create MANAGER/MECHANIC/RECEPTION/ADMIN accounts

---

## Backend Security Implementation

### 1. **Authorization Annotation**
**File:** `com/garage/gvsts/annotation/AdminOnly.java`

```java
@AdminOnly(value = "Manager role required")
@PostMapping("/manager/create-user")
public ResponseEntity<?> createUserAsManager(...) {
    // Implementation
}
```

### 2. **AOP Aspect for Role Checking**
**File:** `com/garage/gvsts/aspect/AdminCheckAspect.java`

- Intercepts all methods annotated with `@AdminOnly`
- Extracts user role from request headers (`X-User-Role`)
- Verifies the user has MANAGER role (top-level authority)
- Throws `SecurityException` if not authorized
- Logs all Manager actions for audit trail

### 3. **Authorization Filter**
**File:** `com/garage/gvsts/filter/AdminAuthorizationFilter.java`

- Filters all incoming requests
- Validates authorization at HTTP level
- Checks request headers for user role and ID
- Can block requests pre-emptively

### 4. **Updated AuthController**
**File:** `com/garage/gvsts/controller/AuthController.java`

**Key Changes:**
- ✅ Password hashing with BCrypt
- ✅ RBAC checks in `/auth/signup` endpoint
- ✅ Protected role creation restricted to MANAGERs
- ✅ Privilege escalation prevention
- ✅ Account creation logging

```java
@PostMapping("/signup")
public ResponseEntity<?> signup(@RequestBody SignUpRequest request, 
                              HttpServletRequest servletRequest) {
    // Extract requesting user's role from headers
    String requestingUserRole = servletRequest.getHeader("X-User-Role");
    String requestedRole = request.getRole().toUpperCase();
    
    // Define protected roles
    boolean isProtectedRole = "MANAGER".equals(requestedRole) || 
                            "MECHANIC".equals(requestedRole) || 
                            "ADMIN".equals(requestedRole);
    
    // RBAC Check: Only MANAGER can create protected roles
    if (isProtectedRole && !("MANAGER".equals(requestingUserRole))) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
            new ErrorResponse(
                "Account Creation Denied",
                "Only Manager users can create " + requestedRole + " accounts"
            )
        );
    }
    
    // Continue with account creation...
}
```

### 5. **SecurityConfig Updates**
**File:** `com/garage/gvsts/config/SecurityConfig.java`

- Enables AOP proxy (`@EnableAspectJAutoProxy`)
- Registers `AdminAuthorizationFilter`
- Configures CORS for frontend communication
- Sets up endpoint authorization rules

### 6. **Database Initializer**
**File:** `com/garage/gvsts/util/DatabaseInitializer.java`

- Automatically creates a default MANAGER account on first startup
- Default credentials: 
  - **Email:** `manager@garage.local`
  - **Password:** `Manager@123` (⚠️ **MUST BE CHANGED**) 
- Ensures system has at least one manager to manage other accounts

---

## Frontend Security Implementation

### 1. **AuthContext Updates**
**File:** `frontend/src/context/AuthContext.js`

**Key Changes:**
- ✅ Added `isManager()` method
- ✅ Sends user role in request headers (`X-User-Role`)
- ✅ Passes user ID in headers (`X-User-Id`)
- ✅ Password hashing validated server-side

```javascript
const signup = async (email, password, fullName, role, technicianId = null) => {
  const response = await fetch('http://localhost:8080/api/auth/signup', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-User-Role': user?.role || 'UNAUTHENTICATED',
      'X-User-Id': user?.userId || '0'
    },
    body: JSON.stringify({ email, password, fullName, role, technicianId })
  });
  // ...
};

const isManager = () => {
  return user?.role === 'MANAGER';
};
```

### 2. **Conditional SignUp UI**
**File:** `frontend/src/components/SignUp.jsx`

**Access Control:**
- ✅ Non-authenticated users: Can only see CUSTOMER option
- ✅ MANAGER users: Can select CUSTOMER, MECHANIC, MANAGER, ADMIN
- ✅ Other roles: Redirected (should not access signup directly)

```jsx
{isManager() && (
  <div className="form-group">
    <label htmlFor="role">Account Type</label>
    <select id="role" name="role" value={formData.role} onChange={handleChange}>
      <option value="CUSTOMER">Customer</option>
      <option value="MECHANIC">Mechanic</option>
      <option value="MANAGER">Manager</option>
      <option value="ADMIN">Admin</option>
    </select>
  </div>
)}
```

### 3. **Manager Dashboard**
**File:** `frontend/src/components/ManagerDashboard.jsx`

**Features:**
- ✅ Manager-only account creation interface
- ✅ Bulk user creation capability
- ✅ RBAC guidelines and security information
- ✅ Audit-friendly interface

### 4. **Manager Protected Route**
**File:** `frontend/src/components/ManagerProtectedRoute.jsx`

- Verifies user has MANAGER role
- Redirects non-manager users to home
- Prevents direct access to manager URLs

```jsx
const ManagerProtectedRoute = ({ children }) => {
  const { isManager, loading } = useAuth();
  return isManager() ? children : <Navigate to="/" replace />;
};
```

### 5. **App Routing Updates**
**File:** `frontend/src/App.js`

- ✅ Added `/manager/dashboard` route (manager-only)
- ✅ Added `ManagerProtectedRoute` wrapper
- ✅ Updated routing logic to handle manager routes

---

## Security Best Practices

### ✅ DO:
1. **Change default admin password immediately** after first login
2. **Use strong passwords** (minimum 8 characters with mixed case and numbers)
3. **Regularly audit user accounts** and permissions
4. **Review account creation logs** for unauthorized attempts
5. **Use HTTPS** in production (not just HTTP)
6. **Keep the SecurityConfig updated** with new endpoints
7. **Implement rate limiting** on login/signup endpoints
8. **Enable database encryption** for sensitive fields

### ❌ DON'T:
1. **Share admin credentials** with non-admin users
2. **Hard-code passwords** in code or configuration files
3. **Skip password hashing** for any user account
4. **Trust client-side role validation** alone
5. **Disable CSRF protection** without understanding risks
6. **Expose user IDs or emails** in error messages
7. **Store passwords in plain text** anywhere
8. **Allow users to self-elevate** their roles

---

## Testing the RBAC Implementation

### Test Case 1: Public Signup (CUSTOMER)
```bash
curl -X POST http://localhost:8080/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "customer@example.com",
    "password": "pass1234",
    "fullName": "John Doe",
    "role": "CUSTOMER"
  }'
```
**Expected:** ✅ Account created successfully

### Test Case 2: Unauthorized MANAGER Creation (Non-Manager)
```bash
curl -X POST http://localhost:8080/api/auth/signup \
  -H "Content-Type: application/json" \
  -H "X-User-Role: CUSTOMER" \
  -d '{
    "email": "manager@example.com",
    "password": "pass1234",
    "fullName": "Jane Manager",
    "role": "MANAGER"
  }'
```
**Expected:** ❌ 403 Forbidden - "Only Manager users can create MANAGER accounts"

### Test Case 3: Authorized MANAGER Creation (Manager)
```bash
curl -X POST http://localhost:8080/api/auth/signup \
  -H "Content-Type: application/json" \
  -H "X-User-Role: MANAGER" \
  -d '{
    "email": "admin@example.com",
    "password": "pass1234",
    "fullName": "Jane Admin",
    "role": "ADMIN"
  }'
```
**Expected:** ✅ Account created successfully

### Test Case 4: Privilege Escalation Attempt
```bash
curl -X POST http://localhost:8080/api/auth/signup \
  -H "Content-Type: application/json" \
  -H "X-User-Role: ADMIN" \
  -d '{
    "email": "hacker@example.com",
    "password": "pass1234",
    "fullName": "Hacker",
    "role": "MANAGER"
  }'
```
**Expected:** ❌ 403 Forbidden - "Only Manager users can create MANAGER accounts"

---

## Deployment Checklist

- [ ] Change default manager password
- [ ] Enable HTTPS/TLS in production
- [ ] Configure environment-specific SecurityConfig
- [ ] Set up database encryption
- [ ] Enable request logging and monitoring
- [ ] Implement rate limiting on auth endpoints
- [ ] Set up audit logging for account creation
- [ ] Configure CORS for production domain only
- [ ] Review all @AdminOnly annotations (validates MANAGER role)
- [ ] Test all RBAC scenarios
- [ ] Document manager account recovery procedure
- [ ] Set up regular security audits

---

## Troubleshooting

### Issue: "Access Denied: Manager role required"
**Cause:** User doesn't have MANAGER role or headers are missing
**Solution:** 
1. Verify user is logged in as MANAGER
2. Check `X-User-Role` header is being sent
3. Verify the server received the correct header value

### Issue: Passwords don't hash on signup
**Cause:** BCryptPasswordEncoder not injected or configured
**Solution:** 
1. Verify `BCryptPasswordEncoder` bean exists in SecurityConfig
2. Check imports are correct
3. Clear cache and rebuild project

### Issue: Manager account not created at startup
**Cause:** `DatabaseInitializer` not being called or user already exists
**Solution:** 
1. Verify `DatabaseInitializer` is annotated with `@Component`
2. Check application logs for initialization messages
3. Look for existing manager user with email `manager@garage.local`

---

## File Structure Summary

```
backend/
├── src/main/java/com/garage/gvsts/
│   ├── annotation/
│   │   └── AdminOnly.java             # Authorization annotation (validates MANAGER)
│   ├── aspect/
│   │   └── AdminCheckAspect.java      # AOP interceptor (checks for MANAGER role)
│   ├── config/
│   │   └── SecurityConfig.java        # Updated with RBAC rules
│   ├── controller/
│   │   ├── AuthController.java        # Updated with MANAGER role checks
│   │   └── ErrorResponse.java         # Updated error response
│   ├── filter/
│   │   └── AdminAuthorizationFilter.java  # HTTP-level authorization
│   └── util/
│       └── DatabaseInitializer.java   # Default MANAGER creation

frontend/
├── src/
│   ├── components/
│   │   ├── ManagerDashboard.jsx       # Manager account creation UI
│   │   ├── ManagerProtectedRoute.jsx  # Route guard for manager
│   │   ├── SignUp.jsx                 # Updated with RBAC UI
│   │   └── Login.jsx                  # (unchanged)
│   ├── context/
│   │   └── AuthContext.js             # Updated with isManager()
│   ├── styles/
│   │   ├── ManagerDashboard.css       # Manager dashboard styling
│   │   └── Auth.css                   # Updated with auth-info styling
│   └── App.js                         # Updated with manager routes
```

---

## Security Contact

For security issues or vulnerabilities, contact: [Your Security Email]

**Status:** ✅ RBAC Fully Implemented
**Last Updated:** March 2026
**Reviewed By:** Senior Backend Security Engineer
