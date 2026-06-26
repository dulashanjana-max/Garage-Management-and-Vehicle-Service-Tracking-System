package com.garage.gvsts.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "vehicle")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Vehicle {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer vehicleId;
    
    @Column(unique = true, nullable = false)
    private String vehicleRegistration;
    
    @Column(nullable = true)
    private Integer customerId;
    
    @Column(nullable = false)
    private String make;
    
    @Column(nullable = false)
    private String model;
    
    @Column(nullable = false)
    private Integer year;
    
    @Column(unique = true)
    private String vin;
    
    private String color;
    
    private String engineType;
    
    @Enumerated(EnumType.STRING)
    private FuelType fuelType = FuelType.PETROL;
    
    @Enumerated(EnumType.STRING)
    private Transmission transmission = Transmission.MANUAL;
    
    private Integer mileage;
    
    private LocalDate lastServiceDate;
    
    private LocalDate nextServiceDate;

    @Column(length = 120)
    private String handoverPersonName;

    @Column(length = 50)
    private String handoverPersonIdCard;
    
    private Boolean isActive = true;
    
    private LocalDateTime createdAt;
    
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
    
    public enum FuelType {
        PETROL, DIESEL, HYBRID, ELECTRIC, LPG
    }
    
    public enum Transmission {
        MANUAL, AUTOMATIC
    }
}
