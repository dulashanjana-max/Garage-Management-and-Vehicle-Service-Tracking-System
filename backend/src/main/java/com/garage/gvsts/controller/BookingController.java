package com.garage.gvsts.controller;

import com.garage.gvsts.entity.Booking;
import com.garage.gvsts.entity.Technician;
import com.garage.gvsts.repository.TechnicianRepository;
import com.garage.gvsts.service.BookingService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * REST Controller for Appointment Booking Operations Handles appointment
 * creation, retrieval, updates, and cancellations
 */
@RestController
@RequestMapping("/bookings")
@CrossOrigin(origins = "http://localhost:3000")
public class BookingController {

    @Autowired
    private BookingService bookingService;

    @Autowired
    private TechnicianRepository technicianRepository;

    /**
     * Create a new appointment booking
     *
     * @param bookingRequest - Booking details
     * @return Created booking with confirmation details
     */
    @PostMapping("/create")
    public ResponseEntity<?> createBooking(@RequestBody Map<String, Object> bookingRequest, HttpServletRequest request) {
        try {
            String userRole = request.getHeader("X-User-Role");
            Booking booking = bookingService.createBooking(bookingRequest, "MANAGER".equalsIgnoreCase(userRole));

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Booking created successfully");
            response.put("bookingId", booking.getBookingId());
            response.put("status", "PENDING");
            response.put("confirmationDate", booking.getCreatedAt());

            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    /**
     * Get available time slots for a specific date
     *
     * @param date - Date in YYYY-MM-DD format
     * @return List of available time slots
     */
    @GetMapping("/available-slots")
    public ResponseEntity<?> getAvailableSlots(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        try {
            List<String> slots = bookingService.getAvailableSlots(date);
            return ResponseEntity.ok(slots);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    @GetMapping("/full-dates")
    public ResponseEntity<?> getFullyBookedDates(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        try {
            return ResponseEntity.ok(bookingService.getFullyBookedDates(startDate, endDate));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    /**
     * Get all bookings for a specific customer
     *
     * @param customerId - Customer ID
     * @return List of customer bookings
     */
    @GetMapping("/customer/{customerId}")
    public ResponseEntity<?> getCustomerBookings(@PathVariable String customerId) {
        try {
            List<Booking> bookings = bookingService.getBookingsByCustomerId(customerId);
            return ResponseEntity.ok(bookings);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    /**
     * Get a specific booking by ID
     *
     * @param bookingId - Booking ID
     * @return Booking details
     */
    @GetMapping("/{bookingId}")
    public ResponseEntity<?> getBooking(@PathVariable String bookingId) {
        try {
            Booking booking = bookingService.getBookingById(bookingId);
            return ResponseEntity.ok(booking);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    /**
     * Update a booking
     *
     * @param bookingId - Booking ID
     * @param updateData - Updated booking data
     * @return Updated booking
     */
    @PutMapping("/{bookingId}")
    public ResponseEntity<?> updateBooking(
            @PathVariable String bookingId,
            @RequestBody Map<String, Object> updateData,
            HttpServletRequest request) {
        try {
            String userRole = request.getHeader("X-User-Role");
            BookingService.BookingUpdateResult updateResult = bookingService.updateBooking(bookingId, updateData, "MANAGER".equalsIgnoreCase(userRole));

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Booking updated successfully");
            response.put("booking", updateResult.booking());
            response.put("emailSent", updateResult.emailSent());

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    /**
     * Cancel a booking
     *
     * @param bookingId - Booking ID to cancel
     * @param cancellationRequest - Request body with optional cancellation
     * reason
     * @return Cancellation response
     */
    @PutMapping("/{bookingId}/cancel")
    public ResponseEntity<?> cancelBooking(@PathVariable String bookingId, @RequestBody(required = false) Map<String, Object> cancellationRequest) {
        try {
            String reason = null;
            if (cancellationRequest != null && cancellationRequest.containsKey("reason")) {
                reason = (String) cancellationRequest.get("reason");
            }

            Booking booking = bookingService.cancelBooking(bookingId, reason);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Booking cancelled successfully");
            response.put("booking", booking);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    /**
     * Get all bookings
     *
     * @param status - Optional filter by status (PENDING, CONFIRMED, COMPLETED,
     * CANCELLED)
     * @return List of all bookings
     */
    @GetMapping
    public ResponseEntity<?> getAllBookings(
            @RequestParam(required = false) String status,
            HttpServletRequest request) {
        try {
            String userRole = request.getHeader("X-User-Role");

            // MANAGER role - always get all bookings
            if ("MANAGER".equalsIgnoreCase(userRole)) {
                List<Booking> bookings;
                if (status != null && !status.isEmpty()) {
                    bookings = bookingService.getBookingsByStatus(status);
                } else {
                    bookings = bookingService.getAllBookings();
                }
                return ResponseEntity.ok(bookings);
            }

            // MECHANIC role - get only assigned bookings
            if ("MECHANIC".equalsIgnoreCase(userRole)) {
                String userIdHeader = request.getHeader("X-User-Id");
                if (userIdHeader == null || userIdHeader.trim().isEmpty()) {
                    return ResponseEntity.ok(List.of());
                }

                Integer userId;
                try {
                    userId = Integer.parseInt(userIdHeader.trim());
                } catch (NumberFormatException ex) {
                    return ResponseEntity.ok(List.of());
                }

                Technician technician = technicianRepository.findByUserId(userId).orElse(null);
                if (technician == null || technician.getTechnicianId() == null) {
                    return ResponseEntity.ok(List.of());
                }

                List<Booking> technicianBookings = bookingService.getBookingsByTechnician(technician.getTechnicianId().longValue());
                return ResponseEntity.ok(technicianBookings);
            }

            List<Booking> bookings;
            if (status != null && !status.isEmpty()) {
                bookings = bookingService.getBookingsByStatus(status);
            } else {
                bookings = bookingService.getAllBookings();
            }
            return ResponseEntity.ok(bookings);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    /**
     * Get bookings by date range
     *
     * @param startDate - Start date (YYYY-MM-DD)
     * @param endDate - End date (YYYY-MM-DD)
     * @return List of bookings within date range
     */
    @GetMapping("/range")
    public ResponseEntity<?> getBookingsByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        try {
            List<Booking> bookings = bookingService.getBookingsByDateRange(startDate, endDate);
            return ResponseEntity.ok(bookings);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }
}
