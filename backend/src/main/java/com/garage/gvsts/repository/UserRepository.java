package com.garage.gvsts.repository;

import com.garage.gvsts.entity.User;
import com.garage.gvsts.entity.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Integer> {
    Optional<User> findByEmail(String email);
    Optional<User> findByTechnicianId(String technicianId);
    List<User> findByRoleAndIsActiveTrue(UserRole role);
    boolean existsByEmail(String email);
    boolean existsByTechnicianId(String technicianId);
}
