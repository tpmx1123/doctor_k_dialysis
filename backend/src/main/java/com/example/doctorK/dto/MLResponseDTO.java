package com.example.doctorK.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MLResponseDTO {
    private String patientId;
    private String patientName;  // Extracted from report (e.g. "Mr. Mohd Abid Hussain")
    private LocalDate reportDate; // Extracted from report (YYYY-MM-DD) for correct month storage
    private String reportType;
    private Double confidence;
    private Map<String, Double> values;
    private String message;
    private String status;
}
