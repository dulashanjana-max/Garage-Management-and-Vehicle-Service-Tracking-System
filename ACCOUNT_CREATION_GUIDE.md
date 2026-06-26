# Account Creation Guide - Technicians & Receptions

## Quick Start

The account creation functionality for Technicians and Reception staff is located in the **Manager Dashboard**.

### Access Steps

1. **Log in as Manager**
   - Email: `manager@garage.local`
   - Password: `Manager@123`

2. **Navigate to Manager Dashboard**
   - Option A: Click "Manager Dashboard" in the navbar (visible to managers only)
   - Option B: Go directly to: `http://localhost:3000/manager/dashboard`

3. **Use the Sidebar Navigation**
   - 🔧 **Add Technician** - Create MECHANIC accounts
   - ☎️ **Add Reception** - Create RECEPTION accounts
   - 👤 **Add Customer** - Create CUSTOMER accounts
   - 📋 **Security Guidelines** - View system rules

---

## File Locations

### Frontend Components

| Component | File | Purpose |
|-----------|------|---------|
| Manager Dashboard | `frontend/src/components/AdminDashboard.jsx` | Main dashboard with account creation forms |
| Navbar | `frontend/src/components/Navbar.jsx` | Navigation menu with Manager Dashboard link |
| Route Protection | `frontend/src/components/AdminProtectedRoute.jsx` | Ensures only managers can access |
| Authentication | `frontend/src/context/AuthContext.js` | Manages login and user state |

### Backend Components

| Component | File | Purpose |
|-----------|------|---------|
| Auth Controller | `backend/src/main/java/com/garage/gvsts/controller/AuthController.java` | Login and signup endpoints |
| Admin Check Aspect | `backend/src/main/java/com/garage/gvsts/config/AdminCheckAspect.java` | AOP authorization validation |
| User Entity | `backend/src/main/java/com/garage/gvsts/entity/User.java` | User data model |
| User Repository | `backend/src/main/java/com/garage/gvsts/repository/UserRepository.java` | Database queries |

---

## Creating a Technician Account

### Location
**Frontend**: [AdminDashboard.jsx - Lines 168-243](frontend/src/components/AdminDashboard.jsx#L168-L243)

### Form Fields
1. **Full Name** (required)
   - Example: "John Smith"
   
2. **Email Address** (required, unique)
   - Example: "john.smith@garage.local"
   
3. **Password** (required, minimum 6 characters)
   - Example: "SecurePass123"
   
4. **Technician ID** (required, unique)
   - Example: "TECH001", "TECH_JS_2026"
   - This is a unique identifier for the mechanic

### Process Flow
```
Manager fills form → Clicks "Create Technician" 
→ Frontend validates inputs 
→ Calls /api/auth/signup with role='MECHANIC'
→ Backend validates Manager authorization 
→ Creates MECHANIC account in database
→ Returns success message
```

### Database Result
- Role: `MECHANIC`
- Technician ID: Stored for reference and vehicle assignment
- Status: Active, ready to log in

---

## Creating a Reception Account

### Location
**Frontend**: [AdminDashboard.jsx - Lines 250-340](frontend/src/components/AdminDashboard.jsx#L250-L340)

### Form Fields
1. **Full Name** (required)
   - Example: "Sarah Johnson"
   
2. **Email Address** (required, unique)
   - Example: "sarah.johnson@garage.local"
   
3. **Password** (required, minimum 6 characters)
   - Example: "SecurePass456"

### Process Flow
```
Manager fills form → Clicks "Create Reception"
→ Frontend validates inputs
→ Calls /api/auth/signup with role='RECEPTION'
→ Backend validates Manager authorization
→ Creates RECEPTION account in database
→ Returns success message
```

### Database Result
- Role: `RECEPTION`
- Status: Active, ready to log in
- Can manage customer inquiries and scheduling

---

## Backend Authorization

### Protected Endpoints
- **Endpoint**: `POST /api/auth/signup`
- **Method**: EmailAddress, Password, FullName, Role, (optional) TechnicianId
- **Required Headers**:
  - `X-User-Role`: The manager's role from AuthContext
  - `X-User-Id`: The manager's user ID from AuthContext

### Authorization Rules
```java
// Only MANAGER users can create:
- MECHANIC accounts (Technicians)
- RECEPTION accounts
- CUSTOMER accounts
- ADMIN accounts

// Non-manager attempts result in:
HTTP 403 Forbidden
"Only MANAGER users can create accounts"
```

### Implementation
- **AOP Aspect**: `AdminCheckAspect.java` intercepts method calls
- **Annotation**: `@AdminOnly` marks protected methods
- **Filter**: `AdminAuthorizationFilter` validates headers

---

## UI Components

### Sidebar Navigation Structure
```
Account Creation
├── 🔧 Add Technician (create-technician tab)
├── ☎️ Add Reception (create-reception tab)
└── 👤 Add Customer (create-customer tab)

Other
├── 📋 Security Guidelines (guidelines tab)
└── 🏠 Back to Home (navigate to home)
```

### Form Styling
- **CSS File**: `frontend/src/styles/AdminDashboard.css`
- **Layout**: CSS Grid with sidebar navigation
- **Responsive**: Mobile-friendly design
- **States**: Loading, Error, Success messages

---

## Error Handling

### Common Errors & Solutions

| Error | Cause | Solution |
|-------|-------|----------|
| "Email already exists" | Email is not unique | Use a different email address |
| "Password too short" | Less than 6 characters | Use 6+ character password |
| "Technician ID already exists" | Technician ID not unique | Use a different Technician ID |
| "Only MANAGER users can create accounts" | Non-manager user logged in | Log in as manager |
| "401 Unauthorized" | Invalid backend authorization | Check X-User-Role header |

---

## Database Schema

### Users Table
```sql
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL (bcrypt hashed),
    full_name VARCHAR(100) NOT NULL,
    role ENUM('CUSTOMER', 'MECHANIC', 'RECEPTION', 'MANAGER', 'ADMIN'),
    technician_id VARCHAR(50) UNIQUE (for MECHANIC only),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL
);
```

---

## Testing the Feature

### Manual Testing Checklist

- [ ] Log in with manager credentials
- [ ] Verify "Manager Dashboard" appears in navbar
- [ ] Click "Manager Dashboard" → Dashboard loads
- [ ] Click "Add Technician" button → Form appears
- [ ] Fill technician form → Submit → Success message
- [ ] Verify technician appears in database
- [ ] Click "Add Reception" button → Form appears
- [ ] Fill reception form → Submit → Success message
- [ ] Verify reception appears in database
- [ ] Log out and log in as new technician
- [ ] Verify technician can access /service-dashboard

### API Testing
```bash
# Create Technician
curl -X POST http://localhost:8080/api/auth/signup \
  -H "Content-Type: application/json" \
  -H "X-User-Role: MANAGER" \
  -H "X-User-Id: 8" \
  -d '{
    "email": "tech@test.com",
    "password": "password123",
    "fullName": "Test Technician",
    "role": "MECHANIC",
    "technicianId": "TECH_TEST_001"
  }'

# Create Reception
curl -X POST http://localhost:8080/api/auth/signup \
  -H "Content-Type: application/json" \
  -H "X-User-Role: MANAGER" \
  -H "X-User-Id: 8" \
  -d '{
    "email": "reception@test.com",
    "password": "password123",
    "fullName": "Test Reception",
    "role": "RECEPTION"
  }'
```

---

## Security Considerations

1. **Password Hashing**: All passwords are bcrypt-hashed (Spring Security standard)
2. **Role-Based Access**: Only managers can create accounts
3. **Authorization Validation**: Multi-layer (Frontend + AOP + Controller)
4. **Unique Constraints**: Email and Technician ID are unique in database
5. **Input Validation**: All fields validated (email format, password length, etc.)

---

## Related Documents

- [LOGIN_CREDENTIALS.md](./LOGIN_CREDENTIALS.md) - Manager login credentials
- [RBAC_SECURITY.md](./docs/RBAC_SECURITY.md) - Role-based access control details
- [Authentication setup guide](./AUTHENTICATION_SETUP.md) - Full authentication setup

---

**System Status**: ✅ Fully implemented and ready to use.

For managers: Log in with `manager@garage.local / Manager@123` and navigate to Manager Dashboard to create Technician and Reception accounts.
