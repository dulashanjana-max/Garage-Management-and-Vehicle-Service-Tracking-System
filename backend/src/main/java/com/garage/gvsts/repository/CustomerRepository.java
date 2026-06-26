package com.garage.gvsts.repository;

import com.garage.gvsts.entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, Integer> {

    Optional<Customer> findByUserId(Integer userId);

    List<Customer> findAll();

    // Search by customer name (through linked User entity)
    @Query("SELECT c FROM Customer c JOIN c.user u WHERE LOWER(u.fullName) LIKE LOWER(CONCAT('%', :name, '%')) AND (c.isDeleted = false OR c.isDeleted IS NULL)")
    List<Customer> searchByName(@Param("name") String name);

    // Search by vehicle registration number using native query
    @Query(value = "SELECT c.customer_id, c.user_id, c.phone, c.address, c.city, c.postal_code, c.country, c.loyalty_points, c.total_spent, c.preferred_contact_method, c.is_deleted, c.created_at, c.updated_at, c.deleted_at FROM customer c INNER JOIN vehicle v ON v.customer_id = c.customer_id WHERE LOWER(v.vehicle_registration) LIKE LOWER(CONCAT('%', :registration, '%')) AND (c.is_deleted = false OR c.is_deleted IS NULL)", nativeQuery = true)
    List<Customer> searchByVehicleRegistration(@Param("registration") String registration);

    // Find customers by is_deleted status
    @Query("SELECT c FROM Customer c WHERE c.isDeleted = :isDeleted")
    List<Customer> findByIsDeleted(@Param("isDeleted") Boolean isDeleted);
}
