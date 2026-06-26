# User Role Filtering Implementation Guide

## Overview
This document describes the user role filtering feature that has been implemented to exclude CUSTOMER users from appearing in staff-facing pages like Inventory and Suppliers.

## Changes Made

### 1. New Backend Endpoint: `/auth/staff-users`

**File**: `backend/src/main/java/com/garage/gvsts/controller/AuthController.java`

**Endpoint Details**:
- **URL**: `GET /api/auth/staff-users`
- **Response**: List of User objects with roles: MANAGER, MECHANIC, RECEPTIONIST (CUSTOMER role excluded)
- **Purpose**: Provides filtered staff users for frontend dropdowns and staff selection in Inventory and Suppliers pages

**Implementation**:
```java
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
```

**Key Features**:
- Filters users with `CUSTOMER` role
- Only includes active users (`isActive == true`)
- Returns only necessary fields (userId, email, fullName, role, technicianId)
- Error handling with appropriate HTTP status codes

### 2. Added Required Imports

**File**: `backend/src/main/java/com/garage/gvsts/controller/AuthController.java`

Added imports:
```java
import java.util.List;
import java.util.stream.Collectors;
```

### 3. Fixed Syntax Error in ServiceJobService

**File**: `backend/src/main/java/com/garage/gvsts/service/ServiceJobService.java`

Fixed missing closing braces in the `formatStatus()` method at the end of the file.

---

## How to Use This Endpoint

### Frontend Usage Example

In any React component (Inventory.jsx, Suppliers.jsx, or any other page):

```javascript
// Fetch staff users excluding customers
const fetchStaffUsers = async () => {
  try {
    const response = await fetch('http://localhost:8080/api/auth/staff-users');
    if (response.ok) {
      const staffUsers = await response.json();
      console.log('Staff users:', staffUsers);
      // Use in dropdown or staff selection component
    }
  } catch (error) {
    console.error('Error fetching staff users:', error);
  }
};
```

### Expected Response
```json
[
  {
    "userId": 1,
    "email": "manager@demo.com",
    "fullName": "Manager User",
    "role": "MANAGER",
    "technicianId": null
  },
  {
    "userId": 2,
    "email": "mechanic@demo.com",
    "fullName": "Mechanic User",
    "role": "MECHANIC",
    "technicianId": "TECH001"
  },
  {
    "userId": 3,
    "email": "receptionist@demo.com",
    "fullName": "Receptionist User",
    "role": "RECEPTIONIST",
    "technicianId": null
  }
]
```

Note: CUSTOMER role users are excluded from this response.

---

## Build Instructions

### Prerequisites
- Maven 3.9.x installed and configured
- Java 17+ JDK
- Maven HOME variable properly set

### Build Steps

1. **Navigate to backend directory**:
   ```powershell
   cd "d:\year2 sem2\itp\Garage-Management-and-Vehicle-Service-Tracking-System\backend"
   ```

2. **Clean and package**:
   ```powershell
   mvn clean package -DskipTests
   ```

3. **Expected Output**:
   ```
   [INFO] BUILD SUCCESS
   [INFO] Total time: X.XXXs
   [INFO] Finished at: YYYY-MM-DDTHH:MM:SS
   ```

4. **Run the application**:
   ```powershell
   java -jar target/gvsts-1.0.0.jar
   ```

### Troubleshooting Build Issues

If Maven build fails:

1. **Clear Maven cache**:
   ```powershell
   rm -r "$env:USERPROFILE\.m2\repository"
   ```

2. **Verify Maven installation**:
   ```powershell
   mvn --version
   ```

3. **If Maven not found**, update PATH in rebuild-jar.bat to point to correct Maven bin directory

---

## Testing the Implementation

### Manual Testing Steps

1. **Start the backend application**
2. **Open a browser or REST client (Postman/Thunder Client)**
3. **Make a GET request**:
   ```
   GET http://localhost:8080/api/auth/staff-users
   ```

4. **Expected results**:
   - HTTP 200 OK
   - JSON array of staff users (CUSTOMER role excluded)
   - Should contain MANAGER, MECHANIC, RECEPTIONIST users only

### Test Scenarios

| Scenario | Expected Result |
|----------|-----------------|
| GET /auth/staff-users with no parameters | Returns all active staff users |
| Customer user account exists in database | Customer does NOT appear in response |
| Inactive staff user exists | Inactive user does NOT appear in response |
| No staff users exist | Returns empty array `[]` |
| Database error occurs | Returns HTTP 500 with error message |

---

## Frontend Integration Examples

### Using in Inventory Component

```javascript
// Add to Inventory.jsx or Suppliers.jsx
const [staffUsers, setStaffUsers] = useState([]);

useEffect(() => {
  const fetchStaffUsers = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/staff-users`);
      if (response.ok) {
        setStaffUsers(await response.json());
      }
    } catch (err) {
      console.error('Error fetching staff users:', err);
    }
  };
  
  fetchStaffUsers();
}, []);

// Use in a dropdown
<select name="assignedStaff">
  <option value="">Select Staff Member</option>
  {staffUsers.map(user => (
    <option key={user.userId} value={user.userId}>
      {user.fullName} ({user.role})
    </option>
  ))}
</select>
```

---

## API Reference

### Endpoint: /auth/staff-users

| Property | Value |
|----------|-------|
| **Method** | GET |
| **URL** | `/api/auth/staff-users` |
| **Authentication** | Not required (public endpoint) |
| **Response Type** | `application/json` |
| **Status Codes** | 200 (Success), 500 (Server Error) |

**Response Schema**:
```json
[
  {
    "userId": number,
    "email": string,
    "fullName": string,
    "role": "MANAGER" | "MECHANIC" | "RECEPTIONIST",
    "technicianId": string | null
  }
]
```

---

## Security Considerations

1. **Public Endpoint**: The `/auth/staff-users` endpoint is publicly accessible. If you want to restrict it to authenticated managers only, add `@AdminOnly` annotation:
   ```java
   @AdminOnly
   @GetMapping("/staff-users")
   ```

2. **Data Exposure**: Only essential user fields are returned (no passwords or sensitive data)

3. **Active Users Only**: Only active staff members are returned, preventing display of disabled accounts

---

## Future Enhancements

potential additions to this feature:

1. **Role-specific filtering**: Add query parameter to filter by specific role
   ```
   GET /api/auth/staff-users?role=MECHANIC
   ```

2. **Pagination**: Add pagination for large staff lists
   ```
   GET /api/auth/staff-users?page=1&size=10
   ```

3. **Search**: Add search functionality by name or email
   ```
   GET /api/auth/staff-users?search=john
   ```

4. **Availability filtering**: Return only available staff members (not on other jobs)
   ```
   GET /api/auth/staff-users?available=true
   ```

---

## Related Files Modified

- `backend/src/main/java/com/garage/gvsts/controller/AuthController.java` - Added endpoint
- `backend/src/main/java/com/garage/gvsts/service/ServiceJobService.java` - Fixed syntax error

---

## Questions or Issues?

If you encounter issues or need to modify this filtering:

1. Check the Maven build output for compilation errors
2. Verify the UserRepository has a `findAll()` method
3. Ensure UserRole enum includes CUSTOMER value
4. Check that User entity has proper getters/setters for returned fields

