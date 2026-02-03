package com.example.doctorK.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/**
 * DTO for updating lab values for a report (Core Dialysis Biomarkers).
 * Only non-null fields are applied.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateLabValuesDTO {
    private LocalDate reportDate;
    private Double creatinine;
    private Double bloodUrea;
    private Double hemoglobin;
    private Double potassium;
    private Double egfr;
    private Double sodium;
    private Double phosphorus;
    private Double calcium;
    private Double albumin;
}
