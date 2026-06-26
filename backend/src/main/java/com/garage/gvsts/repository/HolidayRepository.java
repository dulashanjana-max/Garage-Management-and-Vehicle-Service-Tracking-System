package com.garage.gvsts.repository;

import com.garage.gvsts.entity.Holiday;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface HolidayRepository extends JpaRepository<Holiday, Integer> {
    boolean existsByHolidayDateAndNameIgnoreCase(LocalDate holidayDate, String name);
    Optional<Holiday> findByHolidayDateAndNameIgnoreCase(LocalDate holidayDate, String name);
    List<Holiday> findByHolidayDateGreaterThanEqualOrderByHolidayDateAsc(LocalDate holidayDate);
    List<Holiday> findByHolidayDateBetweenOrderByHolidayDateAsc(LocalDate startDate, LocalDate endDate);

    @Query("SELECT h FROM Holiday h WHERE YEAR(h.holidayDate) = :year ORDER BY h.holidayDate ASC")
    List<Holiday> findByYearOrderByHolidayDateAsc(@Param("year") int year);
}
