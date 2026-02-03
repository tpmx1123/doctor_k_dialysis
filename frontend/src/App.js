import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import './App.css';
import Login from './components/Login';
import Register from './components/Register';
import UserProfile from './components/UserProfile';
import ReportUpload from './components/ReportUpload';
import AutoForm from './components/AutoForm';
import Dashboard from './components/Dashboard';
import { getReportsByPatient, updateReportDate, getPatient, updatePatient } from './services/reportService';

// Protected Route: require JWT (1hr session); 401 clears token and redirects to login
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

// Main App Content Component
function AppContent() {
  const [reports, setReports] = useState([]);
  const [currentExtractedData, setCurrentExtractedData] = useState(null);
  const [currentUploadMeta, setCurrentUploadMeta] = useState(null);
  const [userData, setUserData] = useState(null);
  const navigate = useNavigate();

  // Load user and reports when token + currentUser exist (JWT session; profile from patient table).
  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('currentUser');
    if (!token || !savedUser) return;
    const user = JSON.parse(savedUser);
    setUserData(user);
    if (!user.id) return;
    getPatient(user.id)
      .then((patient) => {
        const merged = { ...user, ...patient, id: patient.id };
        setUserData(merged);
        localStorage.setItem('currentUser', JSON.stringify(merged));
      })
      .catch(() => {});
    getReportsByPatient(user.id)
      .then((data) => setReports(Array.isArray(data) ? data : []))
      .catch(() => setReports([]));
  }, []);

  const handleLoginSuccess = (user, fromRegister = false) => {
    setUserData(user);
    if (fromRegister) {
      setReports([]);
      navigate('/upload');
      return;
    }
    getReportsByPatient(user.id)
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setReports(list);
        if (list.length === 0) navigate('/upload');
        else navigate('/dashboard');
      })
      .catch(() => {
        setReports([]);
        navigate('/upload');
      });
  };

  const handleProfileSave = async (profileData) => {
    if (userData?.id) {
      try {
        const updated = await updatePatient(userData.id, profileData);
        setUserData(updated);
        localStorage.setItem('currentUser', JSON.stringify(updated));
      } catch (err) {
        console.error('Failed to update profile', err);
        setUserData((prev) => ({ ...prev, ...profileData }));
      }
    } else {
      setUserData((prev) => ({ ...prev, ...profileData }));
    }
    if (reports.length > 0) {
      navigate('/dashboard');
    } else {
      navigate('/upload');
    }
  };

  const handleProfileSkip = () => {
    // Allow skipping, but still go to upload
    navigate('/upload');
  };

  const handleUploadSuccess = (extractedData, file, uploadMeta = null) => {
    setCurrentExtractedData(extractedData);
    setCurrentUploadMeta(uploadMeta || null);
    navigate('/form');
  };

  const handleFormConfirm = (confirmedData) => {
    const toReport = (d) => ({
      ...d,
      id: d.reportId ?? Date.now() + Math.random(),
      uploadedAt: new Date().toISOString(),
    });

    let newReports;
    if (currentUploadMeta?.extractedDataList?.length > 0) {
      const list = currentUploadMeta.extractedDataList.map((d, i) => ({
        reportId: currentUploadMeta.reportIds?.[i],
        patientName: d.patientName,
        creatinine: d.creatinine,
        bloodUrea: d.bloodUrea,
        egfr: d.egfr,
        hemoglobin: d.hemoglobin,
        potassium: d.potassium,
        sodium: d.sodium,
        phosphorus: d.phosphorus,
        calcium: d.calcium,
        albumin: d.albumin,
        date: d.reportDate || new Date().toISOString().split('T')[0],
        confidence: d.confidence,
      }));
      list[0] = { ...confirmedData, reportId: currentUploadMeta.reportIds?.[0] };
      newReports = list.map((d) => toReport(d));
    } else {
      newReports = [toReport(confirmedData)];
    }

    const updatedReports = [...reports, ...newReports];
    setReports(updatedReports);
    setCurrentUploadMeta(null);
    navigate('/dashboard');

    // Save report date to backend so tracker table shows correct month (e.g. Nov 2025)
    const reportIdToUpdate = currentUploadMeta?.reportIds?.[0] ?? confirmedData.reportId;
    const dateStr = confirmedData.date ? (confirmedData.date.includes('T') ? confirmedData.date.split('T')[0] : confirmedData.date) : null;
    if (reportIdToUpdate && dateStr) {
      updateReportDate(reportIdToUpdate, dateStr).catch(() => {});
    }

    // Refetch tracker reports from API so dashboard reflects DB
    if (userData?.id) {
      getReportsByPatient(userData.id)
        .then((data) => setReports(Array.isArray(data) ? data : []))
        .catch(() => {});
    }
  };

  const handleReupload = () => {
    navigate('/upload');
    setCurrentExtractedData(null);
    setCurrentUploadMeta(null);
  };

  const refreshReports = () => {
    if (userData?.id) {
      getReportsByPatient(userData.id)
        .then((data) => setReports(Array.isArray(data) ? data : []))
        .catch(() => setReports([]));
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
    setUserData(null);
    setReports([]);
    navigate('/login');
  };

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login onLoginSuccess={handleLoginSuccess} />} />
      <Route path="/register" element={<Register onLoginSuccess={handleLoginSuccess} />} />
      
      {/* Protected Routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard
              userData={userData}
              reports={reports}
              onUploadNew={() => navigate('/upload')}
              onLogout={handleLogout}
              onEditProfile={() => navigate('/profile')}
              onRefreshReports={refreshReports}
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <UserProfile
              userData={userData}
              onSave={handleProfileSave}
              onSkip={handleProfileSkip}
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/upload"
        element={
          <ProtectedRoute>
            <ReportUpload 
              onUploadSuccess={handleUploadSuccess}
              userData={userData}
              onGoToDashboard={() => navigate('/dashboard')}
            />
          </ProtectedRoute>
        }
      />
      <Route
        path="/form"
        element={
          <ProtectedRoute>
            {currentExtractedData ? (
              <AutoForm
                extractedData={currentExtractedData}
                onConfirm={handleFormConfirm}
                onReupload={handleReupload}
              />
            ) : (
              <Navigate to="/upload" replace />
            )}
          </ProtectedRoute>
        }
      />
      
      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <Router>
      <div className="App">
        <AppContent />
      </div>
    </Router>
  );
}

export default App;
