import React, { useState } from 'react';

// All lab fields shown in the form – extracted or empty (user can add manually)
const LAB_FIELDS = [
  { key: 'creatinine', label: 'Creatinine', unit: 'mg/dL', showStatus: true },
  { key: 'bloodUrea', label: 'Blood Urea', unit: 'mg/dL', showStatus: false },
  { key: 'egfr', label: 'eGFR', unit: 'mL/min/1.73m²', showStatus: true },
  { key: 'hemoglobin', label: 'Hemoglobin', unit: 'g/dL', showStatus: true },
  { key: 'potassium', label: 'Potassium', unit: 'mEq/L', showStatus: true },
  { key: 'sodium', label: 'Sodium', unit: 'mEq/L', showStatus: false },
  { key: 'phosphorus', label: 'Phosphorus', unit: 'mg/dL', showStatus: false },
  { key: 'calcium', label: 'Calcium', unit: 'mg/dL', showStatus: false },
  { key: 'albumin', label: 'Albumin', unit: 'g/dL', showStatus: false },
];

const DEFAULT_FORM = {
  patientName: '',
  date: '',
  creatinine: '',
  bloodUrea: '',
  egfr: '',
  hemoglobin: '',
  potassium: '',
  sodium: '',
  phosphorus: '',
  calcium: '',
  albumin: '',
};

const AutoForm = ({ extractedData, onConfirm, onReupload }) => {
  const [formData, setFormData] = useState(() => {
    const normalized = { ...DEFAULT_FORM, ...extractedData };
    if (extractedData?.reportDate && !extractedData?.date) {
      normalized.date = extractedData.reportDate;
    }
    if (normalized.date && typeof normalized.date === 'string' && normalized.date.length > 10) {
      normalized.date = normalized.date.split('T')[0];
    }
    return normalized;
  });
  const [errors, setErrors] = useState({});

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.date || !String(formData.date).trim()) {
      newErrors.date = 'Report date is required';
    }
    LAB_FIELDS.forEach(({ key }) => {
      const v = formData[key];
      if (v !== '' && v != null && !isNaN(Number(v)) && Number(v) <= 0) {
        newErrors[key] = 'Must be greater than 0';
      }
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    const payload = { ...formData };
    LAB_FIELDS.forEach(({ key }) => {
      if (payload[key] === '' || payload[key] == null) payload[key] = undefined;
      else if (typeof payload[key] === 'string' && key !== 'patientName') payload[key] = parseFloat(payload[key]);
    });
    if (payload.date && payload.date.length > 10) payload.date = payload.date.split('T')[0];
    onConfirm(payload);
  };

  const getStatusColor = (field, value) => {
    const num = typeof value === 'number' ? value : parseFloat(value);
    if (value === '' || value == null || isNaN(num)) return null;
    const ranges = {
      creatinine: { good: [2, 4], warning: [4, 6], critical: 6 },
      hemoglobin: { good: [10, 12], warning: [8, 10], critical: 8 },
      potassium: { good: [3.5, 5], warning: [5, 5.5], critical: 5.5 },
      egfr: { good: [15, 30], warning: [10, 15], critical: 10 },
    };
    const range = ranges[field];
    if (!range) return null;
    if (num >= range.good[0] && num <= range.good[1]) return 'green';
    if (num >= range.warning[0] && num < range.good[0]) return 'yellow';
    return 'red';
  };

  const getStatusIcon = (color) => {
    if (color === 'green') return '✓';
    if (color === 'yellow') return '⚠';
    return '⚠';
  };

  const numValue = (key) => {
    const v = formData[key];
    if (v === '' || v == null) return '';
    if (typeof v === 'number') return v;
    const n = parseFloat(v);
    return isNaN(n) ? v : n;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-blue-50 to-white p-4">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-1">Review Extracted Data</h2>
              <p className="text-gray-600">Please confirm or edit the values below. Add manually if a value was not extracted.</p>
            </div>
            <button
              type="button"
              onClick={onReupload}
              className="text-gray-600 hover:text-teal-600 transition-colors p-1"
              aria-label="Close"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Patient Name (from report)</label>
              <input
                type="text"
                value={formData.patientName ?? ''}
                onChange={(e) => handleChange('patientName', e.target.value)}
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-teal-500 focus:outline-none"
                placeholder="e.g. Mr. Mohd Abid Hussain"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {LAB_FIELDS.map(({ key, label, unit, showStatus }) => {
                const value = numValue(key);
                const statusColor = showStatus ? getStatusColor(key, value) : null;
                const hasValue = value !== '' && value != null && !isNaN(Number(value));
                return (
                  <div key={key}>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      {label} ({unit})
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.01"
                        value={value}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (raw === '') return handleChange(key, '');
                          const n = parseFloat(raw);
                          handleChange(key, isNaN(n) ? raw : n);
                        }}
                        className={`w-full px-4 py-3 rounded-lg border-2 pr-10 ${
                          errors[key] ? 'border-red-500' : 'border-gray-200'
                        } focus:border-teal-500 focus:outline-none`}
                        placeholder={hasValue ? '' : 'Add manually if not extracted'}
                      />
                      {showStatus && hasValue && statusColor && (
                        <span
                          className={`absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold ${
                            statusColor === 'green' ? 'text-green-600' : statusColor === 'yellow' ? 'text-yellow-600' : 'text-red-600'
                          }`}
                          title={statusColor === 'green' ? 'In range' : statusColor === 'yellow' ? 'Needs attention' : 'Critical'}
                        >
                          {statusColor === 'green' ? '✓' : '⚠'}
                        </span>
                      )}
                    </div>
                    {errors[key] && <p className="text-red-500 text-sm mt-1">{errors[key]}</p>}
                  </div>
                );
              })}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Report Date</label>
                <input
                  type="date"
                  value={formData.date ?? ''}
                  onChange={(e) => handleChange('date', e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                  className={`w-full px-4 py-3 rounded-lg border-2 ${
                    errors.date ? 'border-red-500' : 'border-gray-200'
                  } focus:border-teal-500 focus:outline-none`}
                />
                <p className="text-xs text-gray-500 mt-1">Used for current month / Current Health Status</p>
                {errors.date && <p className="text-red-500 text-sm mt-1">{errors.date}</p>}
              </div>
            </div>

            <div className="flex gap-4 pt-4 border-t">
              <button
                type="button"
                onClick={onReupload}
                className="flex-1 border-2 border-gray-300 text-gray-700 font-semibold py-3 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Re-upload Report
              </button>
              <button
                type="submit"
                className="flex-1 bg-gradient-to-r from-teal-500 to-blue-600 text-white font-semibold py-3 rounded-lg hover:from-teal-600 hover:to-blue-700 transition-all shadow-lg"
              >
                Confirm & Save
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AutoForm;
