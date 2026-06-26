# Demo Credentials

## Demo Manager Account

**Email:** manager@demo.com  
**Password:** 123456

### Access
Login at: `http://localhost:3000/login`

### Features
- Create and manage technician accounts
- Create and manage reception staff accounts
- Create and manage customer accounts
- View and organize service jobs
- Manage vehicle assignments
- Full system administration access

### System Access Levels (RBAC)

| Role | Email Pattern | Capabilities |
|------|---|---|
| **Manager** | manager@demo.com | Full system access, create all user types |
| **Technician** | tech@demo.com | View assigned service tasks |
| **Reception** | reception@demo.com | Manage customer inquiries, scheduling |
| **Customer** | customer@demo.com | Register vehicles, track service status |

## Test Accounts (Create via Manager Dashboard)

To create additional test accounts:
1. Login with manager@demo.com / password123
2. Navigate to Manager Dashboard
3. Use the tabs to create:
   - **Add Technician** - Create mechanic accounts
   - **Add Reception** - Create reception staff
   - **Add Customer** - Create customer accounts

## Database

The demo account is automatically created on first startup. If needed, reset the database by:
1. Stop the backend server
2. Delete the MySQL database
3. Restart the backend to recreate tables and demo account

