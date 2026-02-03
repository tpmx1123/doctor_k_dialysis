package com.example.doctorK.repository;

import com.example.doctorK.model.ReminderSchedule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ReminderScheduleRepository extends JpaRepository<ReminderSchedule, Long> {

    Optional<ReminderSchedule> findByPatientId(Long patientId);
}
