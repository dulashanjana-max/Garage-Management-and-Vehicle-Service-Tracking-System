package com.garage.gvsts.repository;

import com.garage.gvsts.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository for Booking Entity
 */
@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    /**
     * Find all bookings by customer ID
     */
    @Query("SELECT b FROM Booking b WHERE b.customerId = :customerId ORDER BY b.appointmentDate DESC")
    List<Booking> findByCustomerId(@Param("customerId") Long customerId);

    /**
     * Find all bookings on a specific date
     */
    @Query("SELECT b FROM Booking b WHERE b.appointmentDate = :date ORDER BY b.appointmentTime")
    List<Booking> findByAppointmentDate(@Param("date") LocalDate date);

    /**
     * Find all bookings by status
     */
    @Query("SELECT b FROM Booking b WHERE b.status = :status ORDER BY b.appointmentDate DESC")
    List<Booking> findByStatus(@Param("status") Booking.BookingStatus status);

    /**
     * Find bookings within a date range
     */
    @Query("SELECT b FROM Booking b WHERE b.appointmentDate BETWEEN :startDate AND :endDate ORDER BY b.appointmentDate, b.appointmentTime")
    List<Booking> findByAppointmentDateBetween(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    /**
     * Find all pending bookings
     */
    @Query("SELECT b FROM Booking b WHERE b.status = 'PENDING' ORDER BY b.appointmentDate")
    List<Booking> findPendingBookings();

    /**
     * Find bookings by vehicle number
     */
    @Query("SELECT b FROM Booking b WHERE b.vehicleNo = :vehicleNo ORDER BY b.appointmentDate DESC")
    List<Booking> findByVehicleNo(@Param("vehicleNo") String vehicleNo);

    /**
     * Find bookings by customer name
     */
    @Query("SELECT b FROM Booking b WHERE LOWER(b.customerName) LIKE LOWER(CONCAT('%', :name, '%')) ORDER BY b.appointmentDate DESC")
    List<Booking> findByCustomerName(@Param("name") String name);

    /**
     * Find bookings by service type
     */
    @Query("SELECT b FROM Booking b WHERE b.serviceType = :serviceType ORDER BY b.appointmentDate DESC")
    List<Booking> findByServiceType(@Param("serviceType") String serviceType);

    /**
     * Check if a time slot is available
     */
    @Query("SELECT COUNT(b) FROM Booking b WHERE b.appointmentDate = :date AND b.appointmentTime = :time AND b.status IN ('PENDING', 'CONFIRMED')")
    long countBookingsByDateAndTime(@Param("date") LocalDate date, @Param("time") java.time.LocalTime time);

    /**
     * Check if a time slot is available while excluding a specific booking.
     */
    @Query("SELECT COUNT(b) FROM Booking b WHERE b.appointmentDate = :date AND b.appointmentTime = :time AND b.status IN ('PENDING', 'CONFIRMED') AND b.bookingId <> :bookingId")
    long countBookingsByDateAndTimeExcludingBooking(@Param("date") LocalDate date,
                                                    @Param("time") java.time.LocalTime time,
                                                    @Param("bookingId") Long bookingId);

    /**
     * Find bookings assigned to a technician
     */
    @Query("SELECT b FROM Booking b WHERE b.assignedTechnicianId = :technicianId AND b.status = 'CONFIRMED' ORDER BY b.appointmentDate DESC, b.appointmentTime DESC")
    List<Booking> findByAssignedTechnician(@Param("technicianId") Long technicianId);

    /**
     * Find recent bookings
     */
    @Query(value = "SELECT * FROM bookings ORDER BY created_at DESC LIMIT :limit", nativeQuery = true)
    List<Booking> findRecentBookings(@Param("limit") int limit);

    /**
     * Find bookings created in a specific date range
     */
    @Query("SELECT b FROM Booking b WHERE b.createdAt BETWEEN :startDateTime AND :endDateTime ORDER BY b.createdAt DESC")
    List<Booking> findCreatedBetween(@Param("startDateTime") LocalDateTime startDateTime, @Param("endDateTime") LocalDateTime endDateTime);
}
