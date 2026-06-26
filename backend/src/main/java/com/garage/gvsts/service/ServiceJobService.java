package com.garage.gvsts.service;

import com.garage.gvsts.entity.ServiceJob;
import com.garage.gvsts.entity.TaskChecklist;
import com.garage.gvsts.entity.User;
import com.garage.gvsts.entity.Customer;
import com.garage.gvsts.entity.Vehicle;
import com.garage.gvsts.repository.ServiceJobRepository;
import com.garage.gvsts.repository.TaskChecklistRepository;
import com.garage.gvsts.repository.TechnicianRepository;
import com.garage.gvsts.repository.UserRepository;
import com.garage.gvsts.repository.CustomerRepository;
import com.garage.gvsts.repository.VehicleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
public class ServiceJobService {

    private static final Logger logger = LoggerFactory.getLogger(ServiceJobService.class);

    @Autowired
    private ServiceJobRepository serviceJobRepository;

    @Autowired
    private TaskChecklistRepository taskChecklistRepository;

    @Autowired
    private TechnicianRepository technicianRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private EmailService emailService;

    public List<ServiceJob> getAllServiceJobs() {
        // Manually load customer for each job
        List<ServiceJob> jobs = serviceJobRepository.findAll();
        for (ServiceJob job : jobs) {
            if (job.getCustomerId() != null && job.getCustomerId() > 0) {
                Optional<Customer> customer = customerRepository.findById(job.getCustomerId());
                customer.ifPresent(job::setCustomer);
            }
        }
        return jobs;
    }

    // Get active jobs only
    public List<ServiceJob> getActiveJobs() {
        List<ServiceJob> jobs = serviceJobRepository.findActiveJobs();
        for (ServiceJob job : jobs) {
            if (job.getCustomerId() != null && job.getCustomerId() > 0) {
                Optional<Customer> customer = customerRepository.findById(job.getCustomerId());
                customer.ifPresent(job::setCustomer);
            }
        }
        return jobs;
    }

    // Get unassigned appointments (appointments without a technician assigned)
    public List<ServiceJob> getUnassignedAppointments() {
        List<ServiceJob> jobs = serviceJobRepository.findByTechnicianIdIsNull();
        for (ServiceJob job : jobs) {
            if (job.getCustomerId() != null && job.getCustomerId() > 0) {
                Optional<Customer> customer = customerRepository.findById(job.getCustomerId());
                customer.ifPresent(job::setCustomer);
            }
        }
        // Filter to only active/open jobs
        return jobs.stream()
                .filter(job -> job.getStatus() != null
                && (job.getStatus().equals("OPEN") || job.getStatus().equals("ON_HOLD")))
                .toList();
    }

    // Get jobs by vehicle
    public List<ServiceJob> getJobsByVehicle(Integer vehicleId) {
        List<ServiceJob> jobs = serviceJobRepository.findByVehicleId(vehicleId);
        for (ServiceJob job : jobs) {
            if (job.getCustomerId() != null && job.getCustomerId() > 0) {
                Optional<Customer> customer = customerRepository.findById(job.getCustomerId());
                customer.ifPresent(job::setCustomer);
            }
        }
        return jobs;
    }

    public List<ServiceJob> getCustomerVehicleHistory(Integer customerId, Integer vehicleId) {
        Optional<Vehicle> vehicle = vehicleRepository.findById(vehicleId);
        if (vehicle.isEmpty() || vehicle.get().getCustomerId() == null || !vehicle.get().getCustomerId().equals(customerId)) {
            return List.of();
        }

        List<ServiceJob> jobs = serviceJobRepository.findByVehicleId(vehicleId);
        for (ServiceJob job : jobs) {
            if (job.getCustomerId() != null && job.getCustomerId() > 0) {
                Optional<Customer> customer = customerRepository.findById(job.getCustomerId());
                customer.ifPresent(job::setCustomer);
            }
        }

        jobs.sort(Comparator.comparing(this::resolveHistoryDate, Comparator.nullsLast(Comparator.reverseOrder())));
        return jobs;
    }

    // Get jobs by technician
    public List<ServiceJob> getJobsByTechnician(Integer technicianId) {
        List<ServiceJob> jobs = serviceJobRepository.findByTechnicianId(technicianId);
        for (ServiceJob job : jobs) {
            if (job.getCustomerId() != null && job.getCustomerId() > 0) {
                Optional<Customer> customer = customerRepository.findById(job.getCustomerId());
                customer.ifPresent(job::setCustomer);
            }
        }
        return jobs;
    }

    // Get job by ID
    public Optional<ServiceJob> getJobById(Integer jobId) {
        Optional<ServiceJob> job = serviceJobRepository.findById(jobId);
        if (job.isPresent() && job.get().getCustomerId() != null && job.get().getCustomerId() > 0) {
            Optional<Customer> customer = customerRepository.findById(job.get().getCustomerId());
            customer.ifPresent(j -> job.get().setCustomer(j));
        }
        return job;
    }

    private LocalDateTime resolveHistoryDate(ServiceJob job) {
        if (job.getCompletionDate() != null) {
            return job.getCompletionDate();
        }
        if (job.getUpdatedAt() != null) {
            return job.getUpdatedAt();
        }
        return job.getCreatedAt();
    }

    // Create new service job
    public ServiceJob createServiceJob(ServiceJob serviceJob) {
        // Ensure vehicleId is provided
        if (serviceJob.getVehicleId() == null || serviceJob.getVehicleId() <= 0) {
            throw new IllegalArgumentException("Vehicle ID is required and must be valid");
        }

        // Auto-populate customerId from vehicle's customerId if not provided
        if (serviceJob.getCustomerId() == null || serviceJob.getCustomerId() <= 0) {
            Vehicle vehicle = vehicleRepository.findById(serviceJob.getVehicleId()).orElse(null);
            if (vehicle != null && vehicle.getCustomerId() != null) {
                serviceJob.setCustomerId(vehicle.getCustomerId());
            }
        }

        // Validate technicianId: set to null if 0/negative, or validate it exists
        if (serviceJob.getTechnicianId() != null) {
            if (serviceJob.getTechnicianId() <= 0) {
                serviceJob.setTechnicianId(null);
            } else {
                // Check if technician exists in database
                if (!technicianRepository.existsById(serviceJob.getTechnicianId())) {
                    throw new IllegalArgumentException("Technician ID " + serviceJob.getTechnicianId() + " does not exist");
                }
            }
        }

        // Auto-generate jobCode if not provided
        if (serviceJob.getJobCode() == null || serviceJob.getJobCode().isEmpty()) {
            serviceJob.setJobCode("JOB-" + System.currentTimeMillis());
        }

        serviceJob.setCreatedAt(LocalDateTime.now());
        serviceJob.setUpdatedAt(LocalDateTime.now());
        return serviceJobRepository.save(serviceJob);
    }

    // Update service job
    public ServiceJob updateServiceJob(Integer jobId, ServiceJob updatedJob) {
        Optional<ServiceJob> existingJob = serviceJobRepository.findById(jobId);

        if (existingJob.isPresent()) {
            ServiceJob job = existingJob.get();
            String updateType = "Status Update";
            boolean shouldSendEmail = false;
            boolean technicianAssigned = false;
            User technician = null;

            // Track what changed
            // Auto-populate customerId from vehicle if provided or missing
            if ((updatedJob.getCustomerId() == null || updatedJob.getCustomerId() <= 0) && updatedJob.getVehicleId() != null) {
                Vehicle vehicle = vehicleRepository.findById(updatedJob.getVehicleId()).orElse(null);
                if (vehicle != null && vehicle.getCustomerId() != null) {
                    updatedJob.setCustomerId(vehicle.getCustomerId());
                }
            }

            // Update customerId if provided
            if (updatedJob.getCustomerId() != null && updatedJob.getCustomerId() > 0 && (job.getCustomerId() == null || !updatedJob.getCustomerId().equals(job.getCustomerId()))) {
                job.setCustomerId(updatedJob.getCustomerId());
            }

            if (updatedJob.getStatus() != null && !updatedJob.getStatus().equals(job.getStatus())) {
                job.setStatus(updatedJob.getStatus());
                updateType = formatStatus(updatedJob.getStatus().toString());
                shouldSendEmail = true;
            }

            if (updatedJob.getPriority() != null && !updatedJob.getPriority().equals(job.getPriority())) {
                job.setPriority(updatedJob.getPriority());
                shouldSendEmail = true;
            }

            if (updatedJob.getCustomerNotes() != null && !updatedJob.getCustomerNotes().equals(job.getCustomerNotes())) {
                job.setCustomerNotes(updatedJob.getCustomerNotes());
                shouldSendEmail = true;
            }

            if (updatedJob.getDescription() != null) {
                job.setDescription(updatedJob.getDescription());
            }

            if (updatedJob.getTechnicianNotes() != null) {
                job.setTechnicianNotes(updatedJob.getTechnicianNotes());
            }

            if (updatedJob.getReplacedParts() != null) {
                job.setReplacedParts(updatedJob.getReplacedParts());
            }

            if (updatedJob.getReplacePartPhotoUrl() != null) {
                job.setReplacePartPhotoUrl(updatedJob.getReplacePartPhotoUrl());
            }

            if (updatedJob.getRemovableSparePartsPhotoUrl() != null) {
                job.setRemovableSparePartsPhotoUrl(updatedJob.getRemovableSparePartsPhotoUrl());
            }

            if (updatedJob.getTechnicianId() != null && (job.getTechnicianId() == null || !updatedJob.getTechnicianId().equals(job.getTechnicianId()))) {
                job.setTechnicianId(updatedJob.getTechnicianId());
                technicianAssigned = true;
                shouldSendEmail = true;
                Optional<User> tech = userRepository.findById(updatedJob.getTechnicianId());
                if (tech.isPresent()) {
                    technician = tech.get();
                }
            }

            if (updatedJob.getEstimatedCompletion() != null) {
                job.setEstimatedCompletion(updatedJob.getEstimatedCompletion());
            }

            if (updatedJob.getStartDate() != null) {
                job.setStartDate(updatedJob.getStartDate());
            }

            if (updatedJob.getTotalHoursSpent() != null) {
                job.setTotalHoursSpent(updatedJob.getTotalHoursSpent());
            }

            if (updatedJob.getTotalCost() != null) {
                job.setTotalCost(updatedJob.getTotalCost());
            }

            if (updatedJob.getStatusUpdateNote() != null) {
                job.setStatusUpdateNote(updatedJob.getStatusUpdateNote());
                job.setStatusUpdateTime(LocalDateTime.now());
            }

            job.setUpdatedAt(LocalDateTime.now());
            ServiceJob savedJob = serviceJobRepository.save(job);

            // Send email notification if changes were made
            if (shouldSendEmail) {
                try {
                    // Get customer information
                    Optional<Vehicle> vehicle = vehicleRepository.findById(job.getVehicleId());
                    if (vehicle.isPresent()) {
                        Integer customerId = vehicle.get().getCustomerId();
                        Optional<Customer> customer = customerRepository.findById(customerId);
                        if (customer.isPresent() && customer.get().getUser() != null) {
                            User customerUser = customer.get().getUser();

                            if (technicianAssigned && technician != null) {
                                // Send technician assignment emails
                                emailService.sendTechnicianAssignmentEmail(savedJob, technician, customerUser);
                            } else {
                                // Send regular job update email
                                emailService.sendJobUpdateEmail(savedJob, customerUser, updateType);
                            }
                        }
                    }
                } catch (Exception e) {
                    logger.error("Error sending email notification for job update", e);
                    // Don't throw exception, just log it
                }
            }

            return savedJob;
        }

        return null;
    }

    // Delete service job
    public boolean deleteServiceJob(Integer jobId) {
        if (serviceJobRepository.existsById(jobId)) {
            serviceJobRepository.deleteById(jobId);
            return true;
        }
        return false;
    }

    // Archive service job
    public ServiceJob archiveServiceJob(Integer jobId) {
        Optional<ServiceJob> existingJob = serviceJobRepository.findById(jobId);

        if (existingJob.isPresent()) {
            ServiceJob job = existingJob.get();
            job.setIsArchived(true);
            job.setArchivedDate(LocalDateTime.now());
            job.setUpdatedAt(LocalDateTime.now());
            return serviceJobRepository.save(job);
        }

        return null;
    }

    // Restore archived job
    public ServiceJob restoreServiceJob(Integer jobId) {
        Optional<ServiceJob> existingJob = serviceJobRepository.findById(jobId);

        if (existingJob.isPresent()) {
            ServiceJob job = existingJob.get();
            job.setIsArchived(false);
            job.setArchivedDate(null);
            job.setUpdatedAt(LocalDateTime.now());
            return serviceJobRepository.save(job);
        }

        return null;
    }

    // Update task completion and job status
    public void updateTaskCompletion(Integer taskId, Boolean isCompleted) {
        Optional<TaskChecklist> task = taskChecklistRepository.findById(taskId);

        if (task.isPresent()) {
            TaskChecklist checklist = task.get();
            checklist.setIsCompleted(isCompleted);
            if (isCompleted) {
                checklist.setCompletedDate(LocalDateTime.now());
            } else {
                checklist.setCompletedDate(null);
            }
            checklist.setUpdatedAt(LocalDateTime.now());
            taskChecklistRepository.save(checklist);

            // Update job status based on task completion
            updateJobStatusBasedOnTasks(checklist.getJobId());
        }
    }

    // Auto-update job status based on task completion
    private void updateJobStatusBasedOnTasks(Integer jobId) {
        Optional<ServiceJob> job = serviceJobRepository.findById(jobId);
        if (job.isPresent()) {
            List<TaskChecklist> tasks = taskChecklistRepository.findByServiceJobJobId(jobId);
            List<TaskChecklist> incompleteTasks = taskChecklistRepository.findByServiceJobJobIdAndIsCompletedFalse(jobId);

            if (tasks.size() > 0 && incompleteTasks.size() == 0) {
                ServiceJob serviceJob = job.get();
                serviceJob.setStatus(ServiceJob.JobStatus.COMPLETED);
                serviceJob.setCompletionDate(LocalDateTime.now());
                serviceJob.setUpdatedAt(LocalDateTime.now());
                serviceJobRepository.save(serviceJob);

                // Send job completion email to customer
                try {
                    Optional<Vehicle> vehicle = vehicleRepository.findById(serviceJob.getVehicleId());
                    if (vehicle.isPresent()) {
                        Integer customerId = vehicle.get().getCustomerId();
                        Optional<Customer> customer = customerRepository.findById(customerId);
                        if (customer.isPresent() && customer.get().getUser() != null) {
                            emailService.sendJobCompletionEmail(serviceJob, customer.get().getUser());
                        }
                    }
                } catch (Exception e) {
                    logger.error("Error sending job completion email", e);
                }
            }
        }
    }

    /**
     * Helper method to format job status for email
     */
    private String formatStatus(String status) {
        if (status == null) {
            return "UNKNOWN";
        }
        switch (status.toUpperCase()) {
            case "IN_PROGRESS":
                return "In Progress";
            case "COMPLETED":
                return "Completed";
            case "ON_HOLD":
                return "On Hold";
            case "CANCELLED":
                return "Cancelled";
            case "OPEN":
                return "Open";
            default:
                return status;
        }
    }
}
