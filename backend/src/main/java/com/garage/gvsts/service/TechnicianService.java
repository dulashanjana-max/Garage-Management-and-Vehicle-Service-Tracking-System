package com.garage.gvsts.service;

import com.garage.gvsts.entity.Technician;
import com.garage.gvsts.entity.User;
import com.garage.gvsts.entity.UserRole;
import com.garage.gvsts.repository.TechnicianRepository;
import com.garage.gvsts.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class TechnicianService {
    
    @Autowired
    private TechnicianRepository technicianRepository;

    @Autowired
    private UserRepository userRepository;
    
    // Get all technicians
    @Transactional
    public List<Technician> getAllTechnicians() {
        synchronizeMechanicUsers();
        return technicianRepository.findAll();
    }
    
    // Get available technicians only
    @Transactional
    public List<Technician> getAvailableTechnicians() {
        synchronizeMechanicUsers();
        return technicianRepository.findByIsAvailableTrue();
    }
    
    // Get technician by ID
    public Optional<Technician> getTechnicianById(Integer id) {
        if (id == null) {
            return Optional.empty();
        }
        return technicianRepository.findById(id);
    }
    
    // Check if technician exists
    public boolean technicianExists(Integer technicianId) {
        return technicianId != null && technicianRepository.existsById(technicianId);
    }

    private void synchronizeMechanicUsers() {
        List<User> mechanicUsers = userRepository.findByRoleAndIsActiveTrue(UserRole.MECHANIC);

        for (User mechanicUser : mechanicUsers) {
            if (technicianRepository.findByUserId(mechanicUser.getUserId()).isPresent()) {
                continue;
            }

            Technician technician = new Technician();
            technician.setUserId(mechanicUser.getUserId());
            technician.setSpecialization("General Service");
            technician.setIsAvailable(true);
            technician.setTotalHoursWorked(0);
            technicianRepository.save(technician);
        }
    }
}
