package com.example.doctorK.controller;

import com.example.doctorK.model.Patient;
import com.example.doctorK.repository.PatientRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/patients")
@Slf4j
public class PatientController {

    private final PatientRepository patientRepository;

    public PatientController(PatientRepository patientRepository) {
        this.patientRepository = patientRepository;
    }

    /**
     * Create or get patient by phone number
     * POST /api/patients/find-or-create
     */
    @PostMapping("/find-or-create")
    public ResponseEntity<?> findOrCreatePatient(@RequestBody(required = false) PatientRequest request) {
        try {
            if (request == null || request.getPhone() == null || request.getPhone().isBlank()) {
                return ResponseEntity.badRequest()
                    .body(new ErrorResponse("VALIDATION_ERROR", "Phone is required"));
            }
            String phone = request.getPhone().trim();

            Optional<Patient> existingPatient = patientRepository.findByPhone(phone);
            if (existingPatient.isPresent()) {
                return ResponseEntity.ok(existingPatient.get());
            }

            // Create new patient
            Patient patient = new Patient();
            patient.setName(request.getName() != null && !request.getName().isBlank() ? request.getName().trim() : "Patient");
            patient.setPhone(phone);
            String email = request.getEmail() != null && !request.getEmail().isBlank() ? request.getEmail().trim() : null;
            patient.setEmail(email != null ? email : ("user-" + phone + "@doctork.local"));
            patient.setAddress(request.getAddress());
            patient.setCity(request.getCity());
            patient.setPincode(request.getPincode());

            Patient savedPatient = patientRepository.save(patient);
            log.info("Created new patient with ID: {}", savedPatient.getId());

            return ResponseEntity.status(HttpStatus.CREATED).body(savedPatient);

        } catch (Exception e) {
            log.error("Error creating/finding patient", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("ERROR", "Failed to create/find patient: " + e.getMessage()));
        }
    }

    /**
     * Get patient by ID. GET /api/patients/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<?> getPatient(@PathVariable Long id) {
        Optional<Patient> patient = patientRepository.findById(id);
        if (patient.isPresent()) {
            return ResponseEntity.ok(patient.get());
        }
        return ResponseEntity.notFound().build();
    }

    /**
     * Update patient details (name, phone, email, address, city, pincode).
     * PATCH /api/patients/{id}
     */
    @PatchMapping("/{id}")
    public ResponseEntity<?> updatePatient(@PathVariable Long id, @RequestBody PatientRequest request) {
        Optional<Patient> opt = patientRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Patient patient = opt.get();
        if (request.getName() != null && !request.getName().isBlank()) {
            patient.setName(request.getName().trim());
        }
        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            patient.setPhone(request.getPhone().trim());
        }
        if (request.getEmail() != null) {
            patient.setEmail(request.getEmail().isBlank() ? null : request.getEmail().trim());
        }
        if (request.getAddress() != null) {
            patient.setAddress(request.getAddress().isBlank() ? null : request.getAddress().trim());
        }
        if (request.getCity() != null) {
            patient.setCity(request.getCity().isBlank() ? null : request.getCity().trim());
        }
        if (request.getPincode() != null) {
            patient.setPincode(request.getPincode().isBlank() ? null : request.getPincode().trim());
        }
        patient = patientRepository.save(patient);
        return ResponseEntity.ok(patient);
    }

    public static class PatientRequest {
        private String name;
        private String phone;
        private String email;
        private String address;
        private String city;
        private String pincode;

        // Getters and setters
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getAddress() { return address; }
        public void setAddress(String address) { this.address = address; }
        public String getCity() { return city; }
        public void setCity(String city) { this.city = city; }
        public String getPincode() { return pincode; }
        public void setPincode(String pincode) { this.pincode = pincode; }
    }

    public static class ErrorResponse {
        private String error;
        private String message;

        public ErrorResponse(String error, String message) {
            this.error = error;
            this.message = message;
        }

        public String getError() { return error; }
        public void setError(String error) { this.error = error; }
        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
    }
}
