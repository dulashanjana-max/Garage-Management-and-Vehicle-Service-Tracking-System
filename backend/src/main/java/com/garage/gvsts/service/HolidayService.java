package com.garage.gvsts.service;

import com.garage.gvsts.entity.Customer;
import com.garage.gvsts.entity.Holiday;
import com.garage.gvsts.entity.User;
import com.garage.gvsts.repository.CustomerRepository;
import com.garage.gvsts.repository.HolidayRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.Month;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class HolidayService {

    public record HolidayInfo(String name, String date, String description) {}

    private final CustomerRepository customerRepository;
    private final HolidayRepository holidayRepository;
    private final EmailService emailService;
    private final Set<String> announcedHolidayDates = ConcurrentHashMap.newKeySet();

    public HolidayService(CustomerRepository customerRepository,
                          HolidayRepository holidayRepository,
                          EmailService emailService) {
        this.customerRepository = customerRepository;
        this.holidayRepository = holidayRepository;
        this.emailService = emailService;
    }

    public List<HolidayInfo> getUpcomingHolidays() {
        LocalDate today = LocalDate.now();
        List<HolidayInfo> holidays = new ArrayList<>();
        holidays.addAll(getHolidaysForYear(today.getYear()));
        holidays.addAll(getHolidaysForYear(today.getYear() + 1));
        holidays.addAll(getCustomUpcomingHolidays(today));

        return holidays.stream()
                .filter(holiday -> LocalDate.parse(holiday.date()).compareTo(today) >= 0)
                .sorted(Comparator.comparing(holiday -> LocalDate.parse(holiday.date())))
                .limit(8)
                .toList();
    }

    public List<HolidayInfo> getHolidaysForYear(int year) {
        List<HolidayInfo> holidays = new ArrayList<>();
        holidays.add(new HolidayInfo("New Year's Day", LocalDate.of(year, Month.JANUARY, 1).toString(), "Garage closed for New Year."));
        holidays.add(new HolidayInfo("Independence Day", LocalDate.of(year, Month.FEBRUARY, 4).toString(), "Reduced service operations."));
        holidays.add(new HolidayInfo("Sinhala & Tamil New Year Eve", LocalDate.of(year, Month.APRIL, 13).toString(), "Limited appointment availability."));
        holidays.add(new HolidayInfo("Sinhala & Tamil New Year", LocalDate.of(year, Month.APRIL, 14).toString(), "Garage closed for New Year holiday."));
        holidays.add(new HolidayInfo("Labour Day", LocalDate.of(year, Month.MAY, 1).toString(), "Garage closed for public holiday."));
        holidays.add(new HolidayInfo("Christmas Day", LocalDate.of(year, Month.DECEMBER, 25).toString(), "Garage closed for Christmas."));
        holidays.sort(Comparator.comparing(holiday -> LocalDate.parse(holiday.date())));
        return holidays;
    }

    public Set<String> getHolidayDateSetForYear(int year) {
        Set<String> dates = new LinkedHashSet<>();
        for (HolidayInfo holiday : getHolidaysForYear(year)) {
            dates.add(holiday.date());
        }
        for (Holiday holiday : holidayRepository.findByYearOrderByHolidayDateAsc(year)) {
            dates.add(holiday.getHolidayDate().toString());
        }
        return dates;
    }

    public HolidayInfo addHoliday(HolidayInfo holidayInfo) {
        if (holidayInfo == null) {
            throw new IllegalArgumentException("Holiday details are required");
        }

        String name = holidayInfo.name() == null ? "" : holidayInfo.name().trim();
        String description = holidayInfo.description() == null ? "" : holidayInfo.description().trim();

        if (name.isEmpty()) {
            throw new IllegalArgumentException("Holiday name is required");
        }
        if (description.isEmpty()) {
            throw new IllegalArgumentException("Holiday description is required");
        }

        LocalDate holidayDate = LocalDate.parse(holidayInfo.date());
        if (holidayDate.isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("Holiday date must be today or later");
        }

        if (holidayRepository.existsByHolidayDateAndNameIgnoreCase(holidayDate, name)) {
            throw new IllegalArgumentException("This holiday is already added to the calendar");
        }

        Holiday holiday = new Holiday();
        holiday.setName(name);
        holiday.setHolidayDate(holidayDate);
        holiday.setDescription(description);
        Holiday savedHoliday = holidayRepository.save(holiday);
        HolidayInfo savedHolidayInfo = toHolidayInfo(savedHoliday);
        announceHoliday(savedHolidayInfo);
        return savedHolidayInfo;
    }

    public HolidayInfo updateHoliday(String originalDate, String originalName, HolidayInfo holidayInfo) {
        Holiday existingHoliday = resolveCustomHoliday(originalDate, originalName);

        if (holidayInfo == null) {
            throw new IllegalArgumentException("Holiday details are required");
        }

        String name = holidayInfo.name() == null ? "" : holidayInfo.name().trim();
        String description = holidayInfo.description() == null ? "" : holidayInfo.description().trim();

        if (name.isEmpty()) {
            throw new IllegalArgumentException("Holiday name is required");
        }
        if (description.isEmpty()) {
            throw new IllegalArgumentException("Holiday description is required");
        }

        LocalDate holidayDate = LocalDate.parse(holidayInfo.date());
        if (holidayDate.isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("Holiday date must be today or later");
        }

        String existingName = existingHoliday.getName() == null ? "" : existingHoliday.getName();
        LocalDate existingDate = existingHoliday.getHolidayDate();
        boolean nameChanged = !existingName.equalsIgnoreCase(name);
        boolean dateChanged = !existingDate.equals(holidayDate);

        if ((nameChanged || dateChanged)
                && holidayRepository.existsByHolidayDateAndNameIgnoreCase(holidayDate, name)) {
            throw new IllegalArgumentException("This holiday is already added to the calendar");
        }

        existingHoliday.setName(name);
        existingHoliday.setHolidayDate(holidayDate);
        existingHoliday.setDescription(description);

        Holiday savedHoliday = holidayRepository.save(existingHoliday);
        HolidayInfo updatedInfo = toHolidayInfo(savedHoliday);

        announcedHolidayDates.add(updatedInfo.date());
        String holidaySummary = String.format(
                "Holiday updated:%n- Old: %s on %s%n- New: %s on %s%nDetails: %s",
                existingName,
                existingDate.format(DateTimeFormatter.ofPattern("MMM dd, yyyy")),
                updatedInfo.name(),
                LocalDate.parse(updatedInfo.date()).format(DateTimeFormatter.ofPattern("MMM dd, yyyy")),
                updatedInfo.description()
        );
        sendHolidayAnnouncementToAllRecipients(holidaySummary);
        return updatedInfo;
    }

    public void deleteHoliday(String date, String name) {
        Holiday existingHoliday = resolveCustomHoliday(date, name);

        HolidayInfo deletedInfo = toHolidayInfo(existingHoliday);
        holidayRepository.delete(existingHoliday);
        announcedHolidayDates.remove(deletedInfo.date());

        String holidaySummary = String.format(
                "Holiday removed:%n- %s on %s%nReason: Holiday removed from calendar.",
                deletedInfo.name(),
                LocalDate.parse(deletedInfo.date()).format(DateTimeFormatter.ofPattern("MMM dd, yyyy"))
        );
        sendHolidayAnnouncementToAllRecipients(holidaySummary);
    }

    private Holiday resolveCustomHoliday(String date, String name) {
        if (date == null || date.isBlank() || name == null || name.isBlank()) {
            throw new IllegalArgumentException("Holiday date and name are required");
        }

        LocalDate holidayDate = LocalDate.parse(date);
        return holidayRepository.findByHolidayDateAndNameIgnoreCase(holidayDate, name.trim())
                .orElseThrow(() -> new IllegalArgumentException("Only custom holidays can be edited or deleted"));
    }

    private List<HolidayInfo> getCustomUpcomingHolidays(LocalDate today) {
        return holidayRepository.findByHolidayDateGreaterThanEqualOrderByHolidayDateAsc(today).stream()
                .map(this::toHolidayInfo)
                .toList();
    }

    private HolidayInfo toHolidayInfo(Holiday holiday) {
        return new HolidayInfo(holiday.getName(), holiday.getHolidayDate().toString(), holiday.getDescription());
    }

    @Scheduled(cron = "0 0 8 * * *")
    public void sendUpcomingHolidayAnnouncements() {
        LocalDate today = LocalDate.now();
        LocalDate endDate = today.plusDays(14);

        List<HolidayInfo> upcoming = getUpcomingHolidays().stream()
                .filter(holiday -> {
                    LocalDate holidayDate = LocalDate.parse(holiday.date());
                    return !holidayDate.isBefore(today) && !holidayDate.isAfter(endDate);
                })
                .filter(holiday -> announcedHolidayDates.add(holiday.date()))
                .toList();

        if (upcoming.isEmpty()) {
            return;
        }

        String holidaySummary = upcoming.stream()
                .map(holiday -> String.format("- %s on %s: %s", holiday.name(), LocalDate.parse(holiday.date()).format(DateTimeFormatter.ofPattern("MMM dd, yyyy")), holiday.description()))
                .reduce((first, second) -> first + System.lineSeparator() + second)
                .orElse("");

        sendHolidayAnnouncementToAllRecipients(holidaySummary);
    }

    private void announceHoliday(HolidayInfo holiday) {
        announcedHolidayDates.add(holiday.date());
        String holidaySummary = String.format(
                "- %s on %s: %s",
                holiday.name(),
                LocalDate.parse(holiday.date()).format(DateTimeFormatter.ofPattern("MMM dd, yyyy")),
                holiday.description()
        );
        sendHolidayAnnouncementToAllRecipients(holidaySummary);
    }

    private void sendHolidayAnnouncementToAllRecipients(String holidaySummary) {
        for (Customer customer : customerRepository.findAll()) {
            User customerUser = customer.getUser();
            if (customerUser != null) {
                emailService.sendHolidayAnnouncementEmail(customerUser, holidaySummary);
            }
        }
    }
}
