import api from './api';

/**
 * Get patient by ID from database.
 */
export const getPatient = async (patientId) => {
  const response = await api.get(`/api/patients/${patientId}`);
  return response.data;
};

/**
 * Update patient details. payload: { name?, phone?, email?, address?, city?, pincode? }
 */
export const updatePatient = async (patientId, payload) => {
  const response = await api.patch(`/api/patients/${patientId}`, payload);
  return response.data;
};

/**
 * Upload one or more report files. files can be a single File or an array/FileList.
 */
export const uploadReport = async (files, patientId) => {
  const formData = new FormData();
  const fileList = Array.isArray(files) ? files : files instanceof FileList ? Array.from(files) : [files];
  fileList.forEach((f) => formData.append('files', f));
  formData.append('patientId', patientId);

  const response = await api.post('/api/reports/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    timeout: 90000, // 90s – ML extraction can be slow
  });

  return response.data;
};

/**
 * Get all reports with lab values for a patient (dialysis tracker).
 * Returns list ordered by report date ascending (oldest first).
 */
export const getReportsByPatient = async (patientId) => {
  const response = await api.get(`/api/reports/patient/${patientId}`);
  return response.data;
};

/**
 * Update report date so the tracker table shows the correct month (e.g. Nov 2025).
 * reportDate: string 'yyyy-MM-dd'
 */
export const updateReportDate = async (reportId, reportDate) => {
  await api.patch(`/api/reports/${reportId}/report-date`, null, {
    params: { reportDate },
  });
};

/**
 * Update lab values for a report (Core Dialysis Biomarkers). Only sent fields are updated.
 * payload: { reportDate?, creatinine?, potassium?, calcium?, hemoglobin?, bloodUrea?, egfr?, sodium?, phosphorus?, albumin? }
 */
export const updateLabValues = async (reportId, payload) => {
  await api.patch(`/api/reports/${reportId}/lab-values`, payload);
};

/**
 * Get reminder schedule for patient (last dialysis, EPO, lab, nephrologist).
 * Returns null if not filled yet (backend returns 204 No Content).
 */
export const getReminderSchedule = async (patientId) => {
  const response = await api.get(`/api/patients/${patientId}/reminder-schedule`);
  if (response.status === 204 || response.data == null || (typeof response.data === 'object' && Object.keys(response.data).length === 0)) return null;
  return response.data;
};

/**
 * Save reminder schedule (form data). Payload: lastDialysisDate, dialysisSessionsPerWeek,
 * lastEpoDate, epoIntervalDays, lastLabDrawDate, lastNephrologistVisitDate (YYYY-MM-DD strings).
 */
export const saveReminderSchedule = async (patientId, payload) => {
  const response = await api.put(`/api/patients/${patientId}/reminder-schedule`, payload);
  return response.data;
};
