package com.example.doctorK.service;

import com.twilio.exception.ApiException;
import com.twilio.rest.verify.v2.service.Verification;
import com.twilio.rest.verify.v2.service.VerificationCheck;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class TwilioOtpService {

    @Value("${twilio.verify-service-sid}")
    private String verifyServiceSid;

    public void sendOtp(String phoneNumber) {
        try {
            Verification.creator(verifyServiceSid, phoneNumber, "sms").create();
        } catch (ApiException e) {
            throw new RuntimeException("Failed to send OTP: " + e.getMessage(), e);
        }
    }

    public boolean verifyOtp(String phoneNumber, String code) {
        try {
            VerificationCheck check = VerificationCheck.creator(verifyServiceSid, code).setTo(phoneNumber).create();
            return "approved".equalsIgnoreCase(check.getStatus());
        } catch (ApiException e) {
            return false;
        }
    }
}
