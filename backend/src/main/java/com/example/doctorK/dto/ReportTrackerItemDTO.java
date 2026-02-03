package com.example.doctorK.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/**
 * One report with lab values for the dialysis tracker (longitudinal view).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReportTrackerItemDTO {
    private Long reportId;
    private LocalDate reportDate;
    private String uploadedAt; // ISO string for frontend
    private String patientName;  // Extracted from report
    private Double creatinine;
    private Double bloodUrea;
    private Double hemoglobin;
    private Double potassium;
    private Double egfr;
    private Double sodium;
    private Double phosphorus;
    private Double calcium;
    private Double albumin;
    private Double confidence;
}
