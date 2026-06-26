package com.garage.gvsts.controller;

import com.garage.gvsts.entity.TaskChecklist;
import com.garage.gvsts.entity.ServiceJob;
import com.garage.gvsts.service.TaskChecklistService;
import com.garage.gvsts.service.ServiceJobService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/tasks")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001"})
public class TaskChecklistController {
    
    @Autowired
    private TaskChecklistService taskChecklistService;
    
    @Autowired
    private ServiceJobService serviceJobService;
    
    // Get all tasks for a job
    @GetMapping("/job/{jobId}")
    public ResponseEntity<List<TaskChecklist>> getTasksByJobId(@PathVariable Integer jobId) {
        List<TaskChecklist> tasks = taskChecklistService.getTasksByJobId(jobId);
        return ResponseEntity.ok(tasks);
    }
    
    // Get task by ID
    @GetMapping("/{id}")
    public ResponseEntity<TaskChecklist> getTaskById(@PathVariable Integer id) {
        Optional<TaskChecklist> task = taskChecklistService.getTaskById(id);
        return task.map(ResponseEntity::ok)
                   .orElseGet(() -> ResponseEntity.notFound().build());
    }
    
    // Create new task
    @PostMapping
    public ResponseEntity<TaskChecklist> createTask(@RequestBody Map<String, Object> request) {
        try {
            // Extract jobId from request
            Integer jobId = null;
            if (request.containsKey("jobId")) {
                jobId = ((Number) request.get("jobId")).intValue();
            }
            
            if (jobId == null) {
                return ResponseEntity.badRequest().build();
            }
            
            // Fetch the ServiceJob
            Optional<ServiceJob> serviceJob = serviceJobService.getJobById(jobId);
            if (serviceJob.isEmpty()) {
                return ResponseEntity.badRequest().build();
            }
            
            // Create task with service job
            TaskChecklist task = new TaskChecklist();
            task.setServiceJob(serviceJob.get());
            task.setTaskDescription((String) request.get("taskDescription"));
            if (request.containsKey("taskOrder")) {
                task.setTaskOrder(((Number) request.get("taskOrder")).intValue());
            }
            if (request.containsKey("isCompleted")) {
                task.setIsCompleted((Boolean) request.get("isCompleted"));
            }
            if (request.containsKey("notes")) {
                task.setNotes((String) request.get("notes"));
            }
            if (request.containsKey("estimatedDuration")) {
                task.setEstimatedDuration(((Number) request.get("estimatedDuration")).intValue());
            }
            
            TaskChecklist createdTask = taskChecklistService.createTask(task);
            return ResponseEntity.status(HttpStatus.CREATED).body(createdTask);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    // Update task
    @PutMapping("/{id}")
    public ResponseEntity<TaskChecklist> updateTask(@PathVariable Integer id, @RequestBody TaskChecklist task) {
        try {
            TaskChecklist updatedTask = taskChecklistService.updateTask(id, task);
            if (updatedTask != null) {
                return ResponseEntity.ok(updatedTask);
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    // Partial update (PATCH)
    @PatchMapping("/{id}")
    public ResponseEntity<TaskChecklist> patchTask(@PathVariable Integer id, @RequestBody TaskChecklist task) {
        try {
            TaskChecklist updatedTask = taskChecklistService.updateTask(id, task);
            if (updatedTask != null) {
                return ResponseEntity.ok(updatedTask);
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    // Toggle task completion status
    @PostMapping("/{id}/toggle")
    public ResponseEntity<TaskChecklist> toggleTaskCompletion(@PathVariable Integer id) {
        try {
            Optional<TaskChecklist> task = taskChecklistService.getTaskById(id);
            if (task.isPresent()) {
                TaskChecklist checklist = task.get();
                Boolean newStatus = !checklist.getIsCompleted();
                serviceJobService.updateTaskCompletion(id, newStatus);
                
                // Fetch updated task
                Optional<TaskChecklist> updatedTask = taskChecklistService.getTaskById(id);
                return updatedTask.map(ResponseEntity::ok)
                                   .orElseGet(() -> ResponseEntity.notFound().build());
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
    
    // Delete task
    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteTask(@PathVariable Integer id) {
        try {
            boolean deleted = taskChecklistService.deleteTask(id);
            if (deleted) {
                Map<String, String> response = new HashMap<>();
                response.put("message", "Task deleted successfully");
                return ResponseEntity.ok(response);
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
}
