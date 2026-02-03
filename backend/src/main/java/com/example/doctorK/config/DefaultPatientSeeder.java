package com.example.doctorK.config;

import com.example.doctorK.model.Patient;
import com.example.doctorK.repository.PatientRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Ensures a default patient exists on startup (for testing). Login: 1234567890 / password123.
 */
@Component
@Slf4j
@RequiredArgsConstructor
public class DefaultPatientSeeder implements ApplicationRunner {

    private final PatientRepository patientRepository;
    private final PasswordEncoder passwordEncoder;

    private static final String DEFAULT_PHONE = "1234567890";
    private static final String DEFAULT_NAME = "Default User";
    private static final String DEFAULT_PASSWORD = "password123";

    @Override
    public void run(ApplicationArguments args) {
        if (patientRepository.findByPhone(DEFAULT_PHONE).isEmpty()) {
            Patient p = new Patient();
            p.setName(DEFAULT_NAME);
            p.setPhone(DEFAULT_PHONE);
            p.setEmail("default@doctork.local");
            p.setPasswordHash(passwordEncoder.encode(DEFAULT_PASSWORD));
            patientRepository.save(p);
            log.info("Created default patient (phone: {}). Login with password: {}", DEFAULT_PHONE, DEFAULT_PASSWORD);
        }
    }
}
