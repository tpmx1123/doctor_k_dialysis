package com.example.doctorK.repository;

import com.example.doctorK.model.LabValues;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface LabValuesRepository extends JpaRepository<LabValues, Long> {
    List<LabValues> findByPatientIdOrderByReportDateDesc(Long patientId);
    Optional<LabValues> findByReportId(Long reportId);
    List<LabValues> findByPatientIdAndReportDateBetween(Long patientId, LocalDate startDate, LocalDate endDate);
}
