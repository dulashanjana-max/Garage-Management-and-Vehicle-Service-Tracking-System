# Vehicle Creation Troubleshooting Guide

## Issue: Data Not Being Added / Vehicle Not Appearing in List

This guide helps you diagnose why vehicles aren't being created or appearing in the vehicle list.

---

## Quick Diagnosis Steps

### Step 1: Check Browser Console
1. Open your browser (Chrome, Firefox, Edge)
2. Press **F12** or **Ctrl+Shift+I** to open Developer Tools
3. Go to the **Console** tab
4. Try to create a vehicle and **check for error messages**
5. Look for messages starting with:
   - `=== VEHICLE CREATION STARTED ===` (success indicator)
   - `=== VEHICLE CREATION ERROR ===` (error indicator)

### Step 2: Common Error Messages & Solutions

#### Error: "Vehicle registration already exists"
- **Problem**: You're trying to add a vehicle with a registration number that already exists in the database
- **Solution**: 
  - Use a unique registration number (e.g., ABC-123 instead of ABC-122)
  - Check existing vehicles in the list to see what registrations are already used
  - Registration numbers MUST be unique

#### Error: "VIN already exists"
- **Problem**: The VIN (Vehicle Identification Number) you entered already exists
- **Solution**:
  - Leave VIN field empty if unsure
  - Use a unique VIN
  - VIN numbers MUST be unique (if provided)

#### Error: "Failed to connect to backend" or Network Error
- **Problem**: Backend server is not running or not accessible
- **Solution**:
  1. Verify backend is running on `http://localhost:8080`
  2. Check terminal for any error messages
  3. Restart backend if needed
  4. Make sure backend compiled successfully

### Step 3: Check Backend Logs
1. Look at your backend terminal/console
2. Search for messages containing:
   - `Creating vehicle:` (when starting)
   - `Vehicle created successfully with ID:` (on success)
   - `Exception` or `Error` (if something went wrong)

---

## Complete Vehicle Form Checklist

Before submitting, ensure ALL REQUIRED fields are filled:

✅ **Vehicle Registration** (Required) - Unique identifier like "ABC-1234" or "XYZ-789"
✅ **Make** (Required) - Brand name like "Toyota", "Honda", "Ford"
✅ **Model** (Required) - Model name like "Corolla", "Civic", "Focus"  
✅ **Year** (Required) - Valid year between 1900 and current year

❌ Don't leave empty - you'll get validation error

Optional fields (can be left empty):
- Customer: Only select if associating with existing customer
- VIN: Vehicle identification number (must be unique if provided)
- Color: Paint color
- Engine Type: Type of engine
- Fuel Type: Select from dropdown
- Transmission: Manual or Automatic
- Mileage: Current mileage in km/miles

---

## Debugging Flowchart

```
Try to create vehicle
├─ Alert appears?
│  └─ Empty field error
│     └─ Fill in all REQUIRED fields
│     └─ Try again
├─ No alert but not in list?
│  └─ Open browser console (F12)
│  ├─ See "CREATION STARTED"?
│  │  └─ Check for "CREATION ERROR" message
│  │  ├─ Duplicate registration?
│  │  │  └─ Use unique registration
│  │  ├─ Network error?
│  │  │  └─ Check backend is running
│  │  └─ Other error?
│  │     └─ Check error message
│  └─ Nothing in console?
│     └─ Backend not responding
│        └─ Check backend URL
└─ Success alert but still not in list?
   └─ Refresh page manually
   └─ If still missing, backend saved but frontend state issue
      └─ Restart browser or clear cache
```

---

## What Happens When You Create a Vehicle

### Successful Flow:
1. **Form Validation** - All required fields checked
2. **Submit Request** - Data sent to backend via HTTP POST
3. **Backend Receives** - Server logs "Creating vehicle: [registration]"
4. **Database Check** - Verifies registration/VIN not duplicate
5. **DB Save** - Vehicle inserted into database
6. **Response Sent** - Backend returns vehicle with new ID
7. **Frontend Update** - New vehicle appears in list
8. **Success Alert** - "Vehicle created successfully!" message

### Problem Flow:
If any step fails, you'll see an error message at that step.

---

## If Problem Persists

### For Managers/Admins:
1. Check database directly to see if vehicle exists
2. Verify database connection is active
3. Check backend application logs for stack traces
4. Try creating with different registration number

### Browser-Level Debugging:
1. Open Network tab (F12 → Network)
2. Try to create vehicle
3. Look for failed requests (red X)
4. Click on the request to see:
   - Request headers
   - Request body (what your form sent)
   - Response status (200 = success, 400/500 = error)
   - Response body (actual error message)

### Console Debugging:
The enhanced console logging will show:
```
=== VEHICLE CREATION STARTED ===
Form Data Being Submitted: { registration: "...", make: "...", ... }
Making POST request to: http://localhost:8080/api/vehicles
Response received:
  Status Code: 200
  Status Text: OK
  Response Body: {"vehicleId": 5, "vehicleRegistration": "...", ...}
Parsed Response: {...}
Vehicle created successfully!
```

---

## Last Resort: Full Reset

If still having issues:

1. **Clear browser cache**
   - Press Ctrl+Shift+Delete
   - Select "All time"
   - Clear cache

2. **Close and reopen browser**
   - Close all tabs
   - Restart browser
   - Go to http://localhost:3000

3. **Restart backend**
   - Stop backend server
   - Wait 2 seconds
   - Restart backend
   - Wait for "Started" message

4. **Refresh Frontend**
   - Frontend should auto-reload
   - If not, manually refresh (Ctrl+R or F5)

5. **Try again**
   - Create vehicle with new registration
   - Check console for detailed logs

---

## Contact Points

If you're an admin and need to debug directly:
1. Check `ServerApplication` logs for backend startup
2. Check database connection string in `application.properties`
3. Verify MySQL/database is running on the configured port
4. Check firewall isn't blocking port 8080 (backend) or 3000 (frontend)

---

*Last Updated: March 24, 2026*
*Enhanced error logging implemented*
