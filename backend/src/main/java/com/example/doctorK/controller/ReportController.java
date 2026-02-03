package com.example.doctorK.controller;

import com.example.doctorK.dto.ReportTrackerItemDTO;
import com.example.doctorK.dto.UpdateLabValuesDTO;
import com.example.doctorK.dto.UploadResponseDTO;
import com.example.doctorK.service.ReportService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.format.annotation.DateTimeFormat.ISO;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;
import java.util.Arrays;

@RestController
@RequestMapping("/api/reports")
@Slf4j
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    /**
     * Upload dialysis report(s) (PDF or Image) and extract lab values using ML service.
     * Accepts single or multiple files (param name "files").
     *
     * POST /api/reports/upload
     *
     * @param files One or more report files (PDF or Image)
     * @param patientId Patient ID
     * @return UploadResponseDTO with extracted lab values (single: extractedData; multiple: extractedDataList + reportIds)
     */
    @PostMapping("/upload")
    public ResponseEntity<?> uploadReport(
            @RequestParam("files") MultipartFile[] files,
            @RequestParam("patientId") Long patientId) {

        try {
            List<MultipartFile> fileList = Arrays.asList(files);
            if (fileList.isEmpty() || (fileList.size() == 1 && fileList.get(0).isEmpty())) {
                return ResponseEntity.badRequest()
                    .body(new ErrorResponse("VALIDATION_ERROR", "At least one file is required"));
            }
            log.info("Received upload request for patient ID: {}, {} file(s)", patientId, fileList.size());

            UploadResponseDTO response = fileList.size() == 1
                ? reportService.uploadReport(fileList.get(0), patientId)
                : reportService.uploadReports(fileList, patientId);

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException e) {
            log.error("Invalid request: {}", e.getMessage());
            return ResponseEntity.badRequest()
                .body(new ErrorResponse("VALIDATION_ERROR", e.getMessage()));
        } catch (RuntimeException e) {
            log.error("Upload failed: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("UPLOAD_FAILED", e.getMessage()));
        } catch (Exception e) {
            log.error("Unexpected error during upload", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("INTERNAL_ERROR", "An unexpected error occurred"));
        }
    }

    /**
     * Get all reports with lab values for a patient (dialysis tracker).
     * Returns list ordered by report date ascending (oldest first) for trend charts.
     *
     * GET /api/reports/patient/{patientId}
     */
    @GetMapping("/patient/{patientId}")
    public ResponseEntity<List<ReportTrackerItemDTO>> getReportsForPatient(@PathVariable Long patientId) {
        List<ReportTrackerItemDTO> list = reportService.getReportsForPatient(patientId);
        return ResponseEntity.ok(list);
    }

    /**
     * Update the report date for a report (so the tracker table shows the correct month).
     * PATCH /api/reports/{reportId}/report-date?reportDate=2025-11-15
     */
    @PatchMapping("/{reportId}/report-date")
    public ResponseEntity<Void> updateReportDate(
            @PathVariable Long reportId,
            @RequestParam("reportDate") @DateTimeFormat(iso = ISO.DATE) LocalDate reportDate) {
        reportService.updateReportDate(reportId, reportDate);
        return ResponseEntity.noContent().build();
    }

    /**
     * Update lab values for a report (Core Dialysis Biomarkers). Only sent fields are updated.
     * PATCH /api/reports/{reportId}/lab-values
     */
    @PatchMapping("/{reportId}/lab-values")
    public ResponseEntity<Void> updateLabValues(
            @PathVariable Long reportId,
            @RequestBody UpdateLabValuesDTO dto) {
        reportService.updateLabValues(reportId, dto);
        return ResponseEntity.noContent().build();
    }

    /**
     * Error response DTO
     */
    public static class ErrorResponse {
        private String error;
        private String message;

        public ErrorResponse(String error, String message) {
            this.error = error;
            this.message = message;
        }

        public String getError() {
            return error;
        }

        public void setError(String error) {
            this.error = error;
        }

        public String getMessage() {
            return message;
        }

        public void setMessage(String message) {
            this.message = message;
        }
    }
}
