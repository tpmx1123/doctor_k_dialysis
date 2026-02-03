package com.example.doctorK.controller;

import com.example.doctorK.config.JwtUtil;
import com.example.doctorK.model.Patient;
import com.example.doctorK.repository.PatientRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Slf4j
public class AuthController {

    private final PatientRepository patientRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final com.example.doctorK.service.TwilioOtpService otpService;

    /**
     * Login with mobile number and password. Returns JWT (1hr) + patient. Validated from database.
     */
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        if (request.getPhone() == null || request.getPhone().isBlank() || request.getPassword() == null || request.getPassword().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "VALIDATION_ERROR", "message", "Phone and password are required"));
        }
        String phone = request.getPhone().trim().replaceAll("\\D", "");
        if (phone.length() > 10) phone = phone.substring(phone.length() - 10);

        Optional<Patient> opt = patientRepository.findByPhone(phone);
        if (opt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "INVALID_CREDENTIALS", "message", "Invalid mobile number or password"));
        }
        Patient patient = opt.get();
        if (patient.getPasswordHash() == null || patient.getPasswordHash().isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "INVALID_CREDENTIALS", "message", "Invalid mobile number or password"));
        }
        if (!passwordEncoder.matches(request.getPassword(), patient.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "INVALID_CREDENTIALS", "message", "Invalid mobile number or password"));
        }

        String token = jwtUtil.createToken(patient.getId());
        Map<String, Object> body = new HashMap<>();
        body.put("token", token);
        body.put("patient", patient);
        return ResponseEntity.ok(body);
    }

    /**
     * Register with OTP + full profile (name, address, city, pincode, email, phone) + password. Saved to patient table.
     */
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        if (request.getPhone() == null || request.getPhone().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "VALIDATION_ERROR", "message", "Phone is required"));
        }
        if (request.getOtpCode() == null || request.getOtpCode().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "VALIDATION_ERROR", "message", "OTP is required"));
        }
        if (request.getPassword() == null || request.getPassword().length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("error", "VALIDATION_ERROR", "message", "Password must be at least 6 characters"));
        }

        String phone = request.getPhone().trim().replaceAll("\\D", "");
        if (phone.length() > 10) phone = phone.substring(phone.length() - 10);

        boolean otpValid = otpService.verifyOtp("+91" + phone, request.getOtpCode().trim());
        if (!otpValid) {
            return ResponseEntity.badRequest().body(Map.of("error", "INVALID_OTP", "message", "Invalid or expired OTP"));
        }

        if (patientRepository.existsByPhone(phone)) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "USER_EXISTS", "message", "User with this mobile number already exists. Please login."));
        }

        Patient patient = new Patient();
        patient.setPhone(phone);
        patient.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        patient.setName(request.getName() != null && !request.getName().isBlank() ? request.getName().trim() : "Patient");
        patient.setEmail(request.getEmail() != null && !request.getEmail().isBlank() ? request.getEmail().trim() : ("user-" + phone + "@doctork.local"));
        patient.setAddress(request.getAddress() != null ? request.getAddress().trim() : null);
        patient.setCity(request.getCity() != null ? request.getCity().trim() : null);
        patient.setPincode(request.getPincode() != null ? request.getPincode().trim() : null);

        patient = patientRepository.save(patient);
        log.info("Registered new patient with ID: {}", patient.getId());

        String token = jwtUtil.createToken(patient.getId());
        Map<String, Object> body = new HashMap<>();
        body.put("token", token);
        body.put("patient", patient);
        return ResponseEntity.status(HttpStatus.CREATED).body(body);
    }

    public static class LoginRequest {
        private String phone;
        private String password;
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
    }

    public static class RegisterRequest {
        private String phone;
        private String otpCode;
        private String name;
        private String email;
        private String address;
        private String city;
        private String pincode;
        private String password;
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
        public String getOtpCode() { return otpCode; }
        public void setOtpCode(String otpCode) { this.otpCode = otpCode; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getAddress() { return address; }
        public void setAddress(String address) { this.address = address; }
        public String getCity() { return city; }
        public void setCity(String city) { this.city = city; }
        public String getPincode() { return pincode; }
        public void setPincode(String pincode) { this.pincode = pincode; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
    }
}
