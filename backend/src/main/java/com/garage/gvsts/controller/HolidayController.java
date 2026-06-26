package com.garage.gvsts.controller;

import com.garage.gvsts.service.HolidayService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/holidays")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001"})
public class HolidayController {

    private final HolidayService holidayService;

    public HolidayController(HolidayService holidayService) {
        this.holidayService = holidayService;
    }

    @GetMapping("/upcoming")
    public ResponseEntity<?> getUpcomingHolidays() {
        return ResponseEntity.ok(holidayService.getUpcomingHolidays());
    }

    @GetMapping("/dates")
    public ResponseEntity<?> getHolidayDates(@RequestParam int year) {
        return ResponseEntity.ok(Map.of("dates", holidayService.getHolidayDateSetForYear(year)));
    }

    @PostMapping
    public ResponseEntity<?> addHoliday(@RequestBody HolidayService.HolidayInfo holidayInfo, HttpServletRequest request) {
        String userRole = request.getHeader("X-User-Role");
        if (!"MANAGER".equalsIgnoreCase(userRole)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "error", "Only managers can add holidays"));
        }

        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of("success", true, "holiday", holidayService.addHoliday(holidayInfo)));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    @PutMapping
    public ResponseEntity<?> updateHoliday(@RequestParam String originalDate,
                                           @RequestParam String originalName,
                                           @RequestBody HolidayService.HolidayInfo holidayInfo,
                                           HttpServletRequest request) {
        String userRole = request.getHeader("X-User-Role");
        if (!"MANAGER".equalsIgnoreCase(userRole)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "error", "Only managers can update holidays"));
        }

        try {
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "holiday", holidayService.updateHoliday(originalDate, originalName, holidayInfo)
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }

    @DeleteMapping
    public ResponseEntity<?> deleteHoliday(@RequestParam String date,
                                           @RequestParam String name,
                                           HttpServletRequest request) {
        String userRole = request.getHeader("X-User-Role");
        if (!"MANAGER".equalsIgnoreCase(userRole)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "error", "Only managers can delete holidays"));
        }

        try {
            holidayService.deleteHoliday(date, name);
            return ResponseEntity.ok(Map.of("success", true, "message", "Holiday deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("success", false, "error", e.getMessage()));
        }
    }
}
