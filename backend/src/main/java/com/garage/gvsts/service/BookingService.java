package com.garage.gvsts.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.garage.gvsts.entity.Booking;
import com.garage.gvsts.repository.BookingRepository;
import com.garage.gvsts.repository.CustomerRepository;
import com.garage.gvsts.repository.TechnicianRepository;
import com.garage.gvsts.repository.UserRepository;
import com.garage.gvsts.repository.VehicleRepository;
import com.garage.gvsts.entity.Customer;
import com.garage.gvsts.entity.Technician;
import com.garage.gvsts.entity.User;
import com.garage.gvsts.entity.Vehicle;

/**
 * Service for Booking Business Logic
 */
@Service
@Transactional
public class BookingService {

    public record BookingUpdateResult(Booking booking, boolean emailSent) {

    }

    private static final Logger logger = LoggerFactory.getLogger(BookingService.class);

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private TechnicianRepository technicianRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private EmailService emailService;

    // Operating hours: 9 AM to 6 PM
    private static final LocalTime OPENING_TIME = LocalTime.of(9, 0);
    private static final LocalTime CLOSING_TIME = LocalTime.of(18, 0);
    private static final int SLOT_DURATION = 30; // 30 minutes per slot
    private static final int MAX_BOOKINGS_PER_SLOT = 3;

    /**
     * Populate technician names for a list of bookings
     */
    private void populateTechnicianNames(List<Booking> bookings) {
        for (Booking booking : bookings) {
            if (booking.getAssignedTechnicianId() != null) {
                technicianRepository.findById(booking.getAssignedTechnicianId().intValue())
                        .ifPresent(technician -> {
                            if (technician.getUser() != null) {
                                booking.setTechnicianName(technician.getUser().getFullName());
                            }
                        });
            }
        }
    }

    /**
     * Create a new booking
     */
    public Booking createBooking(Map<String, Object> bookingData, boolean managerInitiated) {
        Booking booking = new Booking();

        if (bookingData.containsKey("customerId") && bookingData.get("customerId") != null) {
            booking.setCustomerId(parseInteger(bookingData.get("customerId"), "customerId"));
        }

        if (!bookingData.containsKey("vehicleId") || bookingData.get("vehicleId") == null) {
            throw new RuntimeException("Please register a vehicle before creating an appointment");
        }

        Integer vehicleId = parseInteger(bookingData.get("vehicleId"), "vehicleId");
        Vehicle vehicle = vehicleRepository.findById(vehicleId)
                .orElseThrow(() -> new RuntimeException("Selected vehicle is not registered"));

        booking.setVehicleNo(vehicle.getVehicleRegistration());
        booking.setVehicleMake(vehicle.getMake());
        booking.setVehicleModel(vehicle.getModel());
        booking.setVehicleType(vehicle.getColor() != null ? vehicle.getColor() : null);
        booking.setVehicleYear(vehicle.getYear() != null ? String.valueOf(vehicle.getYear()) : null);

        if (booking.getCustomerId() == null) {
            booking.setCustomerId(vehicle.getCustomerId());
        }

        if (booking.getCustomerId() != null && vehicle.getCustomerId() != null
                && !booking.getCustomerId().equals(vehicle.getCustomerId())) {
            throw new RuntimeException("Selected vehicle does not belong to this customer");
        }

        // Set customer information
        if (booking.getCustomerName() == null) {
            booking.setCustomerName((String) bookingData.get("customerName"));
        }
        if (booking.getContactWhatsapp() == null) {
            booking.setContactWhatsapp((String) bookingData.get("contactWhatsapp"));
        }

        // Set appointment details
        String dateStr = (String) bookingData.get("appointmentDate");
        String timeStr = (String) bookingData.get("appointmentTime");

        booking.setAppointmentDate(parseDate(dateStr));
        booking.setAppointmentTime(parseTime(timeStr));
        booking.setServiceType((String) bookingData.get("serviceType"));
        booking.setNotes((String) bookingData.get("notes"));

        // Only managers can assign technicians during booking creation.
        if (managerInitiated && bookingData.containsKey("assignedTechnicianId") && bookingData.get("assignedTechnicianId") != null) {
            Long technicianId = parseLong(bookingData.get("assignedTechnicianId"), "assignedTechnicianId");
            if (technicianId != null) {
                booking.setAssignedTechnicianId(technicianId);
            }
        }

        // Check if the slot is available
        if (!isSlotAvailable(booking.getAppointmentDate(), booking.getAppointmentTime())) {
            throw new RuntimeException("Maximum 3 bookings are allowed for this time slot. Please choose another time.");
        }

        booking.setStatus(Booking.BookingStatus.PENDING);
        return bookingRepository.save(booking);
    }

    /**
     * Get available time slots for a specific date
     */
    public List<String> getAvailableSlots(LocalDate date) {
        List<String> availableSlots = new ArrayList<>();

        // Return empty slots for past dates
        if (date.isBefore(LocalDate.now())) {
            return availableSlots;
        }

        LocalTime currentTime = OPENING_TIME;
        DateTimeFormatter timeFormatter = DateTimeFormatter.ofPattern("hh:mm a");

        while (currentTime.isBefore(CLOSING_TIME)) {
            if (isSlotAvailable(date, currentTime)) {
                availableSlots.add(currentTime.format(timeFormatter));
            }
            currentTime = currentTime.plusMinutes(SLOT_DURATION);
        }

        return availableSlots;
    }

    /**
     * Check if a time slot is available
     */
    private boolean isSlotAvailable(LocalDate date, LocalTime time) {
        // Check if date is not in the past
        if (date.isBefore(LocalDate.now())) {
            throw new RuntimeException("Cannot book an appointment for a past date");
        }

        // Check if time is within operating hours (9 AM to 6 PM)
        // Allow 6 PM slot as well
        if (time.isBefore(OPENING_TIME) || time.isAfter(CLOSING_TIME.plusMinutes(1))) {
            throw new RuntimeException("Selected time is outside operating hours (9 AM - 6 PM)");
        }

        // Check bookings count for this slot
        long bookingCount = bookingRepository.countBookingsByDateAndTime(date, time);

        return bookingCount < MAX_BOOKINGS_PER_SLOT;
    }

    /**
     * Check if a time slot is available while excluding the current booking.
     */
    private boolean isSlotAvailable(LocalDate date, LocalTime time, Long bookingIdToExclude) {
        if (date.isBefore(LocalDate.now())) {
            throw new RuntimeException("Cannot book an appointment for a past date");
        }

        if (time.isBefore(OPENING_TIME) || time.isAfter(CLOSING_TIME.plusMinutes(1))) {
            throw new RuntimeException("Selected time is outside operating hours (9 AM - 6 PM)");
        }

        long bookingCount = bookingRepository.countBookingsByDateAndTimeExcludingBooking(date, time, bookingIdToExclude);
        return bookingCount < MAX_BOOKINGS_PER_SLOT;
    }

    public List<String> getFullyBookedDates(LocalDate startDate, LocalDate endDate) {
        List<String> fullyBookedDates = new ArrayList<>();
        LocalDate currentDate = startDate;

        while (!currentDate.isAfter(endDate)) {
            if (!currentDate.isBefore(LocalDate.now()) && getAvailableSlots(currentDate).isEmpty()) {
                fullyBookedDates.add(currentDate.format(DateTimeFormatter.ISO_LOCAL_DATE));
            }
            currentDate = currentDate.plusDays(1);
        }

        return fullyBookedDates;
    }

    /**
     * Get all bookings by customer ID
     */
    public List<Booking> getBookingsByCustomerId(String customerId) {
        try {
            List<Booking> bookings = bookingRepository.findByCustomerId(parseLong(customerId, "customerId"));
            populateTechnicianNames(bookings);
            return bookings;
        } catch (NumberFormatException e) {
            throw new RuntimeException("Invalid customer ID");
        }
    }

    /**
     * Get booking by ID
     */
    public Booking getBookingById(String bookingId) {
        try {
            Booking booking = bookingRepository.findById(parseLong(bookingId, "bookingId"))
                    .orElseThrow(() -> new RuntimeException("Booking not found"));
            populateTechnicianNames(List.of(booking));
            return booking;
        } catch (NumberFormatException e) {
            throw new RuntimeException("Invalid booking ID");
        }
    }

    /**
     * Update a booking
     */
    public BookingUpdateResult updateBooking(String bookingId, Map<String, Object> updateData, boolean managerAction) {
        Booking booking = getBookingById(bookingId);
        Booking.BookingStatus previousStatus = booking.getStatus();
        Long previousTechnicianId = booking.getAssignedTechnicianId();

        LocalDate updatedDate = booking.getAppointmentDate();
        LocalTime updatedTime = booking.getAppointmentTime();

        if (updateData.containsKey("appointmentDate")) {
            updatedDate = parseDate((String) updateData.get("appointmentDate"));
        }
        if (updateData.containsKey("appointmentTime")) {
            updatedTime = parseTime((String) updateData.get("appointmentTime"));
        }

        boolean appointmentChanged = !Objects.equals(updatedDate, booking.getAppointmentDate())
                || !Objects.equals(updatedTime, booking.getAppointmentTime());

        if (appointmentChanged && !isSlotAvailable(updatedDate, updatedTime, booking.getBookingId())) {
            throw new RuntimeException("Maximum 3 bookings are allowed for this time slot. Please choose another time.");
        }

        if (updateData.containsKey("appointmentDate")) {
            booking.setAppointmentDate(updatedDate);
        }
        if (updateData.containsKey("appointmentTime")) {
            booking.setAppointmentTime(updatedTime);
        }
        if (updateData.containsKey("serviceType")) {
            booking.setServiceType((String) updateData.get("serviceType"));
        }
        if (updateData.containsKey("notes")) {
            booking.setNotes((String) updateData.get("notes"));
        }
        if (updateData.containsKey("assignedTechnicianId")) {
            Object assignedTechObj = updateData.get("assignedTechnicianId");
            if (assignedTechObj == null || assignedTechObj.toString().isBlank()) {
                booking.setAssignedTechnicianId(null);
            } else {
                Long technicianId = parseLong(assignedTechObj, "assignedTechnicianId");
                if (technicianId != null) {
                    if (!managerAction) {
                        throw new RuntimeException("Only managers can assign technicians");
                    }
                    booking.setAssignedTechnicianId(technicianId);
                }
            }
        }

        if (updateData.containsKey("status")) {
            if (!managerAction) {
                throw new RuntimeException("Only managers can change booking status");
            }

            String statusStr = (String) updateData.get("status");
            try {
                Booking.BookingStatus newStatus = Booking.BookingStatus.valueOf(statusStr.toUpperCase());

                if (newStatus == Booking.BookingStatus.CONFIRMED && booking.getAssignedTechnicianId() == null) {
                    throw new RuntimeException("Assign a technician before confirming the appointment");
                }

                booking.setStatus(newStatus);

                if (newStatus == Booking.BookingStatus.CANCELLED) {
                    booking.setCancelledAt(LocalDateTime.now());
                    // Set cancellation reason if provided
                    if (updateData.containsKey("cancellationReason")) {
                        Object reasonObj = updateData.get("cancellationReason");
                        if (reasonObj != null && !reasonObj.toString().trim().isEmpty()) {
                            booking.setCancellationReason(reasonObj.toString().trim());
                        }
                    }
                } else if (booking.getCancelledAt() != null) {
                    booking.setCancelledAt(null);
                }
            } catch (IllegalArgumentException e) {
                throw new RuntimeException("Invalid status value");
            }
        }

        Booking updatedBooking = bookingRepository.save(booking);
        populateTechnicianNames(List.of(updatedBooking));

        boolean shouldSendConfirmationEmails
                = updatedBooking.getStatus() == Booking.BookingStatus.CONFIRMED
                && updatedBooking.getAssignedTechnicianId() != null
                && (previousStatus != Booking.BookingStatus.CONFIRMED
                || !Objects.equals(previousTechnicianId, updatedBooking.getAssignedTechnicianId()));

        boolean shouldSendCancellationEmails
                = updatedBooking.getStatus() == Booking.BookingStatus.CANCELLED
                && previousStatus != Booking.BookingStatus.CANCELLED;

        boolean emailSent = false;
        if (shouldSendConfirmationEmails) {
            emailSent = sendConfirmationEmails(updatedBooking);
        } else if (shouldSendCancellationEmails) {
            // Send cancellation email when manager cancels appointment
            User customer = userRepository.findById(updatedBooking.getCustomerId()).orElse(null);
            if (customer != null) {
                emailSent = emailService.sendBookingCancellationEmail(updatedBooking, customer, updatedBooking.getCancellationReason());
            }
        }

        return new BookingUpdateResult(updatedBooking, emailSent);
    }

    /**
     * Cancel a booking with optional reason
     */
    public Booking cancelBooking(String bookingId) {
        return cancelBooking(bookingId, null);
    }

    /**
     * Cancel a booking with reason
     *
     * @param bookingId - The booking ID to cancel
     * @param reason - Optional cancellation reason
     */
    public Booking cancelBooking(String bookingId, String reason) {
        Booking booking = getBookingById(bookingId);

        if (booking.getStatus() == Booking.BookingStatus.CANCELLED) {
            throw new RuntimeException("Booking is already cancelled");
        }

        booking.setStatus(Booking.BookingStatus.CANCELLED);
        booking.setCancelledAt(LocalDateTime.now());
        if (reason != null && !reason.trim().isEmpty()) {
            booking.setCancellationReason(reason);
        }

        Booking savedBooking = bookingRepository.save(booking);

        // Send cancellation email to customer
        try {
            User customerUser = resolveCustomerUser(booking.getCustomerId());
            emailService.sendBookingCancellationEmail(savedBooking, customerUser, reason);
        } catch (Exception e) {
            logger.error("Error sending cancellation email for booking {}", bookingId, e);
            // Don't throw exception - email failure shouldn't affect the cancellation
        }

        return savedBooking;
    }

    private boolean sendConfirmationEmails(Booking booking) {
        User customerUser = resolveCustomerUser(booking.getCustomerId());
        User technicianUser = resolveTechnicianUser(booking.getAssignedTechnicianId());
        return emailService.sendBookingConfirmationEmails(booking, technicianUser, customerUser);
    }

    private User resolveCustomerUser(Integer customerId) {
        if (customerId == null) {
            return null;
        }

        Optional<Customer> customer = customerRepository.findById(customerId);
        if (customer.isPresent() && customer.get().getUser() != null) {
            return customer.get().getUser();
        }

        return null;
    }

    private User resolveTechnicianUser(Long technicianId) {
        if (technicianId == null) {
            return null;
        }

        Optional<Technician> technician = technicianRepository.findById(technicianId.intValue());
        if (technician.isPresent() && technician.get().getUser() != null) {
            return technician.get().getUser();
        }

        return null;
    }

    /**
     * Get all bookings
     */
    public List<Booking> getAllBookings() {
        List<Booking> bookings = bookingRepository.findAll();
        populateTechnicianNames(bookings);
        return bookings;
    }

    /**
     * Get bookings by status
     */
    public List<Booking> getBookingsByStatus(String statusStr) {
        try {
            Booking.BookingStatus status = Booking.BookingStatus.valueOf(statusStr.toUpperCase());
            List<Booking> bookings = bookingRepository.findByStatus(status);
            populateTechnicianNames(bookings);
            return bookings;
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("Invalid status value");
        }
    }

    /**
     * Get bookings by date range
     */
    public List<Booking> getBookingsByDateRange(LocalDate startDate, LocalDate endDate) {
        if (endDate.isBefore(startDate)) {
            throw new RuntimeException("End date cannot be before start date");
        }
        return bookingRepository.findByAppointmentDateBetween(startDate, endDate);
    }

    /**
     * Get all pending bookings
     */
    public List<Booking> getPendingBookings() {
        return bookingRepository.findPendingBookings();
    }

    /**
     * Get bookings by vehicle number
     */
    public List<Booking> getBookingsByVehicleNo(String vehicleNo) {
        return bookingRepository.findByVehicleNo(vehicleNo);
    }

    /**
     * Get bookings by service type
     */
    public List<Booking> getBookingsByServiceType(String serviceType) {
        return bookingRepository.findByServiceType(serviceType);
    }

    /**
     * Get bookings assigned to a technician
     */
    public List<Booking> getBookingsByTechnician(Long technicianId) {
        return bookingRepository.findByAssignedTechnician(technicianId);
    }

    /**
     * Get customer booking statistics
     */
    public Map<String, Object> getBookingStats() {
        Map<String, Object> stats = new HashMap<>();
        List<Booking> allBookings = bookingRepository.findAll();

        stats.put("totalBookings", allBookings.size());
        stats.put("pendingBookings", countByStatus(allBookings, Booking.BookingStatus.PENDING));
        stats.put("confirmedBookings", countByStatus(allBookings, Booking.BookingStatus.CONFIRMED));
        stats.put("completedBookings", countByStatus(allBookings, Booking.BookingStatus.COMPLETED));
        stats.put("cancelledBookings", countByStatus(allBookings, Booking.BookingStatus.CANCELLED));

        return stats;
    }

    /**
     * Count bookings by status
     */
    private long countByStatus(List<Booking> bookings, Booking.BookingStatus status) {
        return bookings.stream()
                .filter(b -> b.getStatus() == status)
                .count();
    }

    /**
     * Parse date string to LocalDate
     */
    private LocalDate parseDate(String dateStr) {
        if (dateStr == null || dateStr.isEmpty()) {
            throw new RuntimeException("Date cannot be empty");
        }

        try {
            return LocalDate.parse(dateStr, DateTimeFormatter.ofPattern("MMM d, yyyy", java.util.Locale.ENGLISH));
        } catch (Exception e) {
            try {
                return LocalDate.parse(dateStr, DateTimeFormatter.ofPattern("MMM dd, yyyy", java.util.Locale.ENGLISH));
            } catch (Exception e2) {
                try {
                    return LocalDate.parse(dateStr, DateTimeFormatter.ISO_LOCAL_DATE);
                } catch (Exception e3) {
                    throw new RuntimeException("Invalid date format. Received: '" + dateStr + "'. Use 'MMM d, yyyy' (e.g., Mar 23, 2026) or 'yyyy-MM-dd'");
                }
            }
        }
    }

    /**
     * Parse time string to LocalTime
     */
    private LocalTime parseTime(String timeStr) {
        if (timeStr == null || timeStr.isEmpty()) {
            throw new RuntimeException("Time cannot be empty");
        }

        try {
            return LocalTime.parse(timeStr, DateTimeFormatter.ofPattern("hh:mm a", java.util.Locale.ENGLISH));
        } catch (Exception e) {
            try {
                return LocalTime.parse(timeStr, DateTimeFormatter.ofPattern("h:mm a", java.util.Locale.ENGLISH));
            } catch (Exception e2) {
                try {
                    return LocalTime.parse(timeStr, DateTimeFormatter.ISO_LOCAL_TIME);
                } catch (Exception e3) {
                    throw new RuntimeException("Invalid time format. Received: '" + timeStr + "'. Use 'h:mm a' (e.g., 9:00 AM) or 'HH:mm'");
                }
            }
        }
    }

    private Integer parseInteger(Object value, String fieldName) {
        if (value == null) {
            return null;
        }

        if (value instanceof Number number) {
            return number.intValue();
        }

        try {
            return Integer.parseInt(value.toString());
        } catch (NumberFormatException e) {
            throw new RuntimeException("Invalid " + fieldName + " value");
        }
    }

    private Long parseLong(Object value, String fieldName) {
        if (value == null) {
            return null;
        }

        if (value instanceof Number number) {
            return number.longValue();
        }

        try {
            return Long.parseLong(value.toString());
        } catch (NumberFormatException e) {
            throw new RuntimeException("Invalid " + fieldName + " value");
        }
    }
}
