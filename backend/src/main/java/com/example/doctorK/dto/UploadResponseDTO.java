package com.example.doctorK.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UploadResponseDTO {
    private String status;
    private String message;
    private Long reportId;
    private Boolean editable;
    private Double confidence;
    private ExtractedLabDTO extractedData;
    /** When multiple files uploaded: list of report IDs */
    private List<Long> reportIds;
    /** When multiple files uploaded: list of extracted lab data (one per file) */
    private List<ExtractedLabDTO> extractedDataList;
}
