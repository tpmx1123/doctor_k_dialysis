package com.example.doctorK.service;

import com.example.doctorK.dto.MLResponseDTO;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import jakarta.annotation.PostConstruct;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.concurrent.CompletableFuture;

@Service
@Slf4j
public class MLIntegrationService {

    @Value("${ml.service.url}")
    private String mlServiceUrl;

    @Value("${ml.service.url.multi:http://localhost:8000/api/extract-multi}")
    private String mlServiceUrlMulti;

    @Value("${ml.service.url.pdf.pages:http://localhost:8000/api/extract-pdf-pages}")
    private String mlServiceUrlPdfPages;

    @Value("${ml.service.timeout:180000}")
    private int timeout;

    private RestTemplate restTemplate;

    @PostConstruct
    private void initRestTemplate() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10000);   // 10s connect to ML
        factory.setReadTimeout(timeout);    // configurable read (default 3 min for extraction)
        this.restTemplate = new RestTemplate(factory);
    }

    /**
     * Calls ML service asynchronously to extract lab values from uploaded file
     * @param file The uploaded file (PDF or Image)
     * @param patientId Patient identifier
     * @return CompletableFuture with ML response
     */
    public CompletableFuture<MLResponseDTO> extractLabValues(MultipartFile file, String patientId) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                log.info("Calling ML service for patient: {}, file: {}", patientId, file.getOriginalFilename());

                // Prepare multipart request
                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.MULTIPART_FORM_DATA);

                MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
                
                // Convert MultipartFile to FileSystemResource for ML service
                Path tempFile = Files.createTempFile("ml_upload_", "_" + file.getOriginalFilename());
                file.transferTo(tempFile.toFile());
                
                FileSystemResource fileResource = new FileSystemResource(tempFile.toFile());
                body.add("file", fileResource);
                body.add("patientId", patientId);

                HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

                // Call ML service
                ResponseEntity<MLResponseDTO> response = restTemplate.postForEntity(
                    mlServiceUrl,
                    requestEntity,
                    MLResponseDTO.class
                );

                // Cleanup temp file
                Files.deleteIfExists(tempFile);

                if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                    log.info("ML extraction successful for patient: {}, confidence: {}", 
                        patientId, response.getBody().getConfidence());
                    return response.getBody();
                } else {
                    log.error("ML service returned error status: {}", response.getStatusCode());
                    throw new RuntimeException("ML service returned error status: " + response.getStatusCode());
                }

            } catch (Exception e) {
                log.error("Error calling ML service for patient: {}", patientId, e);
                throw new RuntimeException("Failed to extract lab values from ML service: " + e.getMessage(), e);
            }
        });
    }

    /**
     * Calls ML service with a file path (for temporary files with custom names)
     * @param filePath Path to the file (with temporary name like img_1.jpg, pdf_1.pdf)
     * @param patientId Patient identifier
     * @return CompletableFuture with ML response
     */
    public CompletableFuture<MLResponseDTO> extractLabValuesFromPath(Path filePath, String patientId) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                // Ensure absolute path
                Path absolutePath = filePath.toAbsolutePath().normalize();
                String fileName = absolutePath.getFileName().toString();
                
                // Verify file exists and is readable
                if (!java.nio.file.Files.exists(absolutePath)) {
                    throw new RuntimeException("File does not exist: " + absolutePath);
                }
                if (!java.nio.file.Files.isReadable(absolutePath)) {
                    throw new RuntimeException("File is not readable: " + absolutePath);
                }
                
                long fileSize = java.nio.file.Files.size(absolutePath);
                if (fileSize == 0) {
                    throw new RuntimeException("File is empty: " + absolutePath);
                }
                
                log.info("Calling ML service for patient: {}, file: {} (size: {} bytes, path: {})", 
                    patientId, fileName, fileSize, absolutePath);

                // Prepare multipart request
                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.MULTIPART_FORM_DATA);

                MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
                
                // Use the file directly from path (already has temp name like img_1.jpg, pdf_1.pdf)
                // FileSystemResource will read the file when the request is sent
                FileSystemResource fileResource = new FileSystemResource(absolutePath.toFile());
                body.add("file", fileResource);
                body.add("patientId", patientId);

                HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

                // Call ML service
                ResponseEntity<MLResponseDTO> response = restTemplate.postForEntity(
                    mlServiceUrl,
                    requestEntity,
                    MLResponseDTO.class
                );

                if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                    log.info("ML extraction successful for patient: {}, file: {}, confidence: {}", 
                        patientId, fileName, response.getBody().getConfidence());
                    return response.getBody();
                } else {
                    log.error("ML service returned error status: {}", response.getStatusCode());
                    throw new RuntimeException("ML service returned error status: " + response.getStatusCode());
                }

            } catch (Exception e) {
                log.error("Error calling ML service for patient: {}, file: {}", patientId, filePath, e);
                throw new RuntimeException("Failed to extract lab values from ML service: " + e.getMessage(), e);
            }
        });
    }

    /**
     * Calls ML PDF-all-pages endpoint to extract lab values from every page of a PDF.
     * @param filePath Path to the PDF file
     * @param patientId Patient identifier
     * @return List of ML responses (one per page)
     */
    public CompletableFuture<List<MLResponseDTO>> extractLabValuesFromPathPdfPages(Path filePath, String patientId) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                Path absolutePath = filePath.toAbsolutePath().normalize();
                String fileName = absolutePath.getFileName().toString();
                if (!java.nio.file.Files.exists(absolutePath) || java.nio.file.Files.size(absolutePath) == 0) {
                    throw new RuntimeException("File does not exist or is empty: " + absolutePath);
                }
                log.info("Calling ML PDF-pages service for patient: {}, file: {}", patientId, fileName);

                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.MULTIPART_FORM_DATA);
                MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
                body.add("file", new FileSystemResource(absolutePath.toFile()));
                body.add("patientId", patientId);
                HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

                ResponseEntity<List<MLResponseDTO>> response = restTemplate.exchange(
                    mlServiceUrlPdfPages,
                    HttpMethod.POST,
                    requestEntity,
                    new ParameterizedTypeReference<List<MLResponseDTO>>() {}
                );

                if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                    log.info("ML PDF-pages extraction successful for patient: {}, {} page(s)", patientId, response.getBody().size());
                    return response.getBody();
                }
                throw new RuntimeException("ML PDF-pages service returned error status: " + response.getStatusCode());
            } catch (Exception e) {
                log.error("Error calling ML PDF-pages service for patient: {}", patientId, e);
                throw new RuntimeException("Failed to extract lab values from ML service: " + e.getMessage(), e);
            }
        });
    }

    /**
     * Calls ML multi-file endpoint to extract lab values from multiple files.
     * @param filePaths List of paths to temporary files (e.g. img_1.jpg, img_2.png)
     * @param patientId Patient identifier
     * @return List of ML responses (one per file)
     */
    public CompletableFuture<List<MLResponseDTO>> extractLabValuesFromPaths(List<Path> filePaths, String patientId) {
        return CompletableFuture.supplyAsync(() -> {
            try {
                if (filePaths == null || filePaths.isEmpty()) {
                    throw new IllegalArgumentException("At least one file path is required");
                }
                log.info("Calling ML multi service for patient: {}, {} file(s)", patientId, filePaths.size());

                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.MULTIPART_FORM_DATA);

                MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
                for (Path p : filePaths) {
                    Path absolutePath = p.toAbsolutePath().normalize();
                    if (!java.nio.file.Files.exists(absolutePath) || java.nio.file.Files.size(absolutePath) == 0) {
                        log.warn("Skipping missing or empty file: {}", absolutePath);
                        continue;
                    }
                    body.add("files", new FileSystemResource(absolutePath.toFile()));
                }
                body.add("patientId", patientId);

                HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

                ResponseEntity<List<MLResponseDTO>> response = restTemplate.exchange(
                    mlServiceUrlMulti,
                    HttpMethod.POST,
                    requestEntity,
                    new ParameterizedTypeReference<List<MLResponseDTO>>() {}
                );

                if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                    log.info("ML multi extraction successful for patient: {}, {} result(s)", patientId, response.getBody().size());
                    return response.getBody();
                }
                throw new RuntimeException("ML multi service returned error status: " + response.getStatusCode());
            } catch (Exception e) {
                log.error("Error calling ML multi service for patient: {}", patientId, e);
                throw new RuntimeException("Failed to extract lab values from ML service: " + e.getMessage(), e);
            }
        });
    }

    /**
     * Synchronous version for testing or fallback
     */
    public MLResponseDTO extractLabValuesSync(MultipartFile file, String patientId) {
        try {
            return extractLabValues(file, patientId).get();
        } catch (Exception e) {
            log.error("Synchronous ML extraction failed", e);
            throw new RuntimeException("ML extraction failed: " + e.getMessage(), e);
        }
    }
}
