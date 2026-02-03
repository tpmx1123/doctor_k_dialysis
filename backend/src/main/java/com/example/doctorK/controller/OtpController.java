package com.example.doctorK.controller;

import com.example.doctorK.dto.OtpSendRequest;
import com.example.doctorK.dto.OtpVerifyRequest;
import com.example.doctorK.service.TwilioOtpService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/otp")
@RequiredArgsConstructor
public class OtpController {

    private final TwilioOtpService otpService;

    @PostMapping("/send")
    public ResponseEntity<?> sendOtp(@Valid @RequestBody OtpSendRequest request) {
        otpService.sendOtp(request.getPhoneNumber());
        return ResponseEntity.ok().body("OTP sent");
    }

    @PostMapping("/verify")
    public ResponseEntity<?> verifyOtp(@Valid @RequestBody OtpVerifyRequest request) {
        boolean valid = otpService.verifyOtp(request.getPhoneNumber(), request.getCode());
        if (valid) {
            return ResponseEntity.ok().body("OTP verified");
        }
        return ResponseEntity.badRequest().body("Invalid OTP");
    }
}
