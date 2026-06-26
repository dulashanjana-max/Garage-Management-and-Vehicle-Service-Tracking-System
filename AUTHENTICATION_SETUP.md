# Authentication System Setup Guide

## Overview

The Garage Management and Vehicle Service Tracking System now includes a complete role-based authentication system with three user roles:

- **MANAGER** - Full CRUD permissions (Create, Read, Update, Delete)
- **MECHANIC** - Read and Update permissions (no Delete)
- **CUSTOMER** - Read-only permissions

## Backend Implementation

### 1. User Entity (`User.java`)
Located: `backend/src/main/java/com/garage/gvsts/entity/User.java`

**Fields:**
- `userId` - Primary key (auto-generated)
- `email` - Unique, used for login
- `password` - User password (plain text for demo, should be hashed in production)
- `fullName` - User's full name
- `role` - Enum: MANAGER, MECHANIC, CUSTOMER
- `technicianId` - Unique ID for MECHANIC role (optional)
- `isActive` - Account active status
- `createdAt` - Account creation timestamp
- `lastLogin` - Last login timestamp

### 2. User Repository (`UserRepository.java`)
Located: `backend/src/main/java/com/garage/gvsts/repository/UserRepository.java`

**Available Methods:**
- `findByEmail(String email)` - Find user by email
- `findByTechnicianId(String technicianId)` - Find user by technician ID
- `existsByEmail(String email)` - Check if email already exists
- `existsByTechnicianId(String technicianId)` - Check if technician ID exists

### 3. Auth Controller (`AuthController.java`)
Located: `backend/src/main/java/com/garage/gvsts/controller/AuthController.java`

**Endpoints:**

#### POST `/api/auth/login`
Login endpoint for existing users.

**Request:**
```json
{
  "email": "manager@demo.com",
  "password": "demo123"
}
```

**Response (Success):**
```json
{
  "userId": 1,
  "email": "manager@demo.com",
  "fullName": "Manager Demo Account",
  "role": "MANAGER",
  "technicianId": null,
  "message": "Login successful"
}
```

#### POST `/api/auth/signup`
Registration endpoint for new users.

**Request (Manager/Customer):**
```json
{
  "email": "newuser@example.com",
  "password": "securePass123",
  "fullName": "John Doe",
  "role": "CUSTOMER"
}
```

**Request (Mechanic - with technicianId):**
```json
{
  "email": "mechanic@example.com",
  "password": "securePass123",
  "fullName": "John Mechanic",
  "role": "MECHANIC",
  "technicianId": "TECH001"
}
```

**Response (Success):**
```json
{
  "userId": 2,
  "email": "newuser@example.com",
  "fullName": "John Doe",
  "role": "CUSTOMER",
  "technicianId": null,
  "message": "Account created successfully"
}
```

### 4. Database Schema Updates (`schema.sql`)
Located: `backend/src/main/resources/schema.sql`

**New users Table:**
```sql
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role ENUM('CUSTOMER', 'MECHANIC', 'MANAGER') DEFAULT 'CUSTOMER',
    technician_id VARCHAR(50) UNIQUE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_technician_id (technician_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Demo Accounts Seeded:**
```sql
INSERT INTO users (email, password, full_name, role, is_active) VALUES
('manager@demo.com', 'demo123', 'Manager Demo Account', 'MANAGER', true),
('mechanic@demo.com', 'demo123', 'John Mechanic', 'MECHANIC', true),
('customer@demo.com', 'demo123', 'Customer Demo', 'CUSTOMER', true);
```

Use these credentials for testing:
- **Manager:** manager@demo.com / demo123
- **Mechanic:** mechanic@demo.com / demo123
- **Customer:** customer@demo.com / demo123

## Frontend Implementation

### 1. Auth Context (`AuthContext.js`)
Located: `frontend/src/context/AuthContext.js`

**Global State Management:**
```javascript
const { user, loading, login, signup, logout, isAuthenticated, isManager, isMechanic, isCustomer } = useAuth();
```

**Methods:**
- `login(email, password)` - Authenticates user and returns user object
- `signup(email, password, fullName, role, technicianId)` - Creates new account
- `logout()` - Clears user session
- `isAuthenticated()` - Returns boolean if user is logged in
- `isManager()` - Returns boolean if user has MANAGER role
- `isMechanic()` - Returns boolean if user has MECHANIC role
- `isCustomer()` - Returns boolean if user has CUSTOMER role

**Storage:**
- User data persisted to `localStorage` as `authUser` for session persistence across page refreshes

### 2. Login Component (`Login.jsx`)
Located: `frontend/src/components/Login.jsx`

**Features:**
- Email/password login form
- Form validation
- Error handling and display
- Loading state during submission
- Role-based navigation redirection:
  - MANAGER → `/service-dashboard`
  - MECHANIC → `/service-dashboard`
  - CUSTOMER → `/`

### 3. Sign Up Component (`SignUp.jsx`)
Located: `frontend/src/components/SignUp.jsx`

**Features:**
- Full registration form
- Email validation (unique check)
- Password validation (min 6 characters)
- Role dropdown (Customer/Mechanic)
- Conditional Technician ID field (only for Mechanic role)
- Form error handling
- Automatic login after successful signup

### 4. Protected Route Component (`ProtectedRoute.jsx`)
Located: `frontend/src/components/ProtectedRoute.jsx`

**Purpose:** Guards routes that require authentication

**Behavior:**
- Shows "Loading..." if auth state is loading
- Redirects to `/login` if user is not authenticated
- Renders protected content if user is authenticated

### 5. App.js Routing
Located: `frontend/src/App.js`

**Route Configuration:**
- **Public Routes:**
  - `/` - Home (shows Navbar + Hero)
  - `/login` - Login page (redirects to home if already authenticated)
  - `/signup` - Sign up page (redirects to home if already authenticated)

- **Protected Routes:**
  - `/vehicles` - Vehicle Management (requires authentication)
  - `/service-dashboard` - Service Dashboard (requires authentication)

- **Fallback:** All other routes redirect to home (`/`)

### 6. Navbar Updates (`Navbar.jsx`)
Located: `frontend/src/components/Navbar.jsx`

**Features:**
- Shows login/signup buttons when user is not authenticated
- Shows user name, role badge, and logout button when user is authenticated
- Conditionally shows Vehicles and Service Dashboard menu items only when logged in
- Logout functionality that clears session and redirects to login

### 7. Authentication Styles (`Auth.css`)
Located: `frontend/src/styles/Auth.css`

**Styling:**
- Beautiful gradient background for auth pages
- Responsive form layout
- Error message styling with red highlights
- Demo credentials section with yellow background
- Form input styling with focus states
- Loading and disabled states for buttons

### 8. Component Permission Updates

#### ServiceDashboard.jsx
- Delete buttons hidden for non-MANAGER users
- Uses `isManager()` from `useAuth()` hook
- Managers can delete job cards, mechanics and customers cannot

#### VehicleManagement.jsx
- "Add New Vehicle" button hidden for non-MANAGER users
- Create/edit form hidden for non-MANAGER users
- Delete buttons on vehicle cards hidden for non-MANAGER users
- Uses `isManager()` from `useAuth()` hook

## User Workflows

### Manager Workflow
1. Navigate to `/login`
2. Enter manager@demo.com / demo123
3. Redirected to `/service-dashboard`
4. Can view vehicles and service jobs
5. Can create, edit, and **delete** service jobs and vehicles
6. Can manage technician assignments
7. View user info and logout button in navbar

### Mechanic Workflow
1. Navigate to `/login`
2. Enter mechanic@demo.com / demo123
3. Redirected to `/service-dashboard`
4. Can view vehicles and service jobs
5. Can create and **edit** service jobs and tasks
6. **Cannot delete** service jobs or vehicles
7. Can update task completion status

### Customer Workflow
1. Navigate to `/signup` or use existing account
2. Select "CUSTOMER" role
3. Redirected to home page
4. Can view public content
5. **Cannot access** vehicle management or service dashboard (redirected to login if attempted)

## Testing Checklist

- [ ] Run backend: `mvn spring-boot:run` (port 8080)
- [ ] Run frontend: `npm start` (port 3000)
- [ ] Test login with manager@demo.com / demo123
- [ ] Verify MANAGER can delete service jobs
- [ ] Test login with mechanic@demo.com / demo123
- [ ] Verify MECHANIC cannot delete service jobs
- [ ] Test signup flow creating new CUSTOMER account
- [ ] Verify logout functionality
- [ ] Test protected route access without authentication (should redirect to login)
- [ ] Verify user info displays in navbar after login
- [ ] Test role-based menu visibility changes

## Security Notes

⚠️ **Important:** This authentication system uses plain-text passwords for demo purposes. For production:

1. **Hash Passwords:** Use BCrypt or argon2 to hash passwords before storing
2. **Use HTTPS:** Always use HTTPS in production
3. **JWT Tokens:** Consider implementing JWT tokens instead of localStorage
4. **CSRF Protection:** Add CSRF token protection
5. **Input Validation:** Validate all inputs on both frontend and backend
6. **Rate Limiting:** Implement rate limiting on auth endpoints
7. **Session Timeout:** Implement automatic logout after inactivity
8. **Secure Cookies:** Use secure, httpOnly cookies for sensitive data

## Environment Configuration

### Backend (application.properties)
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/gvsts_db
spring.datasource.username=root
spring.datasource.password=your_db_password
```

### Frontend (.env or environment)
```
REACT_APP_API_URL=http://localhost:8080
```

## File Structure Summary

```
Backend:
├── src/main/java/com/garage/gvsts/
│   ├── entity/
│   │   └── User.java (NEW)
│   ├── repository/
│   │   └── UserRepository.java (NEW)
│   ├── controller/
│   │   └── AuthController.java (NEW)
│   └── ...

Frontend:
├── src/
│   ├── context/
│   │   └── AuthContext.js (NEW)
│   ├── components/
│   │   ├── Login.jsx (NEW)
│   │   ├── SignUp.jsx (NEW)
│   │   ├── ProtectedRoute.jsx (NEW)
│   │   ├── Navbar.jsx (UPDATED)
│   │   ├── ServiceDashboard.jsx (UPDATED)
│   │   ├── VehicleManagement.jsx (UPDATED)
│   │   └── ...
│   ├── styles/
│   │   ├── Auth.css (NEW)
│   │   ├── Navbar.css (UPDATED)
│   │   └── ...
│   └── App.js (UPDATED)
```

## Next Steps

1. **Password Hashing:** Implement BCrypt password hashing in AuthController
2. **JWT Implementation:** Replace localStorage with JWT tokens
3. **Email Verification:** Add email verification on signup
4. **Password Reset:** Implement forgot password functionality
5. **Two-Factor Authentication:** Add 2FA for additional security
6. **Audit Logging:** Log authentication events for security monitoring
7. **Rate Limiting:** Prevent brute force attacks on login endpoint

---

**Created:** February 2025  
**System:** Garage Management and Vehicle Service Tracking System  
**Version:** 1.0.0 with Role-Based Authentication
