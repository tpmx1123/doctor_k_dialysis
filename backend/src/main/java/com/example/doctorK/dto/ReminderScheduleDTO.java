package com.example.doctorK.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReminderScheduleDTO {

    private Long id;
    private Long patientId;
    private LocalDate lastDialysisDate;
    private Integer dialysisSessionsPerWeek;
    private LocalDate lastEpoDate;
    private Integer epoIntervalDays;
    private LocalDate lastLabDrawDate;
    private LocalDate lastNephrologistVisitDate;
}
