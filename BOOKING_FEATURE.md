# Appointment Booking Feature

## Overview

The Appointment Booking feature allows customers to schedule vehicle service appointments directly from the homepage. The system provides a three-step booking process with date/time selection, vehicle information, and service type selection.

## Features

✅ **Online Appointment Booking** - Customers can book appointments 24/7
✅ **Multi-step Form** - Intuitive 3-step booking process
✅ **Real-time Availability** - Shows available time slots based on existing bookings
✅ **Vehicle Information** - Captures complete vehicle details
✅ **Service Selection** - Multiple service categories and types
✅ **Booking Management** - View, modify, and cancel appointments
✅ **Admin Dashboard** - Manage and track all bookings
✅ **Mobile Responsive** - Works seamlessly on all devices

## User Interface

### Booking Modal - Step 1: Vehicle & Contact Details
- Vehicle Registration Number (e.g., ABC-1234)
- Vehicle Make (Dropdown with popular brands)
- Vehicle Model (Text input)
- Vehicle Type (SUV, Sedan, Hatchback, etc.)
- Vehicle Year
- Customer Name
- WhatsApp Contact Number

### Booking Modal - Step 2: Choose Date & Time
- Interactive Calendar for date selection
- Time slot picker (30-minute intervals)
- Operating Hours: 9 AM - 6 PM
- Real-time slot availability check
- Visual feedback for selected date/time

### Booking Modal - Step 3: Service Selection
- Service Categories tabs
- Available Service Types:
  - Full Service
  - Service (Oil change only)
  - Tune up
  - Engine Scan
  - Electrical Work
  - Detailing
  - Brake Service
  - Battery Service
- Additional Notes field
- Booking Summary review

## Frontend Implementation

### Components

**[BookingModal.jsx](../frontend/src/components/BookingModal.jsx)**
- Multi-step form component
- State management for form data
- Form validation and submission
- Error and success message handling
- Responsive design with Flexbox

**Related Files:**
- `[BookingModal.css](../frontend/src/styles/BookingModal.css)` - Complete styling with animations
- `[Hero.jsx](../frontend/src/components/Hero.jsx)` - Updated to include booking modal
- `[Hero.css](../frontend/src/styles/Hero.css)` - Button styling already included

### API Integration

**[bookingService.js](../frontend/src/services/bookingService.js)**

Service methods available:
```javascript
bookingService.createBooking(bookingData)      // Create new booking
bookingService.getAvailableSlots(date)         // Get slots for date
bookingService.getCustomerBookings(customerId) // Customer's bookings
bookingService.getBooking(bookingId)           // Get specific booking
bookingService.updateBooking(bookingId, data)  // Update booking
bookingService.cancelBooking(bookingId)        // Cancel booking
```

## Backend Implementation

### Database Schema

**Table: `bookings`**
```sql
- booking_id (Primary Key)
- customer_id (Foreign Key, nullable)
- vehicle_no (Required, e.g., ABC-1234)
- vehicle_make (Required)
- vehicle_model (Optional)
- vehicle_type (e.g., SUV, Sedan)
- vehicle_year (4-digit year)
- customer_name (Required)
- contact_whatsapp (Required, phone number)
- appointment_date (DATE, Required)
- appointment_time (TIME, Required)
- service_type (VARCHAR, Required)
- notes (TEXT, Optional)
- status (ENUM: PENDING, CONFIRMED, COMPLETED, CANCELLED, NO_SHOW)
- assigned_technician_id (Foreign Key, nullable)
- created_at, updated_at, cancelled_at (Timestamps)
```

**Indexes:**
- appointment_date (for quick date-based queries)
- status (for filtering by status)
- customer_name (for searching)
- vehicle_no (for vehicle history)
- created_at (for sorting and reporting)

### Controllers & Services

**[BookingController.java](../backend/src/main/java/com/garage/gvsts/controller/BookingController.java)**

Endpoints:
```
POST   /api/bookings/create                      - Create booking
GET    /api/bookings/available-slots?date=YYYY-MM-DD - Get available slots
GET    /api/bookings                             - Get all bookings (admin)
GET    /api/bookings/{bookingId}                 - Get specific booking
GET    /api/bookings/customer/{customerId}      - Get customer's bookings
GET    /api/bookings/range?start=&end=          - Get bookings by date range
PUT    /api/bookings/{bookingId}                 - Update booking
PUT    /api/bookings/{bookingId}/cancel          - Cancel booking
```

**[BookingService.java](../backend/src/main/java/com/garage/gvsts/service/BookingService.java)**

Key Methods:
- `createBooking(Map<String, Object>)` - Validates and creates booking
- `getAvailableSlots(LocalDate)` - Returns available time slots (9 AM - 6 PM, 30-min intervals)
- `isSlotAvailable(LocalDate, LocalTime)` - Checks slot availability
- `updateBooking(String, Map)` - Updates booking details
- `cancelBooking(String)` - Cancels and records cancellation time
- `getBookingStats()` - Returns booking statistics

**[BookingRepository.java](../backend/src/main/java/com/garage/gvsts/repository/BookingRepository.java)**

Query Methods:
- `findByCustomerId(Long)` - Get customer's bookings
- `findByAppointmentDate(LocalDate)` - Find bookings for a date
- `findByStatus(BookingStatus)` - Filter by status
- `findByAppointmentDateBetween(LocalDate, LocalDate)` - Date range search
- `findPendingBookings()` - Get pending bookings
- `countBookingsByDateAndTime(LocalDate, LocalTime)` - Check slot capacity

**[Booking.java](../backend/src/main/java/com/garage/gvsts/entity/Booking.java)**

Entity class with:
- JPA annotations for persistence
- Automatic timestamp management (createdAt, updatedAt)
- Nested BookingStatus enum (PENDING, CONFIRMED, COMPLETED, CANCELLED, NO_SHOW)
- Relationships to User and Technician entities

## Operating Hours & Availability

**Default Operating Hours:**
- Opening Time: 9:00 AM
- Closing Time: 6:00 PM
- Time Slot Duration: 30 minutes
- Maximum Bookings per Slot: 2 (customizable)

**Available Time Slots:**
9:00 AM, 9:30 AM, 10:00 AM, 10:30 AM, 11:00 AM, 11:30 AM, 12:00 PM, 12:30 PM, 1:00 PM, 1:30 PM, 2:00 PM, 2:30 PM, 3:00 PM, 3:30 PM, 4:00 PM, 4:30 PM, 5:00 PM, 5:30 PM, 6:00 PM

## Validation & Error Handling

### Frontend Validation
- All required fields must be filled
- Phone number format validation
- Date must not be in the past
- Time must be within operating hours
- At least one service must be selected

### Backend Validation
- Duplicate slot checking (max 2 bookings per slot)
- Date/Time format parsing with multiple format support
- Customer existence verification
- Slot availability validation before saving

### Error Messages
- "Please fill in all required fields"
- "Invalid date format"
- "Invalid time format"
- "The selected time slot is not available"
- "Booking not found"
- "Invalid customer ID"

## Data Flow

### Booking Creation Flow
```
1. User clicks "Book an Appointment" on homepage
   ↓
2. BookingModal opens with Step 1 (Vehicle Details)
   ↓
3. User fills vehicle and contact information
   ↓
4. Clicks "Next" → Step 2 (Date & Time)
   ↓
5. User selects date from calendar
   ↓
6. System fetches available slots for selected date
   ↓
7. User selects time slot
   ↓
8. Clicks "Next" → Step 3 (Service Selection)
   ↓
9. User selects service type and adds notes
   ↓
10. Reviews booking summary
    ↓
11. Clicks "Confirm Booking" → Submits to backend
    ↓
12. Backend validates and creates booking
    ↓
13. Frontend shows success message
    ↓
14. Modal closes after 2 seconds
    ↓
15. Booking confirmation email/SMS sent (future feature)
```

## Customization Guide

### Change Operating Hours
In `BookingService.java`:
```java
private static final LocalTime OPENING_TIME = LocalTime.of(9, 0);  // Change to desired hour
private static final LocalTime CLOSING_TIME = LocalTime.of(18, 0); // Change to desired hour
```

### Change Time Slot Duration
In `BookingService.java`:
```java
private static final int SLOT_DURATION = 30; // Change to 15, 45, 60, etc.
```

### Change Maximum Bookings Per Slot
In `BookingService.java`:
```java
return bookingCount < 2; // Change 2 to desired number
```

### Add More Service Types
Update in `BookingModal.jsx`:
```javascript
const services = [
  'Full Service',
  'Service (Oil change only)',
  'Tune up',
  'Engine Scan',
  'Electrical Work',
  // Add new services here
];
```

### Change Styling
Edit `BookingModal.css` for colors, fonts, spacing, etc.

## Testing

### Frontend Testing Checklist
- [ ] Modal opens when "Book an Appointment" button clicked
- [ ] Can navigate through all 3 steps
- [ ] Form validation prevents empty submissions
- [ ] Date picker shows current month correctly
- [ ] Previous/Next month buttons work
- [ ] Time slots display correctly
- [ ] Booking summary is accurate
- [ ] Success message appears after submission
- [ ] Modal closes automatically
- [ ] Modal is responsive on mobile devices

### Backend Testing Checklist
- [ ] Available slots endpoint returns correct time slots
- [ ] Slot availability prevents overbooking
- [ ] Booking creation saves all fields correctly
- [ ] Status updates work properly
- [ ] Cancellations record timestamp
- [ ] Date range queries work
- [ ] Error messages are descriptive

### Manual Test Cases
```
Test Case 1: Basic Booking
1. Click "Book an Appointment"
2. Fill all Step 1 fields
3. Click Next
4. Select current date + 7 days, 10:00 AM
5. Click Next
6. Select "Full Service"
7. Click Confirm
Expected: Success message, booking created

Test Case 2: Slot Availability
1. Create 2 bookings for same date/time
2. Attempt to create 3rd booking for same slot
Expected: "Not available" error message

Test Case 3: Past Date Prevention
1. In date picker, try to select yesterday's date
Expected: Slot unavailable for past dates

Test Case 4: Form Validation
1. Try to submit with empty fields
Expected: Validation error messages
```

## Future Enhancements

1. **Email/SMS Confirmation** - Auto-send confirmation to customer
2. **Booking Reminders** - 24-hour reminder before appointment
3. **Technician Assignment** - Auto-assign based on specialization
4. **Customer History** - Show past bookings and recommendations
5. **Cancellation Policy** - Enforce minimum notice period
6. **Holiday Management** - Block bookings on holidays
7. **Payment Integration** - Accept upfront deposits
8. **Service Packages** - Discount for multiple services
9. **Waitlist** - Auto-book when slot becomes available
10. **Admin Notifications** - Notify staff of new bookings

## Configuration Files Required

### Frontend `.env`
```
REACT_APP_API_URL=http://localhost:8080/api
```

### Backend `application.properties`
```
server.port=8080
spring.datasource.url=jdbc:mysql://localhost:3306/gvsts_db
spring.datasource.username=root
spring.datasource.password=heshan@1235phd
spring.jpa.hibernate.ddl-auto=update
```

## Support & Troubleshooting

### Common Issues

**Q: Modal won't open?**
A: Ensure BookingModal is imported in Hero.jsx and state is initialized

**Q: No time slots showing?**
A: Check that today's date is not in the past and operating hours are configured

**Q: Booking creation fails?**
A: Check browser console and backend logs for validation errors

**Q: Database errors?**
A: Ensure bookings table exists and MySQL is running

## Related Files

- [Hero.jsx](../frontend/src/components/Hero.jsx) - Homepage with booking button
- [BookingModal.jsx](../frontend/src/components/BookingModal.jsx) - Main booking component
- [BookingModal.css](../frontend/src/styles/BookingModal.css) - Booking styles
- [bookingService.js](../frontend/src/services/bookingService.js) - API service
- [BookingController.java](../backend/src/main/java/com/garage/gvsts/controller/BookingController.java) - REST endpoints
- [BookingService.java](../backend/src/main/java/com/garage/gvsts/service/BookingService.java) - Business logic
- [Booking.java](../backend/src/main/java/com/garage/gvsts/entity/Booking.java) - Data model
- [BookingRepository.java](../backend/src/main/java/com/garage/gvsts/repository/BookingRepository.java) - Data access
- [schema.sql](../backend/src/main/resources/schema.sql) - Database schema

---

**Last Updated:** March 23, 2026
**Feature Status:** ✅ Complete - Ready for Testing
