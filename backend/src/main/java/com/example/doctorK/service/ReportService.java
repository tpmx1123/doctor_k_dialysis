package com.example.doctorK.service;

import com.example.doctorK.dto.ExtractedLabDTO;
import com.example.doctorK.dto.MLResponseDTO;
import com.example.doctorK.dto.ReportTrackerItemDTO;
import com.example.doctorK.dto.UpdateLabValuesDTO;
import com.example.doctorK.dto.UploadResponseDTO;
import com.example.doctorK.model.LabReport;
import com.example.doctorK.model.LabValues;
import com.example.doctorK.repository.LabReportRepository;
import com.example.doctorK.repository.LabValuesRepository;
import com.example.doctorK.repository.PatientRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicInteger;

@Service
@Slf4j
public class ReportService {

    @Value("${file.upload.dir}")
    private String uploadDir;

    // Counters for temporary file naming
    private static final AtomicInteger imageCounter = new AtomicInteger(1);
    private static final AtomicInteger pdfCounter = new AtomicInteger(1);

    private final LabReportRepository labReportRepository;
    private final LabValuesRepository labValuesRepository;
    private final PatientRepository patientRepository;
    private final MLIntegrationService mlIntegrationService;

    public ReportService(
            LabReportRepository labReportRepository,
            LabValuesRepository labValuesRepository,
            PatientRepository patientRepository,
            MLIntegrationService mlIntegrationService) {
        this.labReportRepository = labReportRepository;
        this.labValuesRepository = labValuesRepository;
        this.patientRepository = patientRepository;
        this.mlIntegrationService = mlIntegrationService;
    }

    /**
     * Uploads a report file, stores it, and calls ML service for extraction
     */
    @Transactional
    public UploadResponseDTO uploadReport(MultipartFile file, Long patientId) {
        try {
            // Validate file
            validateFile(file);

            // Verify patient exists
            if (!patientRepository.existsById(patientId)) {
                throw new RuntimeException("Patient not found with ID: " + patientId);
            }

            // Create upload directories if they don't exist (use absolute paths)
            Path uploadPath = Paths.get(uploadDir).toAbsolutePath().normalize();
            Path tempPath = uploadPath.resolve("temp");
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }
            if (!Files.exists(tempPath)) {
                Files.createDirectories(tempPath);
            }

            String originalFilename = file.getOriginalFilename();
            String contentType = file.getContentType();
            
            // Generate temporary filename (img_1, img_2 for images, pdf_1, pdf_2 for PDFs)
            String tempFileName = generateTempFileName(contentType, originalFilename);
            Path tempFilePath = tempPath.resolve(tempFileName).toAbsolutePath().normalize();
            
            // Save file temporarily with new name (img_1.jpg, pdf_1.pdf, etc.)
            // Ensure we write the file completely before proceeding
            try (var inputStream = file.getInputStream()) {
                Files.copy(inputStream, tempFilePath, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
            }
            
            // Verify file was saved
            if (!Files.exists(tempFilePath) || Files.size(tempFilePath) == 0) {
                throw new IOException("Failed to save temporary file: " + tempFilePath);
            }
            
            log.info("File saved temporarily as: {} (original: {}), size: {} bytes, absolute path: {}", 
                tempFileName, originalFilename, Files.size(tempFilePath), tempFilePath);

            boolean isPdf = originalFilename != null && originalFilename.toLowerCase().endsWith(".pdf")
                || (contentType != null && contentType.equals("application/pdf"));

            if (isPdf) {
                // PDF: extract all pages, create one report + lab values per page
                List<MLResponseDTO> mlResponses;
                try {
                    mlResponses = mlIntegrationService.extractLabValuesFromPathPdfPages(tempFilePath, patientId.toString()).get();
                } catch (Exception e) {
                    log.error("ML PDF-pages extraction failed", e);
                    cleanupTempFile(tempFilePath);
                    String msg = e.getMessage() != null ? e.getMessage() : "";
                    Throwable cause = e.getCause();
                    String causeMsg = cause != null && cause.getMessage() != null ? cause.getMessage() : "";
                    if (msg.contains("Connection refused") || msg.contains("connect") || causeMsg.contains("Connection refused") || causeMsg.toLowerCase().contains("connection refused")) {
                        throw new RuntimeException("Extraction service is not running. Start it with: cd ml && python -m uvicorn app:app --port 8000", e);
                    }
                    throw new RuntimeException("ML extraction failed: " + msg, e);
                }
                if (mlResponses == null || mlResponses.isEmpty()) {
                    cleanupTempFile(tempFilePath);
                    throw new RuntimeException("ML returned no results for PDF");
                }

                String permanentFileName = "report_" + patientId + "_" + System.currentTimeMillis() + getFileExtension(originalFilename);
                Path permanentFilePath = uploadPath.resolve(permanentFileName).toAbsolutePath().normalize();
                moveTempToPermanent(tempFilePath, permanentFilePath, file);

                List<Long> reportIds = new ArrayList<>();
                List<ExtractedLabDTO> extractedDataList = new ArrayList<>();
                for (int i = 0; i < mlResponses.size(); i++) {
                    MLResponseDTO mlResponse = mlResponses.get(i);
                    LabReport labReport = new LabReport();
                    labReport.setPatientId(patientId);
                    labReport.setReportType("LAB");
                    labReport.setFileName(originalFilename + (mlResponses.size() > 1 ? " (page " + (i + 1) + ")" : ""));
                    labReport.setFileSize(file.getSize());
                    labReport.setMimeType(contentType);
                    labReport.setFilePath(permanentFilePath.toString());
                    labReport.setStatus(LabReport.ReportStatus.EXTRACTED);
                    labReport.setConfidence(mlResponse.getConfidence());
                    labReport.setProcessedAt(LocalDateTime.now());
                    labReport = labReportRepository.save(labReport);
                    LabValues labValues = createLabValuesFromMLResponse(mlResponse, labReport.getId(), patientId);
                    labValuesRepository.save(labValues);
                    reportIds.add(labReport.getId());
                    extractedDataList.add(mapToExtractedLabDTO(labValues, mlResponse.getConfidence()));
                }

                UploadResponseDTO response = new UploadResponseDTO();
                response.setStatus("SUCCESS");
                response.setMessage("PDF uploaded: " + mlResponses.size() + " page(s) extracted");
                response.setReportId(reportIds.get(0));
                response.setReportIds(reportIds);
                response.setExtractedData(extractedDataList.get(0));
                response.setExtractedDataList(extractedDataList);
                response.setEditable(true);
                response.setConfidence(extractedDataList.get(0).getConfidence());
                log.info("PDF upload completed. {} page(s), Report IDs: {}, Patient ID: {}", mlResponses.size(), reportIds, patientId);
                return response;
            }

            // Image or single-page: one LabReport, one ML call, one LabValues
            LabReport labReport = new LabReport();
            labReport.setPatientId(patientId);
            labReport.setReportType("LAB");
            labReport.setFileName(originalFilename);
            labReport.setFileSize(file.getSize());
            labReport.setMimeType(contentType);
            labReport.setFilePath(tempFilePath.toString());
            labReport.setStatus(LabReport.ReportStatus.PENDING);
            labReport = labReportRepository.save(labReport);
            log.info("LabReport created in DB with ID: {}, temp file path: {}", labReport.getId(), tempFilePath);

            MLResponseDTO mlResponse;
            try {
                mlResponse = mlIntegrationService.extractLabValuesFromPath(tempFilePath, patientId.toString()).get();
            } catch (Exception e) {
                log.error("ML extraction failed for report ID: {}", labReport.getId(), e);
                labReport.setStatus(LabReport.ReportStatus.FAILED);
                labReportRepository.save(labReport);
                cleanupTempFile(tempFilePath);
                String msg = e.getMessage() != null ? e.getMessage() : "";
                Throwable cause = e.getCause();
                String causeMsg = cause != null && cause.getMessage() != null ? cause.getMessage() : "";
                if (msg.contains("Connection refused") || msg.contains("connect") || causeMsg.contains("Connection refused") || causeMsg.toLowerCase().contains("connection refused")) {
                    throw new RuntimeException("Extraction service is not running. Start it with: cd ml && python -m uvicorn app:app --port 8000", e);
                }
                throw new RuntimeException("ML extraction failed: " + msg, e);
            }

            String permanentFileName = "report_" + patientId + "_" + System.currentTimeMillis() + getFileExtension(originalFilename);
            Path permanentFilePath = uploadPath.resolve(permanentFileName).toAbsolutePath().normalize();
            moveTempToPermanent(tempFilePath, permanentFilePath, file);

            labReport.setFilePath(permanentFilePath.toString());
            labReport.setConfidence(mlResponse.getConfidence());
            labReport.setStatus(LabReport.ReportStatus.EXTRACTED);
            labReport.setProcessedAt(LocalDateTime.now());
            labReportRepository.save(labReport);

            LabValues labValues = createLabValuesFromMLResponse(mlResponse, labReport.getId(), patientId);
            labValuesRepository.save(labValues);

            ExtractedLabDTO extractedData = mapToExtractedLabDTO(labValues, mlResponse.getConfidence());
            UploadResponseDTO response = new UploadResponseDTO();
            response.setStatus("SUCCESS");
            response.setMessage("Report uploaded and processed successfully");
            response.setReportId(labReport.getId());
            response.setEditable(true);
            response.setConfidence(mlResponse.getConfidence());
            response.setExtractedData(extractedData);
            log.info("Report upload completed successfully. Report ID: {}, Patient ID: {}", labReport.getId(), patientId);
            return response;

        } catch (IOException e) {
            log.error("File upload failed", e);
            throw new RuntimeException("Failed to upload file: " + e.getMessage(), e);
        }
    }

    /**
     * Uploads multiple report files, stores them, and calls ML multi endpoint for extraction.
     */
    @Transactional
    public UploadResponseDTO uploadReports(List<MultipartFile> files, Long patientId) {
        if (files == null || files.isEmpty()) {
            throw new IllegalArgumentException("At least one file is required");
        }
        if (files.size() == 1) {
            return uploadReport(files.get(0), patientId);
        }
        try {
            for (MultipartFile f : files) {
                validateFile(f);
            }
            if (!patientRepository.existsById(patientId)) {
                throw new RuntimeException("Patient not found with ID: " + patientId);
            }

            Path uploadPath = Paths.get(uploadDir).toAbsolutePath().normalize();
            Path tempPath = uploadPath.resolve("temp");
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }
            if (!Files.exists(tempPath)) {
                Files.createDirectories(tempPath);
            }

            List<Path> tempFilePaths = new ArrayList<>();
            List<LabReport> labReports = new ArrayList<>();
            List<String> originalFilenames = new ArrayList<>();

            for (MultipartFile file : files) {
                String originalFilename = file.getOriginalFilename();
                String contentType = file.getContentType();
                String tempFileName = generateTempFileName(contentType, originalFilename);
                Path tempFilePath = tempPath.resolve(tempFileName).toAbsolutePath().normalize();
                try (var inputStream = file.getInputStream()) {
                    Files.copy(inputStream, tempFilePath, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
                }
                if (!Files.exists(tempFilePath) || Files.size(tempFilePath) == 0) {
                    throw new IOException("Failed to save temporary file: " + tempFilePath);
                }
                tempFilePaths.add(tempFilePath);
                originalFilenames.add(originalFilename);

                LabReport labReport = new LabReport();
                labReport.setPatientId(patientId);
                labReport.setReportType("LAB");
                labReport.setFileName(originalFilename);
                labReport.setFileSize(file.getSize());
                labReport.setMimeType(contentType);
                labReport.setFilePath(tempFilePath.toString());
                labReport.setStatus(LabReport.ReportStatus.PENDING);
                labReport = labReportRepository.save(labReport);
                labReports.add(labReport);
            }

            List<MLResponseDTO> mlResponses;
            try {
                mlResponses = mlIntegrationService.extractLabValuesFromPaths(tempFilePaths, patientId.toString()).get();
            } catch (Exception e) {
                log.error("ML multi extraction failed", e);
                for (Path p : tempFilePaths) {
                    cleanupTempFile(p);
                }
                for (LabReport r : labReports) {
                    r.setStatus(LabReport.ReportStatus.FAILED);
                    labReportRepository.save(r);
                }
                String msg = e.getMessage() != null ? e.getMessage() : "";
                Throwable cause = e.getCause();
                String causeMsg = cause != null && cause.getMessage() != null ? cause.getMessage() : "";
                if (msg.contains("Connection refused") || msg.contains("connect") || causeMsg.contains("Connection refused") || causeMsg.toLowerCase().contains("connection refused")) {
                    throw new RuntimeException("Extraction service is not running. Start it with: cd ml && python -m uvicorn app:app --port 8000", e);
                }
                throw new RuntimeException("ML extraction failed: " + msg, e);
            }

            if (mlResponses.size() != labReports.size()) {
                log.warn("ML returned {} results for {} files; aligning by index", mlResponses.size(), labReports.size());
            }

            List<Long> reportIds = new ArrayList<>();
            List<ExtractedLabDTO> extractedDataList = new ArrayList<>();

            for (int i = 0; i < labReports.size(); i++) {
                LabReport labReport = labReports.get(i);
                Path tempFilePath = tempFilePaths.get(i);
                String originalFilename = originalFilenames.get(i);
                MLResponseDTO mlResponse = i < mlResponses.size() ? mlResponses.get(i) : mlResponses.get(mlResponses.size() - 1);

                String permanentFileName = "report_" + patientId + "_" + labReport.getId() + "_" + System.currentTimeMillis() + getFileExtension(originalFilename);
                Path permanentFilePath = uploadPath.resolve(permanentFileName).toAbsolutePath().normalize();
                if (Files.exists(tempFilePath) && Files.size(tempFilePath) > 0) {
                    try {
                        Files.move(tempFilePath, permanentFilePath, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
                    } catch (IOException e) {
                        Files.copy(tempFilePath, permanentFilePath, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
                        Files.deleteIfExists(tempFilePath);
                    }
                } else {
                    try (var inputStream = files.get(i).getInputStream()) {
                        Files.copy(inputStream, permanentFilePath, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
                    }
                }

                labReport.setFilePath(permanentFilePath.toString());
                labReport.setConfidence(mlResponse.getConfidence());
                labReport.setStatus(LabReport.ReportStatus.EXTRACTED);
                labReport.setProcessedAt(LocalDateTime.now());
                labReportRepository.save(labReport);

                LabValues labValues = createLabValuesFromMLResponse(mlResponse, labReport.getId(), patientId);
                labValuesRepository.save(labValues);

                reportIds.add(labReport.getId());
                extractedDataList.add(mapToExtractedLabDTO(labValues, mlResponse.getConfidence()));
            }

            UploadResponseDTO response = new UploadResponseDTO();
            response.setStatus("SUCCESS");
            response.setMessage("Reports uploaded and processed successfully (" + files.size() + " file(s))");
            response.setReportId(reportIds.get(0));
            response.setEditable(true);
            response.setConfidence(extractedDataList.get(0).getConfidence());
            response.setExtractedData(extractedDataList.get(0));
            response.setReportIds(reportIds);
            response.setExtractedDataList(extractedDataList);
            return response;
        } catch (IOException e) {
            log.error("Multi file upload failed", e);
            throw new RuntimeException("Failed to upload files: " + e.getMessage(), e);
        }
    }

    /**
     * Returns all reports with lab values for a patient (for dialysis tracker / longitudinal view).
     * Ordered by report date ascending (oldest first) for trend charts.
     */
    public List<ReportTrackerItemDTO> getReportsForPatient(Long patientId) {
        List<LabValues> valuesList = labValuesRepository.findByPatientIdOrderByReportDateDesc(patientId);
        List<ReportTrackerItemDTO> result = new ArrayList<>();
        for (LabValues lv : valuesList) {
            ReportTrackerItemDTO dto = new ReportTrackerItemDTO();
            dto.setReportId(lv.getReportId());
            dto.setReportDate(lv.getReportDate());
            dto.setPatientName(lv.getPatientName());
            labReportRepository.findById(lv.getReportId()).ifPresent(r ->
                dto.setUploadedAt(r.getUploadedAt() != null ? r.getUploadedAt().toString() : null));
            dto.setCreatinine(lv.getCreatinine());
            dto.setBloodUrea(lv.getBloodUrea());
            dto.setHemoglobin(lv.getHemoglobin());
            dto.setPotassium(lv.getPotassium());
            dto.setEgfr(lv.getEgfr());
            dto.setSodium(lv.getSodium());
            dto.setPhosphorus(lv.getPhosphorus());
            dto.setCalcium(lv.getCalcium());
            dto.setAlbumin(lv.getAlbumin());
            labReportRepository.findById(lv.getReportId()).ifPresent(r -> dto.setConfidence(r.getConfidence()));
            result.add(dto);
        }
        // Reverse so oldest first (for trend chart timeline)
        java.util.Collections.reverse(result);
        return result;
    }

    /**
     * Updates the report date for a report's lab values (e.g. when user sets month in the form).
     */
    @Transactional
    public void updateReportDate(Long reportId, LocalDate reportDate) {
        if (reportDate == null) return;
        labValuesRepository.findByReportId(reportId).ifPresent(lv -> {
            lv.setReportDate(reportDate);
            labValuesRepository.save(lv);
        });
    }

    /**
     * Updates lab values for a report (Core Dialysis Biomarkers). Only non-null fields in dto are applied.
     */
    @Transactional
    public void updateLabValues(Long reportId, UpdateLabValuesDTO dto) {
        if (dto == null) return;
        labValuesRepository.findByReportId(reportId).ifPresent(lv -> {
            if (dto.getReportDate() != null) lv.setReportDate(dto.getReportDate());
            if (dto.getCreatinine() != null) lv.setCreatinine(dto.getCreatinine());
            if (dto.getBloodUrea() != null) lv.setBloodUrea(dto.getBloodUrea());
            if (dto.getHemoglobin() != null) lv.setHemoglobin(dto.getHemoglobin());
            if (dto.getPotassium() != null) lv.setPotassium(dto.getPotassium());
            if (dto.getEgfr() != null) lv.setEgfr(dto.getEgfr());
            if (dto.getSodium() != null) lv.setSodium(dto.getSodium());
            if (dto.getPhosphorus() != null) lv.setPhosphorus(dto.getPhosphorus());
            if (dto.getCalcium() != null) lv.setCalcium(dto.getCalcium());
            if (dto.getAlbumin() != null) lv.setAlbumin(dto.getAlbumin());
            lv.setIsConfirmed(true);
            labValuesRepository.save(lv);
        });
    }

    /**
     * Validates uploaded file
     */
    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File is empty or null");
        }

        String contentType = file.getContentType();
        String name = file.getOriginalFilename();
        boolean isImage = contentType != null && contentType.startsWith("image/");
        boolean isPdf = contentType != null && contentType.equals("application/pdf");
        boolean nameEndsWithPdf = name != null && name.toLowerCase().endsWith(".pdf");
        if (!isImage && !isPdf && !nameEndsWithPdf) {
            throw new IllegalArgumentException("Invalid file type. Only images and PDFs are allowed.");
        }

        long fileSize = file.getSize();
        long maxSize = 10 * 1024 * 1024; // 10MB
        if (fileSize > maxSize) {
            throw new IllegalArgumentException("File size exceeds maximum limit of 10MB");
        }
    }

    /**
     * Creates LabValues entity from ML response
     */
    private LabValues createLabValuesFromMLResponse(MLResponseDTO mlResponse, Long reportId, Long patientId) {
        LabValues labValues = new LabValues();
        labValues.setReportId(reportId);
        labValues.setPatientId(patientId);
        labValues.setPatientName(mlResponse.getPatientName());
        labValues.setIsConfirmed(false);

        Map<String, Double> values = mlResponse.getValues();
        if (values != null) {
            labValues.setCreatinine(values.get("creatinine"));
            labValues.setBloodUrea(values.get("bloodUrea"));
            labValues.setHemoglobin(values.get("hemoglobin"));
            labValues.setPotassium(values.get("potassium"));
            labValues.setEgfr(values.get("egfr"));
            labValues.setSodium(values.get("sodium"));
            labValues.setPhosphorus(values.get("phosphorus"));
            labValues.setCalcium(values.get("calcium"));
            labValues.setAlbumin(values.get("albumin"));
        }

        if (mlResponse.getReportDate() != null) {
            labValues.setReportDate(mlResponse.getReportDate());
        } else {
            labValues.setReportDate(LocalDate.now());
        }

        return labValues;
    }

    /**
     * Maps LabValues to ExtractedLabDTO
     */
    private ExtractedLabDTO mapToExtractedLabDTO(LabValues labValues, Double confidence) {
        ExtractedLabDTO dto = new ExtractedLabDTO();
        dto.setPatientName(labValues.getPatientName());
        dto.setCreatinine(labValues.getCreatinine());
        dto.setBloodUrea(labValues.getBloodUrea());
        dto.setHemoglobin(labValues.getHemoglobin());
        dto.setPotassium(labValues.getPotassium());
        dto.setEgfr(labValues.getEgfr());
        dto.setSodium(labValues.getSodium());
        dto.setPhosphorus(labValues.getPhosphorus());
        dto.setCalcium(labValues.getCalcium());
        dto.setAlbumin(labValues.getAlbumin());
        dto.setReportDate(labValues.getReportDate());
        dto.setConfidence(confidence);
        return dto;
    }

    /**
     * Generates temporary filename based on file type
     * Images: img_1.jpg, img_2.png, etc.
     * PDFs: pdf_1.pdf, pdf_2.pdf, etc.
     */
    private String generateTempFileName(String contentType, String originalFilename) {
        String extension = getFileExtension(originalFilename);
        boolean isPdfByName = originalFilename != null && originalFilename.toLowerCase().endsWith(".pdf");
        boolean isPdf = (contentType != null && contentType.equals("application/pdf")) || isPdfByName;

        if (isPdf) {
            int count = pdfCounter.getAndIncrement();
            return "pdf_" + count + (extension.isEmpty() ? ".pdf" : extension);
        } else if (contentType != null && contentType.startsWith("image/")) {
            int count = imageCounter.getAndIncrement();
            return "img_" + count + extension;
        } else {
            int count = imageCounter.getAndIncrement();
            return "file_" + count + extension;
        }
    }

    /**
     * Gets file extension from filename
     */
    private String getFileExtension(String filename) {
        if (filename == null || !filename.contains(".")) {
            return "";
        }
        return filename.substring(filename.lastIndexOf("."));
    }


    /**
     * Move temp file to permanent path; fallback to copy from request if temp is missing.
     */
    private void moveTempToPermanent(Path tempFilePath, Path permanentFilePath, MultipartFile file) throws IOException {
        if (Files.exists(tempFilePath) && Files.size(tempFilePath) > 0) {
            try {
                Files.move(tempFilePath, permanentFilePath, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
                log.info("File moved from temp to permanent: {} (size: {} bytes)", permanentFilePath.getFileName(), Files.size(permanentFilePath));
            } catch (IOException e) {
                log.warn("Failed to move file, trying copy instead: {}", e.getMessage());
                Files.copy(tempFilePath, permanentFilePath, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
                Files.deleteIfExists(tempFilePath);
                log.info("File copied to permanent location: {} (size: {} bytes)", permanentFilePath.getFileName(), Files.size(permanentFilePath));
            }
        } else {
            log.warn("Temp file missing or empty: {}, saving original file directly", tempFilePath);
            try (var inputStream = file.getInputStream()) {
                Files.copy(inputStream, permanentFilePath, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
                log.info("Saved original file to permanent location: {} (size: {} bytes)", permanentFilePath.getFileName(), Files.size(permanentFilePath));
            }
        }
    }

    /**
     * Cleanup temporary file
     */
    private void cleanupTempFile(Path tempFilePath) {
        try {
            if (Files.exists(tempFilePath)) {
                Files.delete(tempFilePath);
                log.info("Temporary file deleted: {}", tempFilePath.getFileName());
            }
        } catch (IOException e) {
            log.warn("Failed to delete temporary file: {}", tempFilePath, e);
        }
    }
}
