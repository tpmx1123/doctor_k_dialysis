import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
  Legend,
} from 'recharts';
import { updateLabValues, getReminderSchedule, saveReminderSchedule } from '../services/reportService';

// Normalize report date from backend (reportDate) or frontend (date / uploadedAt)
const getReportDate = (r) => r?.reportDate ?? r?.date ?? (r?.uploadedAt ? r.uploadedAt.split('T')[0] : null);
const parseReportDate = (r) => {
  const d = getReportDate(r);
  if (!d) return null;
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? null : t;
};

const Dashboard = ({ userData, reports, onUploadNew, onLogout, onEditProfile, onRefreshReports }) => {
  const [alertsExpanded, setAlertsExpanded] = useState(true);
  const [selectedTrend, setSelectedTrend] = useState('creatinine');
  const [editingReport, setEditingReport] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');
  const [reminderSchedule, setReminderSchedule] = useState(null);
  const [showReminderForm, setShowReminderForm] = useState(false);
  const [reminderForm, setReminderForm] = useState({
    lastDialysisDate: '',
    dialysisSessionsPerWeek: 3,
    lastEpoDate: '',
    epoIntervalDays: 7,
    lastLabDrawDate: '',
    lastNephrologistVisitDate: '',
  });
  const [reminderSaving, setReminderSaving] = useState(false);
  const [reminderError, setReminderError] = useState('');

  const fetchReminderSchedule = React.useCallback(() => {
    if (!userData?.id) return;
    getReminderSchedule(userData.id)
      .then((data) => setReminderSchedule(data))
      .catch(() => setReminderSchedule(null));
  }, [userData?.id]);

  useEffect(() => {
    fetchReminderSchedule();
  }, [fetchReminderSchedule]);

  // Use only database (reports) data – no sample data
  const displayReports = React.useMemo(() => {
    const list = reports && reports.length > 0 ? [...reports] : [];
    list.sort((a, b) => {
      const ta = parseReportDate(a)?.getTime();
      const tb = parseReportDate(b)?.getTime();
      if (ta == null && tb == null) return 0;
      if (ta == null) return 1;
      if (tb == null) return -1;
      return ta - tb;
    });
    return list;
  }, [reports]);

  // One report per month (latest only): if Jan uploaded twice, show only the latest Jan report
  const reportsByMonth = React.useMemo(() => {
    const byMonth = new Map(); // key: "YYYY-MM", value: report (latest for that month)
    for (const r of displayReports) {
      const d = parseReportDate(r);
      if (!d) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const existing = byMonth.get(key);
      const rTime = d.getTime();
      const rUploaded = r.uploadedAt ? new Date(r.uploadedAt).getTime() : 0;
      if (!existing) {
        byMonth.set(key, r);
      } else {
        const exTime = parseReportDate(existing)?.getTime() ?? 0;
        const exUploaded = existing.uploadedAt ? new Date(existing.uploadedAt).getTime() : 0;
        const rMax = Math.max(rTime, rUploaded);
        const exMax = Math.max(exTime, exUploaded);
        if (rMax > exMax) byMonth.set(key, r);
      }
    }
    const sorted = Array.from(byMonth.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, r]) => r);
    return sorted;
  }, [displayReports]);

  // Current Health Status: show this month's data when available; otherwise latest report
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const currentMonthReport = reportsByMonth.find((r) => {
    const d = parseReportDate(r);
    if (!d) return false;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return key === currentMonthKey;
  });
  const latestReport = currentMonthReport ?? (reportsByMonth.length > 0 ? reportsByMonth[reportsByMonth.length - 1] : null);
  const latestReportMonthLabel = latestReport ? (() => {
    const d = parseReportDate(latestReport);
    return d ? d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : null;
  })() : null;

  const getStatusColor = (field, value) => {
    if (value === null || value === undefined) return 'gray';
    
    const ranges = {
      creatinine: { good: [0, 2], warning: [2, 6], critical: 6 }, // Critical if > 6
      hemoglobin: { good: [10, 12], warning: [8, 10], critical: 8 }, // Critical if < 8
      potassium: { good: [3.5, 5], warning: [5, 5.5], critical: 5.5 }, // Critical if > 5.5
      calcium: { good: [8.4, 10.2], warning: [8, 8.4], warningHigh: [10.2, 11], critical: 8 }, // In range good; <8 or >11 critical
      egfr: { good: [15, 30], warning: [10, 15], critical: 10 }, // Critical if < 10
      bloodUrea: { good: [0, 50], warning: [50, 100], critical: 100 }, // Critical if > 100
      bun: { good: [0, 20], warning: [20, 50], critical: 50 }, // Critical if > 50
      sodium: { good: [135, 145], warning: [130, 135], critical: 130 }, // Critical if < 130
      ionizedCalcium: { good: [1.1, 1.3], warning: [1.0, 1.1], critical: 1.0 }, // Critical if < 1.0
      ph: { good: [7.35, 7.45], warning: [7.3, 7.35], critical: 7.3 }, // Critical if < 7.3
      hco3: { good: [22, 26], warning: [18, 22], critical: 18 }, // Critical if < 18
      lactate: { good: [0, 2], warning: [2, 4], critical: 4 }, // Critical if > 4
      wbc: { good: [4000, 11000], warning: [11000, 15000], critical: 15000 }, // Critical if > 15000
      platelets: { good: [150000, 450000], warning: [100000, 150000], critical: 100000 }, // Critical if < 100000
    };
    
    if (!ranges[field]) return 'gray';
    const range = ranges[field];
    // Calcium: in range [8.4, 10.2] good; 8–8.4 or 10.2–11 warning; <8 or >11 critical
    if (field === 'calcium') {
      if (value >= range.good[0] && value <= range.good[1]) return 'green';
      if ((range.warning && value >= range.warning[0] && value < range.good[0]) ||
          (range.warningHigh && value > range.good[1] && value <= range.warningHigh[1])) return 'yellow';
      return 'red';
    }
    // For fields where lower is better (egfr, hemoglobin, sodium, ionizedCalcium, ph, hco3, platelets)
    if (['egfr', 'hemoglobin', 'sodium', 'ionizedCalcium', 'ph', 'hco3', 'platelets'].includes(field)) {
      if (value >= range.good[0] && value <= range.good[1]) return 'green';
      if (value >= range.warning[0] && value < range.good[0]) return 'yellow';
      return 'red';
    }
    
    // For fields where higher is worse (creatinine, potassium, bloodUrea, bun, lactate, wbc)
    if (value >= range.good[0] && value <= range.good[1]) return 'green';
    if (value > range.good[1] && value <= range.warning[1]) return 'yellow';
    return 'red';
  };

  const getStatusText = (field, value) => {
    const color = getStatusColor(field, value);
    if (color === 'green') return 'Stable';
    if (color === 'yellow') return 'Needs Attention';
    return 'Critical';
  };

  const getTrend = (field) => {
    if (reportsByMonth.length < 2) return null;
    const current = latestReport[field];
    const previous = reportsByMonth[reportsByMonth.length - 2][field];
    const diff = current - previous;
    const percent = ((diff / previous) * 100).toFixed(1);
    return { diff, percent, direction: diff > 0 ? 'up' : diff < 0 ? 'down' : 'stable' };
  };

  // Chart data for trends - one point per month (latest per month), valid date only
  const trendChartData = React.useMemo(() => {
    return reportsByMonth
      .slice(-8)
      .map((r) => {
        const d = parseReportDate(r);
        const name = d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }) : '—';
        return {
          name,
          _date: d,
          creatinine: r.creatinine,
          hemoglobin: r.hemoglobin,
          egfr: r.egfr,
          potassium: r.potassium,
          bloodUrea: r.bloodUrea,
          sodium: r.sodium,
          calcium: r.calcium,
        };
      })
      .filter((row) => row._date != null);
  }, [reportsByMonth]);

  // AI Insights - expanded with sample insights
  const getAIInsights = () => {
    const insights = [];
    if (!latestReport) {
      return [{ type: 'success', icon: '✅', title: 'No data yet', message: 'Upload a report to see AI insights.' }];
    }

    const creatTrend = getTrend('creatinine');
    if (creatTrend && creatTrend.direction === 'up' && Math.abs(creatTrend.percent) > 5) {
      insights.push({
        type: 'warning',
        icon: '📈',
        title: 'Creatinine Trend',
        message: `Creatinine increased by ${Math.abs(creatTrend.percent)}% from last report. Consider discussing diet and fluid intake with your nephrologist.`,
      });
    }

    if (latestReport.hemoglobin < 10) {
      insights.push({
        type: 'critical',
        icon: '🩸',
        title: 'Hemoglobin Alert',
        message: 'Hemoglobin is below the recommended 10–12 g/dL for dialysis patients. ESA therapy or iron supplementation may be needed.',
      });
    }

    if (latestReport.potassium > 5) {
      insights.push({
        type: 'critical',
        icon: '⚠️',
        title: 'Potassium Level',
        message: 'Potassium is elevated. Restrict high-potassium foods and follow your care team’s diet plan.',
      });
    }

    const egfrTrend = getTrend('egfr');
    if (egfrTrend && egfrTrend.direction === 'down' && Math.abs(egfrTrend.percent) > 5) {
      insights.push({
        type: 'warning',
        icon: '📉',
        title: 'eGFR Trend',
        message: `eGFR decreased by ${Math.abs(egfrTrend.percent)}% from last report. Monitor kidney function with your doctor.`,
      });
    }

    if (latestReport.bloodUrea > 100) {
      insights.push({
        type: 'critical',
        icon: '🧪',
        title: 'Blood Urea Elevated',
        message: `Blood urea is very high (${latestReport.bloodUrea} mg/dL). This indicates severe kidney dysfunction. Discuss dialysis adequacy with your nephrologist immediately.`,
      });
    }

    if (latestReport.bun && latestReport.bun > 50) {
      insights.push({
        type: 'critical',
        icon: '⚠️',
        title: 'BUN Elevated',
        message: `BUN is critically high (${latestReport.bun} mg/dL). This suggests poor kidney function and may require immediate medical attention.`,
      });
    }

    if (latestReport.egfr < 10) {
      insights.push({
        type: 'critical',
        icon: '🫘',
        title: 'Severe Kidney Disease',
        message: `eGFR is extremely low (${latestReport.egfr} mL/min/1.73m²), indicating end-stage kidney disease. Regular dialysis is essential.`,
      });
    }

    if (latestReport.creatinine > 10) {
      insights.push({
        type: 'critical',
        icon: '📊',
        title: 'Very High Creatinine',
        message: `Creatinine is critically elevated (${latestReport.creatinine} mg/dL). This indicates severe kidney damage requiring immediate dialysis.`,
      });
    }

    if (latestReport.hco3 && latestReport.hco3 < 18) {
      insights.push({
        type: 'critical',
        icon: '⚗️',
        title: 'Metabolic Acidosis',
        message: `HCO₃ is dangerously low (${latestReport.hco3} mEq/L), indicating severe metabolic acidosis. Urgent medical evaluation needed.`,
      });
    }

    if (latestReport.ph && latestReport.ph < 7.3) {
      insights.push({
        type: 'critical',
        icon: '🔬',
        title: 'Acidosis Alert',
        message: `Blood pH is critically low (${latestReport.ph}), indicating severe acidosis. Contact your care team immediately.`,
      });
    }

    if (latestReport.lactate && latestReport.lactate > 4) {
      insights.push({
        type: 'critical',
        icon: '⚠️',
        title: 'High Lactate',
        message: `Lactate is elevated (${latestReport.lactate} mmol/L), which may indicate tissue hypoxia or sepsis. Seek immediate medical attention.`,
      });
    }

    if (insights.length === 0) {
      insights.push({
        type: 'success',
        icon: '✅',
        title: 'All Clear',
        message: 'Current values are within acceptable ranges. Keep following your treatment plan and diet.',
      });
    }

    return insights;
  };

  const insights = getAIInsights();

  // Alerts computed from user-filled reminder schedule (last dialysis, EPO, lab, nephrologist)
  const computedAlerts = React.useMemo(() => {
    if (!reminderSchedule) return [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const addDays = (dateStr, days) => {
      if (!dateStr) return null;
      const x = new Date(dateStr);
      if (Number.isNaN(x.getTime())) return null;
      x.setDate(x.getDate() + days);
      return x;
    };
    const formatDue = (due) => {
      if (!due) return { time: '—', urgent: false };
      due.setHours(0, 0, 0, 0);
      const diff = Math.ceil((due - today) / (1000 * 60 * 60 * 24));
      if (diff < 0) return { time: 'Overdue', urgent: true };
      if (diff === 0) return { time: 'Today', urgent: true };
      if (diff === 1) return { time: 'Tomorrow', urgent: true };
      if (diff <= 7) return { time: `${diff} days`, urgent: true };
      return { time: `${diff} days`, urgent: false };
    };
    const sessionsPerWeek = reminderSchedule.dialysisSessionsPerWeek || 3;
    const daysBetweenDialysis = Math.ceil(7 / sessionsPerWeek);
    const nextDialysis = addDays(reminderSchedule.lastDialysisDate, daysBetweenDialysis);
    const nextEpo = addDays(reminderSchedule.lastEpoDate, reminderSchedule.epoIntervalDays || 7);
    const nextLab = addDays(reminderSchedule.lastLabDrawDate, 28);
    const nextNephrologist = addDays(reminderSchedule.lastNephrologistVisitDate, 90);
    return [
      { id: 1, type: 'reminder', title: 'Next dialysis session', desc: `Based on your last session (${sessionsPerWeek}x/week)`, ...formatDue(nextDialysis), icon: '🩺' },
      { id: 2, type: 'medication', title: 'EPO injection due', desc: 'Epoetin alfa - check with nurse', ...formatDue(nextEpo), icon: '💉' },
      { id: 3, type: 'lab', title: 'Monthly lab draw', desc: 'Fasting required. Book at lab', ...formatDue(nextLab), icon: '🔬' },
      { id: 4, type: 'visit', title: 'Nephrologist visit', desc: 'Quarterly follow-up', ...formatDue(nextNephrologist), icon: '👨‍⚕️' },
    ];
  }, [reminderSchedule]);

  const COLORS = { green: '#10b981', yellow: '#f59e0b', red: '#ef4444', teal: '#14b8a6', blue: '#3b82f6' };

  // No reports from database – show empty state
  if (!displayReports || displayReports.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-teal-50/30 to-white flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="w-24 h-24 bg-gradient-to-br from-teal-100 to-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-inner">
            <svg className="w-12 h-12 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">No Reports Yet</h2>
          <p className="text-gray-600 mb-6">Upload your first dialysis report to see trends, AI insights, and alerts.</p>
          <button
            onClick={onUploadNew}
            className="bg-gradient-to-r from-teal-500 to-blue-600 text-white px-8 py-3 rounded-xl font-semibold hover:from-teal-600 hover:to-blue-700 transition-all shadow-lg hover:shadow-xl"
          >
            Upload First Report
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-teal-50/20 to-white">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur border-b border-gray-200/80 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-gradient-to-br from-teal-500 to-blue-600 rounded-xl flex items-center justify-center shadow-md">
                <span className="text-white font-bold text-lg">DK</span>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">Doctor K</h1>
                <p className="text-xs text-gray-500">Dialysis Health Management</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={onUploadNew}
                className="bg-gradient-to-r from-teal-500 to-blue-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:from-teal-600 hover:to-blue-700 transition-all shadow-md flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Upload Report
              </button>
              <button onClick={onLogout} className="p-2.5 rounded-xl text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors" title="Logout">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome & Profile strip – show extracted patient name from report if available */}
        {userData && (
          <div className="mb-8 bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
            <div className="flex flex-wrap justify-between items-start gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-800 mb-1">
                  Hello, {userData.name || latestReport?.patientName || 'User'} 👋
                </h2>
                <p className="text-gray-500 text-sm">
                  {latestReport?.patientName && (userData.name || '') !== latestReport.patientName && (
                    <span className="text-teal-600">Report: {latestReport.patientName} · </span>
                  )}
                  +91 {userData.phone || '—'} · {userData.email || 'No email'}
                </p>
              </div>
              <button
                onClick={onEditProfile}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-teal-500/30 text-teal-600 hover:bg-teal-50 font-medium text-sm transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Edit Profile
              </button>
            </div>
          </div>
        )}

        {/* Current Health Status - KPI cards - Sorted by Risk (Critical first) */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-1">Current Health Status</h2>
          {latestReportMonthLabel && (
            <p className="text-sm text-gray-500 mb-4">
              {currentMonthReport ? `Showing ${latestReportMonthLabel} (this month)` : `Showing latest: ${latestReportMonthLabel}`}
            </p>
          )}
          
          {/* Primary Metrics - Critical ones first */}
          {(() => {
            const primaryFields = [
              { key: 'creatinine', label: 'Creatinine', unit: 'mg/dL' },
              { key: 'egfr', label: 'eGFR', unit: 'mL/min/1.73m²' },
              { key: 'hemoglobin', label: 'Hemoglobin', unit: 'g/dL' },
              { key: 'potassium', label: 'Potassium', unit: 'mEq/L' },
              { key: 'calcium', label: 'Calcium', unit: 'mg/dL' },
              { key: 'bloodUrea', label: 'Blood Urea', unit: 'mg/dL' },
              { key: 'bun', label: 'BUN', unit: 'mg/dL' },
              { key: 'sodium', label: 'Sodium', unit: 'mEq/L' },
              { key: 'hco3', label: 'HCO₃', unit: 'mEq/L' },
            ];

            // Get all fields with their status and sort by risk (critical first, then warning, then stable)
            const fieldsWithStatus = primaryFields
              .map(field => {
                const value = latestReport[field.key];
                if (value === null || value === undefined) return null;
                const status = getStatusColor(field.key, value);
                const statusText = getStatusText(field.key, value);
                const trend = getTrend(field.key);
                const priority = status === 'red' ? 1 : status === 'yellow' ? 2 : 3; // Critical first
                return { ...field, value, status, statusText, trend, priority };
              })
              .filter(f => f !== null)
              .sort((a, b) => a.priority - b.priority); // Sort by priority (critical first)

            return (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {fieldsWithStatus.map((field) => (
                  <div
                    key={field.key}
                    className={`bg-white rounded-2xl shadow-lg p-5 border-l-4 ${
                      field.status === 'green' ? 'border-green-500' : field.status === 'yellow' ? 'border-amber-500' : 'border-red-500'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-sm font-medium text-gray-500">{field.label}</span>
                      <span
                        className={`text-xs font-semibold px-2 py-1 rounded-full ${
                          field.status === 'green' ? 'bg-green-100 text-green-700' : field.status === 'yellow' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {field.statusText}
                      </span>
                    </div>
                    <p className="text-3xl font-bold text-gray-800">{field.value}</p>
                    <p className="text-xs text-gray-500 mt-1">{field.unit}</p>
                    {field.trend && (
                      <p
                        className={`text-sm mt-1 font-medium ${
                          field.trend.direction === 'up' ? 'text-red-600' : field.trend.direction === 'down' ? 'text-green-600' : 'text-gray-500'
                        }`}
                      >
                        {field.trend.direction === 'up' ? '↑' : field.trend.direction === 'down' ? '↓' : '→'} {Math.abs(field.trend.percent)}% vs last
                      </p>
                    )}
                  </div>
                ))}
              </div>
            );
          })()}

          {/* Core Dialysis Biomarkers – one row per month (all biomarkers as in Trends selector) */}
          {reportsByMonth.length > 0 && (
            <div className="mt-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Core Dialysis Biomarkers (by month)</h3>
              <p className="text-xs text-gray-500 mb-2">One report per month; duplicate uploads for the same month show the latest. Click Edit to update values (saved to database).</p>
              <div className="overflow-x-auto rounded-xl border border-gray-200 shadow">
                <table className="min-w-full bg-white text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="px-3 py-3 font-semibold text-gray-700 whitespace-nowrap">Month</th>
                      <th className="px-3 py-3 font-semibold text-gray-700 whitespace-nowrap">Creatinine (mg/dL)</th>
                      <th className="px-3 py-3 font-semibold text-gray-700 whitespace-nowrap">Hemoglobin (g/dL)</th>
                      <th className="px-3 py-3 font-semibold text-gray-700 whitespace-nowrap">eGFR</th>
                      <th className="px-3 py-3 font-semibold text-gray-700 whitespace-nowrap">Potassium (mEq/L)</th>
                      <th className="px-3 py-3 font-semibold text-gray-700 whitespace-nowrap">Calcium (mg/dL)</th>
                      <th className="px-3 py-3 font-semibold text-gray-700 whitespace-nowrap">Blood Urea (mg/dL)</th>
                      <th className="px-3 py-3 font-semibold text-gray-700 whitespace-nowrap">Sodium (mEq/L)</th>
                      <th className="px-3 py-3 font-semibold text-gray-700 w-24">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportsByMonth.map((r, idx) => {
                      const d = parseReportDate(r);
                      const monthLabel = d ? d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '—';
                      return (
                        <tr key={r.reportId ?? r.id ?? idx} className="border-b border-gray-100 hover:bg-gray-50/50">
                          <td className="px-3 py-3 font-medium text-gray-800 whitespace-nowrap">{monthLabel}</td>
                          <td className="px-3 py-3 text-gray-700">{r.creatinine != null ? r.creatinine : '—'}</td>
                          <td className="px-3 py-3 text-gray-700">{r.hemoglobin != null ? r.hemoglobin : '—'}</td>
                          <td className="px-3 py-3 text-gray-700">{r.egfr != null ? r.egfr : '—'}</td>
                          <td className="px-3 py-3 text-gray-700">{r.potassium != null ? r.potassium : '—'}</td>
                          <td className="px-3 py-3 text-gray-700">{r.calcium != null ? r.calcium : '—'}</td>
                          <td className="px-3 py-3 text-gray-700">{r.bloodUrea != null ? r.bloodUrea : '—'}</td>
                          <td className="px-3 py-3 text-gray-700">{r.sodium != null ? r.sodium : '—'}</td>
                          <td className="px-3 py-3">
                            <button
                              type="button"
                              onClick={() => {
                                const dateVal = getReportDate(r);
                                setEditingReport(r);
                                setEditForm({
                                  reportDate: dateVal && dateVal.length >= 10 ? dateVal.slice(0, 10) : '',
                                  creatinine: r.creatinine ?? '',
                                  hemoglobin: r.hemoglobin ?? '',
                                  egfr: r.egfr ?? '',
                                  potassium: r.potassium ?? '',
                                  calcium: r.calcium ?? '',
                                  bloodUrea: r.bloodUrea ?? '',
                                  sodium: r.sodium ?? '',
                                  phosphorus: r.phosphorus ?? '',
                                  albumin: r.albumin ?? '',
                                });
                                setEditError('');
                              }}
                              className="text-teal-600 hover:text-teal-700 font-medium text-sm flex items-center gap-1"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                              Edit
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-gray-500 mt-2">Add more months by uploading reports (images or PDFs). Set the report date when confirming so each row shows the correct month.</p>
            </div>
          )}

          {/* Edit Core Dialysis Biomarkers modal – all biomarkers editable */}
          {editingReport && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto" onClick={() => !editSaving && setEditingReport(null)}>
              <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 my-8 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                <h3 className="text-lg font-bold text-gray-800 mb-2">Edit Core Dialysis Biomarkers</h3>
                <p className="text-xs text-gray-500 mb-4">Change any value and save to update in the database.</p>
                {editError && <p className="text-red-600 text-sm mb-3">{editError}</p>}
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Report Date</label>
                    <input
                      type="date"
                      value={editForm.reportDate ?? ''}
                      onChange={(e) => setEditForm((f) => ({ ...f, reportDate: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  {[
                    { key: 'creatinine', label: 'Creatinine (mg/dL)' },
                    { key: 'hemoglobin', label: 'Hemoglobin (g/dL)' },
                    { key: 'egfr', label: 'eGFR (mL/min/1.73m²)' },
                    { key: 'potassium', label: 'Potassium (mEq/L)' },
                    { key: 'calcium', label: 'Calcium (mg/dL)' },
                    { key: 'bloodUrea', label: 'Blood Urea (mg/dL)' },
                    { key: 'sodium', label: 'Sodium (mEq/L)' },
                    { key: 'phosphorus', label: 'Phosphorus (mg/dL)' },
                    { key: 'albumin', label: 'Albumin (g/dL)' },
                  ].map(({ key, label }) => (
                    <div key={key}>
                      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                      <input
                        type="number"
                        step="0.01"
                        value={editForm[key] ?? ''}
                        onChange={(e) => setEditForm((f) => ({ ...f, [key]: e.target.value === '' ? '' : parseFloat(e.target.value) }))}
                        className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:border-teal-500 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => !editSaving && setEditingReport(null)}
                    className="flex-1 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={editSaving}
                    onClick={async () => {
                      const reportId = editingReport.reportId ?? editingReport.id;
                      if (!reportId) return;
                      setEditSaving(true);
                      setEditError('');
                      try {
                        const payload = {};
                        if (editForm.reportDate) payload.reportDate = editForm.reportDate;
                        const numKeys = ['creatinine', 'hemoglobin', 'egfr', 'potassium', 'calcium', 'bloodUrea', 'sodium', 'phosphorus', 'albumin'];
                        numKeys.forEach((k) => {
                          if (editForm[k] !== '' && editForm[k] != null) payload[k] = Number(editForm[k]);
                        });
                        await updateLabValues(reportId, payload);
                        onRefreshReports?.();
                        setEditingReport(null);
                      } catch (err) {
                        setEditError(err.response?.data?.message || err.message || 'Failed to update');
                      } finally {
                        setEditSaving(false);
                      }
                    }}
                    className="flex-1 py-2.5 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600 disabled:opacity-50"
                  >
                    {editSaving ? 'Saving…' : 'Save to database'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Additional Metrics Section */}
          {latestReport && (latestReport.ionizedCalcium !== undefined || latestReport.ph !== undefined || latestReport.lactate !== undefined) ? (
            <div className="mt-6">
              <h3 className="text-lg font-semibold text-gray-700 mb-3">Additional Lab Values</h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { key: 'ionizedCalcium', label: 'Ionized Calcium', unit: 'mmol/L' },
                  { key: 'ph', label: 'pH', unit: '' },
                  { key: 'lactate', label: 'Lactate', unit: 'mmol/L' },
                  { key: 'wbc', label: 'WBC', unit: '/μL' },
                  { key: 'platelets', label: 'Platelets', unit: '/μL' },
                ]
                  .filter(f => latestReport[f.key] !== undefined && latestReport[f.key] !== null)
                  .map(field => {
                    const value = latestReport[field.key];
                    const status = getStatusColor(field.key, value);
                    const statusText = getStatusText(field.key, value);
                    return (
                      <div
                        key={field.key}
                        className={`bg-white rounded-xl shadow-md p-4 border-l-4 ${
                          status === 'green' ? 'border-green-500' : status === 'yellow' ? 'border-amber-500' : 'border-red-500'
                        }`}
                      >
                        <div className="flex justify-between items-start mb-1">
                          <span className="text-xs font-medium text-gray-500">{field.label}</span>
                          <span
                            className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${
                              status === 'green' ? 'bg-green-100 text-green-700' : status === 'yellow' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {statusText}
                          </span>
                        </div>
                        <p className="text-2xl font-bold text-gray-800">{value}</p>
                        {field.unit && <p className="text-xs text-gray-500">{field.unit}</p>}
                      </div>
                    );
                  })}
              </div>
            </div>
          ) : null}
        </div>

        {/* Trends - Charts */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Trends</h2>
          <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <div className="flex flex-wrap gap-2 mb-4">
              {['creatinine', 'hemoglobin', 'egfr', 'potassium', 'calcium', 'bloodUrea', 'sodium'].map((key) => (
                <button
                  key={key}
                  onClick={() => setSelectedTrend(key)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    selectedTrend === key
                      ? 'bg-teal-500 text-white shadow-md'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {key === 'egfr' ? 'eGFR' : 
                   key === 'bloodUrea' ? 'Blood Urea' : 
                   key.charAt(0).toUpperCase() + key.slice(1)}
                </button>
              ))}
            </div>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }}
                    formatter={(value) => [value, selectedTrend === 'egfr' ? 'eGFR' : selectedTrend]}
                  />
                  <Area
                    type="monotone"
                    dataKey={selectedTrend}
                    stroke="#14b8a6"
                    strokeWidth={2}
                    fill="url(#colorValue)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Bar chart - All metrics comparison */}
          <div className="mt-6 bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Last 4 Reports – Key Metrics</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={trendChartData.slice(-4)}
                  margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis type="number" domain={['auto', 'auto']} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: '12px' }} />
                  <Legend />
                  <Bar dataKey="creatinine" fill="#ef4444" name="Creatinine" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="hemoglobin" fill="#3b82f6" name="Hemoglobin" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="egfr" fill="#8b5cf6" name="eGFR" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="bloodUrea" fill="#f59e0b" name="Blood Urea" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* AI Insights */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-teal-100 text-teal-600 flex items-center justify-center text-sm">🤖</span>
            AI Insights
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {insights.map((insight, index) => (
              <div
                key={index}
                className={`rounded-2xl shadow-md p-5 border-l-4 ${
                  insight.type === 'critical'
                    ? 'bg-red-50 border-red-500'
                    : insight.type === 'warning'
                    ? 'bg-amber-50 border-amber-500'
                    : 'bg-green-50 border-green-500'
                }`}
              >
                <div className="flex gap-3">
                  <span className="text-2xl">{insight.icon}</span>
                  <div>
                    <p className="font-semibold text-gray-800">{insight.title}</p>
                    <p className="text-gray-600 text-sm mt-1">{insight.message}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Alerts & Reminders – after AI Insights; show only when user has filled the reminder form (saved in DB) */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center text-sm">🔔</span>
            Alerts & Reminders
            {reminderSchedule && computedAlerts.length > 0 && (
              <span className="bg-amber-100 text-amber-700 text-xs font-semibold px-2 py-0.5 rounded-full">
                {computedAlerts.filter((a) => a.urgent).length} urgent
              </span>
            )}
          </h2>
          {!reminderSchedule ? (
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 text-center">
              <p className="text-gray-600 mb-4">
                Add your previous session and EPO details so we can show upcoming dialysis, EPO due, monthly lab and nephrologist reminders.
              </p>
              <button
                type="button"
                onClick={() => {
                  setReminderForm({
                    lastDialysisDate: '',
                    dialysisSessionsPerWeek: 3,
                    lastEpoDate: '',
                    epoIntervalDays: 7,
                    lastLabDrawDate: '',
                    lastNephrologistVisitDate: '',
                  });
                  setReminderError('');
                  setShowReminderForm(true);
                }}
                className="bg-gradient-to-r from-teal-500 to-blue-600 text-white px-6 py-3 rounded-xl font-semibold hover:from-teal-600 hover:to-blue-700 transition-all shadow-md"
              >
                Fill reminder form
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between cursor-pointer mb-2" onClick={() => setAlertsExpanded(!alertsExpanded)}>
                <span className="text-sm text-gray-500">Based on your saved details</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const d = (v) => (v && (typeof v === 'string' ? v.slice(0, 10) : v)) || '';
                    setReminderForm({
                      lastDialysisDate: d(reminderSchedule.lastDialysisDate),
                      dialysisSessionsPerWeek: reminderSchedule.dialysisSessionsPerWeek ?? 3,
                      lastEpoDate: d(reminderSchedule.lastEpoDate),
                      epoIntervalDays: reminderSchedule.epoIntervalDays ?? 7,
                      lastLabDrawDate: d(reminderSchedule.lastLabDrawDate),
                      lastNephrologistVisitDate: d(reminderSchedule.lastNephrologistVisitDate),
                    });
                    setReminderError('');
                    setShowReminderForm(true);
                  }}
                  className="text-teal-600 hover:text-teal-700 text-sm font-medium"
                >
                  Edit details
                </button>
              </div>
              {alertsExpanded && (
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {computedAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`bg-white rounded-xl shadow-md border-l-4 overflow-hidden transition-all hover:shadow-lg ${
                        alert.urgent ? 'border-amber-500' : 'border-teal-500/50'
                      }`}
                    >
                      <div className="p-4">
                        <div className="flex items-start gap-3">
                          <span className="text-2xl">{alert.icon}</span>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-800 truncate">{alert.title}</p>
                            <p className="text-sm text-gray-500 mt-0.5">{alert.desc}</p>
                            <p className="text-xs text-teal-600 font-medium mt-2">
                              {alert.time === 'Today' || alert.time === 'Tomorrow' || alert.time === 'Overdue' ? alert.time : alert.time === '—' ? '—' : `In ${alert.time}`}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Reminder form modal – previous session, EPO, lab, nephrologist */}
        {showReminderForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto" onClick={() => !reminderSaving && setShowReminderForm(false)}>
            <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 my-8 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-lg font-bold text-gray-800 mb-1">Reminder details</h3>
              <p className="text-sm text-gray-500 mb-4">Add your previous session and EPO details. We’ll show upcoming dialysis, EPO, lab and nephrologist reminders.</p>
              {reminderError && <p className="text-red-600 text-sm mb-3">{reminderError}</p>}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Last dialysis session date</label>
                  <input
                    type="date"
                    value={reminderForm.lastDialysisDate || ''}
                    onChange={(e) => setReminderForm((f) => ({ ...f, lastDialysisDate: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Dialysis sessions per week</label>
                  <select
                    value={reminderForm.dialysisSessionsPerWeek}
                    onChange={(e) => setReminderForm((f) => ({ ...f, dialysisSessionsPerWeek: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:border-teal-500 focus:outline-none"
                  >
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Last EPO injection date</label>
                  <input
                    type="date"
                    value={reminderForm.lastEpoDate || ''}
                    onChange={(e) => setReminderForm((f) => ({ ...f, lastEpoDate: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Days between EPO injections</label>
                  <input
                    type="number"
                    min={1}
                    value={reminderForm.epoIntervalDays || ''}
                    onChange={(e) => setReminderForm((f) => ({ ...f, epoIntervalDays: e.target.value === '' ? '' : parseInt(e.target.value, 10) }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:border-teal-500 focus:outline-none"
                    placeholder="e.g. 7"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Last monthly lab draw date</label>
                  <input
                    type="date"
                    value={reminderForm.lastLabDrawDate || ''}
                    onChange={(e) => setReminderForm((f) => ({ ...f, lastLabDrawDate: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Last nephrologist visit date</label>
                  <input
                    type="date"
                    value={reminderForm.lastNephrologistVisitDate || ''}
                    onChange={(e) => setReminderForm((f) => ({ ...f, lastNephrologistVisitDate: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => !reminderSaving && setShowReminderForm(false)}
                  className="flex-1 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={reminderSaving}
                  onClick={async () => {
                    if (!userData?.id) return;
                    setReminderSaving(true);
                    setReminderError('');
                    try {
                      const payload = {
                        lastDialysisDate: reminderForm.lastDialysisDate || null,
                        dialysisSessionsPerWeek: reminderForm.dialysisSessionsPerWeek || 3,
                        lastEpoDate: reminderForm.lastEpoDate || null,
                        epoIntervalDays: reminderForm.epoIntervalDays || 7,
                        lastLabDrawDate: reminderForm.lastLabDrawDate || null,
                        lastNephrologistVisitDate: reminderForm.lastNephrologistVisitDate || null,
                      };
                      await saveReminderSchedule(userData.id, payload);
                      fetchReminderSchedule();
                      setShowReminderForm(false);
                    } catch (err) {
                      setReminderError(err.response?.data?.message || err.message || 'Failed to save');
                    } finally {
                      setReminderSaving(false);
                    }
                  }}
                  className="flex-1 py-2.5 rounded-lg bg-teal-500 text-white font-medium hover:bg-teal-600 disabled:opacity-50"
                >
                  {reminderSaving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div>
          <h2 className="text-xl font-bold text-gray-800 mb-4">Quick Actions</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            <button
              onClick={onUploadNew}
              className="bg-white rounded-2xl shadow-lg p-6 text-left hover:shadow-xl transition-all border-2 border-transparent hover:border-teal-500 group"
            >
              <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center text-2xl mb-3 group-hover:bg-teal-500 group-hover:text-white transition-colors">
                📤
              </div>
              <h3 className="font-semibold text-gray-800 mb-1">Upload New Report</h3>
              <p className="text-sm text-gray-500">Add your latest lab results</p>
            </button>
            <button className="bg-white rounded-2xl shadow-lg p-6 text-left hover:shadow-xl transition-all border-2 border-transparent hover:border-teal-500 group">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center text-2xl mb-3 group-hover:bg-blue-500 group-hover:text-white transition-colors">
                📊
              </div>
              <h3 className="font-semibold text-gray-800 mb-1">View History</h3>
              <p className="text-sm text-gray-500">See all past reports</p>
            </button>
            <button className="bg-white rounded-2xl shadow-lg p-6 text-left hover:shadow-xl transition-all border-2 border-transparent hover:border-teal-500 group">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-2xl mb-3 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                🔔
              </div>
              <h3 className="font-semibold text-gray-800 mb-1">Alerts & Reminders</h3>
              <p className="text-sm text-gray-500">Manage notifications</p>
            </button>
          </div>
        </div>

        {/* Disclaimer */}
        <p className="mt-8 text-center text-xs text-gray-400 max-w-2xl mx-auto">
          This dashboard provides decision support only, not diagnosis. Always consult your doctor for medical decisions.
        </p>
      </div>
    </div>
  );
};

export default Dashboard;
