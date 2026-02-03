package com.example.doctorK.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ConfirmLabDataDTO {
    private Long reportId;
    private Long patientId;
    private Double creatinine;
    private Double bloodUrea;
    private Double hemoglobin;
    private Double potassium;
    private Double egfr;
    private Double sodium;
    private Double phosphorus;
    private Double calcium;
    private Double albumin;
    private LocalDate reportDate;
}
