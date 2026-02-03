package com.example.doctorK.repository;

import com.example.doctorK.model.LabReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LabReportRepository extends JpaRepository<LabReport, Long> {
    List<LabReport> findByPatientIdOrderByUploadedAtDesc(Long patientId);
    List<LabReport> findByPatientIdAndStatusOrderByUploadedAtDesc(Long patientId, LabReport.ReportStatus status);
}
