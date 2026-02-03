package com.example.doctorK.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * User-filled reminder schedule: last dialysis, EPO, lab draw, nephrologist visit.
 * Used to compute upcoming session, EPO due, monthly lab, nephrologist visit.
 */
@Entity
@Table(name = "reminder_schedules", uniqueConstraints = @UniqueConstraint(columnNames = "patient_id"))
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReminderSchedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_id", nullable = false, unique = true)
    private Long patientId;

    /** Last dialysis session date */
    @Column(name = "last_dialysis_date")
    private LocalDate lastDialysisDate;

    /** Dialysis sessions per week (e.g. 3) – used to compute next session */
    @Column(name = "dialysis_sessions_per_week")
    private Integer dialysisSessionsPerWeek;

    /** Last EPO injection date */
    @Column(name = "last_epo_date")
    private LocalDate lastEpoDate;

    /** Days between EPO injections (e.g. 7 for weekly) */
    @Column(name = "epo_interval_days")
    private Integer epoIntervalDays;

    /** Last monthly lab draw date */
    @Column(name = "last_lab_draw_date")
    private LocalDate lastLabDrawDate;

    /** Last nephrologist visit date (quarterly = +90 days from this) */
    @Column(name = "last_nephrologist_visit_date")
    private LocalDate lastNephrologistVisitDate;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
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
}
