package com.garage.gvsts.service;

import com.garage.gvsts.entity.TaskChecklist;
import com.garage.gvsts.entity.ServiceJob;
import com.garage.gvsts.entity.User;
import com.garage.gvsts.entity.Customer;
import com.garage.gvsts.entity.Vehicle;
import com.garage.gvsts.repository.TaskChecklistRepository;
import com.garage.gvsts.repository.ServiceJobRepository;
import com.garage.gvsts.repository.UserRepository;
import com.garage.gvsts.repository.CustomerRepository;
import com.garage.gvsts.repository.VehicleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class TaskChecklistService {
    
    private static final Logger logger = LoggerFactory.getLogger(TaskChecklistService.class);
    
    @Autowired
    private TaskChecklistRepository taskChecklistRepository;
    
    @Autowired
    private ServiceJobRepository serviceJobRepository;
    
    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private CustomerRepository customerRepository;
    
    @Autowired
    private VehicleRepository vehicleRepository;
    
    @Autowired
    private EmailService emailService;
    
    // Get all tasks for a job
    public List<TaskChecklist> getTasksByJobId(Integer jobId) {
        return taskChecklistRepository.findByServiceJobJobId(jobId);
    }
    
    // Get task by ID
    public Optional<TaskChecklist> getTaskById(Integer taskId) {
        return taskChecklistRepository.findById(taskId);
    }
    
    // Create new task
    public TaskChecklist createTask(TaskChecklist task) {
        task.setCreatedAt(LocalDateTime.now());
        task.setUpdatedAt(LocalDateTime.now());
        return taskChecklistRepository.save(task);
    }
    
    // Update task
    public TaskChecklist updateTask(Integer taskId, TaskChecklist updatedTask) {
        Optional<TaskChecklist> existingTask = taskChecklistRepository.findById(taskId);
        
        if (existingTask.isPresent()) {
            TaskChecklist task = existingTask.get();
            boolean shouldSendEmail = false;
            String updateType = "Task Updated";
            
            if (updatedTask.getTaskDescription() != null && !updatedTask.getTaskDescription().equals(task.getTaskDescription())) {
                task.setTaskDescription(updatedTask.getTaskDescription());
                shouldSendEmail = true;
            }
            
            if (updatedTask.getIsCompleted() != null && !updatedTask.getIsCompleted().equals(task.getIsCompleted())) {
                task.setIsCompleted(updatedTask.getIsCompleted());
                if (updatedTask.getIsCompleted()) {
                    task.setCompletedDate(LocalDateTime.now());
                    updateType = "Task Completed";
                } else {
                    task.setCompletedDate(null);
                    updateType = "Task Reopened";
                }
                shouldSendEmail = true;
            }
            
            if (updatedTask.getNotes() != null && !updatedTask.getNotes().equals(task.getNotes())) {
                task.setNotes(updatedTask.getNotes());
                shouldSendEmail = true;
            }
            
            if (updatedTask.getEstimatedDuration() != null) {
                task.setEstimatedDuration(updatedTask.getEstimatedDuration());
            }
            
            if (updatedTask.getTimeSpent() != null) {
                task.setTimeSpent(updatedTask.getTimeSpent());
            }
            
            task.setUpdatedAt(LocalDateTime.now());
            TaskChecklist savedTask = taskChecklistRepository.save(task);
            
            // Send email notification if task was updated
            if (shouldSendEmail && task.getServiceJob() != null) {
                try {
                    ServiceJob job = task.getServiceJob();
                    Optional<Vehicle> vehicle = vehicleRepository.findById(job.getVehicleId());
                    if (vehicle.isPresent()) {
                        Integer customerId = vehicle.get().getCustomerId();
                        Optional<Customer> customer = customerRepository.findById(customerId);
                        if (customer.isPresent() && customer.get().getUser() != null) {
                            User customerUser = customer.get().getUser();
                            emailService.sendTaskUpdateEmail(savedTask, job, customerUser, updateType);
                        }
                    }
                } catch (Exception e) {
                    logger.error("Error sending task update email", e);
                    // Don't throw exception, just log it
                }
            }
            
            return savedTask;
        }
        
        return null;
    }
    
    // Delete task
    public boolean deleteTask(Integer taskId) {
        if (taskChecklistRepository.existsById(taskId)) {
            taskChecklistRepository.deleteById(taskId);
            return true;
        }
        return false;
    }
}
