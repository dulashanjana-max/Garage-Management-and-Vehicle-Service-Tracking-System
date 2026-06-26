package com.garage.gvsts.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import com.garage.gvsts.entity.Booking;
import com.garage.gvsts.entity.ServiceJob;
import com.garage.gvsts.entity.TaskChecklist;
import com.garage.gvsts.entity.User;

import java.time.format.DateTimeFormatter;

/**
 * Service for sending email notifications for task and job updates
 * Simplified version for compilation compatibility
 */
@Service
public class EmailService {

    private static final Logger logger = LoggerFactory.getLogger(EmailService.class);
    
    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.properties.mail.sender.email:noreply@garage-system.com}")
    private String senderEmail;

    /**
     * Send email notification when a service job is updated
     */
    public void sendJobUpdateEmail(ServiceJob job, User customer, String updateType) {
        try {
            if (customer == null || customer.getEmail() == null) {
                logger.warn("Customer email not found for job ID: {}", job.getJobId());
                return;
            }
            if (mailSender == null) {
                logger.info("Mail sender not configured. Email for job {} to {}", job.getJobId(), customer.getEmail());
                return;
            }
            logger.info("Email notification prepared for job {} to {}", job.getJobId(), customer.getEmail());
        } catch (Exception e) {
            logger.error("Error preparing job update email", e);
        }
    }

    /**
     * Send email notification when a task is updated
     */
    public void sendTaskUpdateEmail(TaskChecklist task, ServiceJob job, User customer, String updateType) {
        try {
            if (customer == null || customer.getEmail() == null) {
                logger.warn("Customer email not found for task update");
                return;
            }
            if (mailSender == null) {
                logger.info("Mail sender not configured. Email for task update");
                return;
            }
            logger.info("Email notification prepared for task update to {}", customer.getEmail());
        } catch (Exception e) {
            logger.error("Error preparing task update email", e);
        }
    }

    /**
     * Send email notification when technician is assigned
     */
    public void sendTechnicianAssignmentEmail(ServiceJob job, User technician, User customer) {
        try {
            logger.info("Email notification prepared for technician assignment");
        } catch (Exception e) {
            logger.error("Error preparing technician assignment email", e);
        }
    }

    /**
     * Send job completion summary email
     */
    public void sendJobCompletionEmail(ServiceJob job, User customer) {
        try {
            if (customer == null || customer.getEmail() == null) {
                logger.warn("Customer email not found for job completion");
                return;
            }
            if (mailSender == null) {
                logger.info("Mail sender not configured. Email for job completion");
                return;
            }
            logger.info("Email notification prepared for job completion to {}", customer.getEmail());
        } catch (Exception e) {
            logger.error("Error preparing job completion email", e);
        }
    }

    public boolean sendBookingConfirmationEmails(Booking booking, User technician, User customer) {
        boolean customerEmailSent = sendBookingConfirmationToCustomer(booking, customer, technician);
        sendBookingConfirmationToTechnician(booking, technician, customer);
        return customerEmailSent;
    }

    private boolean sendBookingConfirmationToCustomer(Booking booking, User customer, User technician) {
        if (customer == null || customer.getEmail() == null || customer.getEmail().isBlank()) {
            logger.warn("Customer email not found for booking confirmation {}", booking.getBookingId());
            return false;
        }

        String technicianName = technician != null && technician.getFullName() != null
                ? technician.getFullName()
                : "Assigned technician will be shared soon";
        String subject = "Appointment Confirmed - Booking #" + booking.getBookingId();
        String body = String.format(
                "Dear %s,%n%nYour appointment has been confirmed.%n%nBooking ID: %s%nDate: %s%nTime: %s%nService: %s%nVehicle: %s %s (%s)%nTechnician: %s%n%nThank you,%nGarage Management System",
                defaultValue(customer.getFullName(), booking.getCustomerName()),
                booking.getBookingId(),
                booking.getAppointmentDate() != null ? booking.getAppointmentDate().format(DateTimeFormatter.ISO_LOCAL_DATE) : "N/A",
                booking.getAppointmentTime() != null ? booking.getAppointmentTime().toString() : "N/A",
                defaultValue(booking.getServiceType(), "N/A"),
                defaultValue(booking.getVehicleMake(), ""),
                defaultValue(booking.getVehicleModel(), ""),
                defaultValue(booking.getVehicleNo(), "N/A"),
                technicianName
        );

        return sendEmail(customer.getEmail(), subject, body, "booking confirmation to customer");
    }

    private boolean sendBookingConfirmationToTechnician(Booking booking, User technician, User customer) {
        if (technician == null || technician.getEmail() == null || technician.getEmail().isBlank()) {
            logger.warn("Technician email not found for booking confirmation {}", booking.getBookingId());
            return false;
        }

        String customerName = customer != null && customer.getFullName() != null
                ? customer.getFullName()
                : booking.getCustomerName();
        String subject = "New Confirmed Appointment - Booking #" + booking.getBookingId();
        String body = String.format(
                "Dear %s,%n%nA confirmed appointment has been assigned to you.%n%nBooking ID: %s%nDate: %s%nTime: %s%nService: %s%nCustomer: %s%nContact: %s%nVehicle: %s %s (%s)%nNotes: %s%n%nPlease review the appointment in the system.%n%nGarage Management System",
                defaultValue(technician.getFullName(), "Technician"),
                booking.getBookingId(),
                booking.getAppointmentDate() != null ? booking.getAppointmentDate().format(DateTimeFormatter.ISO_LOCAL_DATE) : "N/A",
                booking.getAppointmentTime() != null ? booking.getAppointmentTime().toString() : "N/A",
                defaultValue(booking.getServiceType(), "N/A"),
                defaultValue(customerName, "N/A"),
                defaultValue(booking.getContactWhatsapp(), "N/A"),
                defaultValue(booking.getVehicleMake(), ""),
                defaultValue(booking.getVehicleModel(), ""),
                defaultValue(booking.getVehicleNo(), "N/A"),
                defaultValue(booking.getNotes(), "None")
        );

        return sendEmail(technician.getEmail(), subject, body, "booking confirmation to technician");
    }

    private boolean sendEmail(String to, String subject, String body, String description) {
        try {
            if (!isMailConfigured()) {
                logger.info("Mail sender not configured. Skipping {} email to {}", description, to);
                return false;
            }

            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(senderEmail);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
            logger.info("Sent {} email to {}", description, to);
            return true;
        } catch (Exception e) {
            logger.error("Error sending {} email", description, e);
            return false;
        }
    }

    private boolean isMailConfigured() {
        return mailSender != null
                && mailUsername != null
                && !mailUsername.isBlank()
                && !"your-email@gmail.com".equalsIgnoreCase(mailUsername.trim());
    }

    private String defaultValue(String value, String fallback) {
        return value == null || value.isBlank() ? fallback : value;
    }

    public void sendHolidayAnnouncementEmail(User customer, String holidaySummary) {
        if (customer == null || customer.getEmail() == null || customer.getEmail().isBlank()) {
            logger.warn("Customer email not found for holiday announcement");
            return;
        }

        String customerName = defaultValue(customer.getFullName(), "Customer");
        String subject = "Garage Holiday Calendar Update";
        String body = String.format(
                "Dear %s,%n%nPlease note our upcoming holiday schedule:%n%n%s%n%nWe recommend booking appointments early around these dates.%n%nThank you,%nGarage Management System",
                customerName,
                holidaySummary
        );

        sendEmail(customer.getEmail(), subject, body, "holiday announcement");
    }

    /**
     * Send email notification when a booking is cancelled
     * @param booking - The cancelled booking
     * @param customer - The customer who owns the booking
     * @param cancellationReason - Optional reason for cancellation
     */
    public boolean sendBookingCancellationEmail(Booking booking, User customer, String cancellationReason) {
        if (customer == null || customer.getEmail() == null || customer.getEmail().isBlank()) {
            logger.warn("Customer email not found for booking cancellation {}", booking.getBookingId());
            return false;
        }

        String customerName = defaultValue(
                customer.getFullName(),
                booking.getCustomerName()
        );

        String reasonText = cancellationReason != null && !cancellationReason.isBlank()
                ? "\n\nReason for Cancellation:\n" + cancellationReason
                : "";

        String subject = "Appointment Cancelled - Booking #" + booking.getBookingId();
        String body = String.format(
                "Dear %s,%n%nWe regret to inform you that your appointment has been cancelled.%n%nBooking ID: %s%nDate: %s%nTime: %s%nService: %s%nVehicle: %s %s (%s)%n%s%n%nIf you would like to reschedule, please contact us or book a new appointment through our system.%n%nThank you,%nGarage Management System",
                customerName,
                booking.getBookingId(),
                booking.getAppointmentDate() != null ? booking.getAppointmentDate().format(DateTimeFormatter.ISO_LOCAL_DATE) : "N/A",
                booking.getAppointmentTime() != null ? booking.getAppointmentTime().toString() : "N/A",
                defaultValue(booking.getServiceType(), "N/A"),
                defaultValue(booking.getVehicleMake(), ""),
                defaultValue(booking.getVehicleModel(), ""),
                defaultValue(booking.getVehicleNo(), "N/A"),
                reasonText
        );

        return sendEmail(customer.getEmail(), subject, body, "booking cancellation to customer");
    }
}
