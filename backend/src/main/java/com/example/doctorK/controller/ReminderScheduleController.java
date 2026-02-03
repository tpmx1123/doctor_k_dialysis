package com.example.doctorK.controller;

import com.example.doctorK.dto.ReminderScheduleDTO;
import com.example.doctorK.model.ReminderSchedule;
import com.example.doctorK.repository.ReminderScheduleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/patients/{patientId}/reminder-schedule")
@RequiredArgsConstructor
@Slf4j
public class ReminderScheduleController {

    private final ReminderScheduleRepository reminderScheduleRepository;

    /**
     * GET reminder schedule for patient. Returns 204 if not filled yet.
     */
    @GetMapping
    public ResponseEntity<ReminderScheduleDTO> getSchedule(@PathVariable Long patientId) {
        Optional<ReminderSchedule> opt = reminderScheduleRepository.findByPatientId(patientId);
        if (opt.isEmpty()) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(toDto(opt.get()));
    }

    /**
     * PUT save/update reminder schedule (form data). User fills form; we save and use for alerts.
     */
    @PutMapping
    public ResponseEntity<ReminderScheduleDTO> saveSchedule(@PathVariable Long patientId, @RequestBody ReminderScheduleDTO dto) {
        Optional<ReminderSchedule> existing = reminderScheduleRepository.findByPatientId(patientId);
        ReminderSchedule entity = existing.orElse(new ReminderSchedule());
        entity.setPatientId(patientId);
        if (dto.getLastDialysisDate() != null) entity.setLastDialysisDate(dto.getLastDialysisDate());
        if (dto.getDialysisSessionsPerWeek() != null) entity.setDialysisSessionsPerWeek(dto.getDialysisSessionsPerWeek());
        if (dto.getLastEpoDate() != null) entity.setLastEpoDate(dto.getLastEpoDate());
        if (dto.getEpoIntervalDays() != null) entity.setEpoIntervalDays(dto.getEpoIntervalDays());
        if (dto.getLastLabDrawDate() != null) entity.setLastLabDrawDate(dto.getLastLabDrawDate());
        if (dto.getLastNephrologistVisitDate() != null) entity.setLastNephrologistVisitDate(dto.getLastNephrologistVisitDate());
        entity = reminderScheduleRepository.save(entity);
        log.info("Saved reminder schedule for patient {}", patientId);
        return ResponseEntity.ok(toDto(entity));
    }

    private static ReminderScheduleDTO toDto(ReminderSchedule e) {
        ReminderScheduleDTO dto = new ReminderScheduleDTO();
        dto.setId(e.getId());
        dto.setPatientId(e.getPatientId());
        dto.setLastDialysisDate(e.getLastDialysisDate());
        dto.setDialysisSessionsPerWeek(e.getDialysisSessionsPerWeek());
        dto.setLastEpoDate(e.getLastEpoDate());
        dto.setEpoIntervalDays(e.getEpoIntervalDays());
        dto.setLastLabDrawDate(e.getLastLabDrawDate());
        dto.setLastNephrologistVisitDate(e.getLastNephrologistVisitDate());
        return dto;
    }
}
