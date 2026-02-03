package com.example.doctorK.dto;

import jakarta.validation.constraints.NotBlank;

import lombok.Data;

@Data
public class OtpVerifyRequest {
    @NotBlank
    private String phoneNumber;

    @NotBlank
    private String code;
}
