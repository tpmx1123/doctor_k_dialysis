import React, { useState, useRef, useEffect } from 'react';
import { uploadReport } from '../services/reportService';

const MAX_FILE_SIZE_MB = 10;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const ReportUpload = ({ onUploadSuccess, patientId, userData, onGoToDashboard }) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadedFiles, setUploadedFiles] = useState([]); // used for multi-file display
  const [isProcessing, setIsProcessing] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(Array.from(e.target.files));
    }
  };

  const mapExtracted = (d) => ({
    reportId: d?.reportId,
    patientName: d?.patientName,
    creatinine: d?.creatinine,
    bloodUrea: d?.bloodUrea,
    egfr: d?.egfr,
    hemoglobin: d?.hemoglobin,
    potassium: d?.potassium,
    sodium: d?.sodium,
    phosphorus: d?.phosphorus,
    calcium: d?.calcium,
    albumin: d?.albumin,
    date: d?.reportDate || new Date().toISOString().split('T')[0],
    confidence: d?.confidence,
    editable: true,
  });

  const handleFiles = async (fileList) => {
    setUploadError(null);
    const list = Array.isArray(fileList) ? fileList : (fileList instanceof FileList ? Array.from(fileList) : [fileList]);
    const tooLarge = list.find((f) => f.size > MAX_FILE_SIZE_BYTES);
    if (tooLarge) {
      setUploadError(`File "${tooLarge.name}" is too large. Maximum size is ${MAX_FILE_SIZE_MB}MB per file. Please choose a smaller file.`);
      return;
    }
    setUploadedFiles(list);
    setUploadedFile(list.length === 1 ? list[0] : null);
    setIsProcessing(true);

    try {
      const currentPatientId = patientId ?? userData?.id ?? 1;
      const response = await uploadReport(list, currentPatientId);

      if (response.status === 'SUCCESS' && (response.extractedData || (response.extractedDataList && response.extractedDataList.length > 0))) {
        const first = response.extractedDataList?.[0] ?? response.extractedData;
        const extractedData = mapExtracted(first);
        extractedData.reportId = response.reportIds?.[0] ?? response.reportId;
        extractedData.date = first?.reportDate || new Date().toISOString().split('T')[0];

        setIsProcessing(false);
        onUploadSuccess(extractedData, fileList.length === 1 ? fileList[0] : fileList, {
          extractedDataList: response.extractedDataList,
          reportIds: response.reportIds,
        });
      } else {
        throw new Error(response.message || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      setIsProcessing(false);
      const isNetworkError = error.code === 'ERR_NETWORK' || (error.message && error.message.includes('Network Error'));
      const is404 = error.response?.status === 404;
      const isTimeout = error.code === 'ECONNABORTED' || error.message?.includes('timeout');
      let errorMessage = error.response?.data?.message || error.message || 'Failed to upload report. Please try again.';
      if (isTimeout) {
        errorMessage = 'Request timed out. The ML extraction service may be slow or not running. Start it with: cd ml && python -m uvicorn app:app --port 8000';
      } else if (isNetworkError) {
        errorMessage = 'Connection failed or reset. (1) Ensure the backend is running on port 8080. (2) Start the ML service for extraction: cd ml && python -m uvicorn app:app --port 8000';
      } else if (is404) {
        errorMessage = 'Upload endpoint not found (404). Ensure the backend is running on port 8080.';
      } else if (error.response?.status === 400 && error.response?.data?.message) {
        errorMessage = error.response.data.message;
      }
      setUploadError(errorMessage);
    }
  };

  const openCamera = async () => {
    try {
      setCameraError(null);
      setCameraLoading(true);
      setShowCamera(true);
      
      // Request camera access
      const constraints = {
        video: {
          facingMode: { ideal: 'environment' }, // Prefer back camera on mobile
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      };
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      streamRef.current = stream;
      
      // Wait a bit for modal to render, then attach stream
      setTimeout(() => {
        if (videoRef.current && stream) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(err => {
            console.error('Video play error:', err);
            setCameraError('Unable to start camera preview');
          });
        }
        setCameraLoading(false);
      }, 100);
    } catch (error) {
      console.error('Camera error:', error);
      setCameraLoading(false);
      let errorMessage = 'Unable to access camera. ';
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        errorMessage += 'Please allow camera permissions and try again.';
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        errorMessage += 'No camera found. Please use file upload instead.';
      } else {
        errorMessage += 'Please check permissions or use file upload instead.';
      }
      setCameraError(errorMessage);
      setShowCamera(false);
    }
  };

  const closeCamera = () => {
    // Stop all tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setShowCamera(false);
    setCameraError(null);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !streamRef.current) {
      setCameraError('Camera not ready. Please wait...');
      return;
    }

    // Check if video is ready
    if (videoRef.current.readyState !== videoRef.current.HAVE_ENOUGH_DATA) {
      setCameraError('Camera is still loading. Please wait...');
      return;
    }

    try {
      const canvas = document.createElement('canvas');
      const video = videoRef.current;
      
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth || video.clientWidth;
      canvas.height = video.videoHeight || video.clientHeight;
      
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Convert canvas to blob (this creates a PHOTO, not video)
      canvas.toBlob((blob) => {
        if (blob) {
          // Create a file from blob - this is a PHOTO/IMAGE file
          const file = new File([blob], `report-photo-${Date.now()}.jpg`, {
            type: 'image/jpeg',
            lastModified: Date.now()
          });
          
          // Close camera
          closeCamera();
          
          // Process the captured PHOTO
          handleFiles([file]);
        } else {
          setCameraError('Failed to capture photo. Please try again.');
        }
      }, 'image/jpeg', 0.95);
    } catch (error) {
      console.error('Capture error:', error);
      setCameraError('Failed to capture photo. Please try again.');
    }
  };

  // Handle video element when camera modal opens
  useEffect(() => {
    if (showCamera && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(err => {
        console.error('Video play error:', err);
      });
    }
  }, [showCamera]);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-teal-50/30 to-white">
      {/* Top bar: branding + Dashboard link */}
      <header className="bg-white/80 backdrop-blur border-b border-gray-200/80 sticky top-0 z-10 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-blue-600 rounded-xl flex items-center justify-center shadow-md">
              <span className="text-white font-bold">DK</span>
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-800">Doctor K</h1>
              <p className="text-xs text-gray-500">Upload Report</p>
            </div>
          </div>
          {onGoToDashboard && (
            <button
              type="button"
              onClick={onGoToDashboard}
              className="px-4 py-2 rounded-xl bg-teal-500/10 text-teal-700 font-medium hover:bg-teal-500/20 transition-colors text-sm"
            >
              Dashboard
            </button>
          )}
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {/* Page title */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Upload your dialysis report</h2>
          <p className="text-gray-600 text-sm max-w-xl mx-auto">Upload monthly reports as images or PDFs. We’ll extract lab values and add them to your tracker. Confirm the report date on the next step.</p>
        </div>

        {/* Camera Modal */}
        {showCamera && (
          <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-gray-800">Capture Report Photo</h3>
                <button
                  onClick={closeCamera}
                  className="text-gray-600 hover:text-gray-800 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="relative bg-black rounded-lg overflow-hidden mb-4" style={{ aspectRatio: '4/3', minHeight: '300px' }}>
                {cameraLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
                    <div className="text-center">
                      <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                      <p className="text-white text-sm">Starting camera...</p>
                    </div>
                  </div>
                )}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                  style={{ display: cameraLoading ? 'none' : 'block' }}
                  onLoadedMetadata={() => {
                    setCameraLoading(false);
                  }}
                  onError={(e) => {
                    console.error('Video error:', e);
                    setCameraError('Failed to load camera preview');
                    setCameraLoading(false);
                  }}
                />
                {cameraError && !cameraLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-red-50">
                    <div className="text-center px-4">
                      <p className="text-red-600 mb-4">{cameraError}</p>
                      <button
                        onClick={() => {
                          setCameraError(null);
                          fileInputRef.current?.click();
                        }}
                        className="px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors"
                      >
                        Use File Upload Instead
                      </button>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex gap-4">
                <button
                  onClick={closeCamera}
                  className="flex-1 border-2 border-gray-300 text-gray-700 font-semibold py-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={capturePhoto}
                  disabled={cameraLoading || cameraError || !videoRef.current}
                  className="flex-1 bg-gradient-to-r from-teal-500 to-blue-600 text-white font-semibold py-3 rounded-lg hover:from-teal-600 hover:to-blue-700 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {cameraLoading ? 'Loading Camera...' : 'Take Photo'}
                </button>
              </div>
              
              <p className="text-sm text-gray-600 text-center mt-4">
                Position the report clearly in the frame and ensure all text is readable
              </p>
            </div>
          </div>
        )}

        {/* Upload Area */}
        <div
          className={`bg-white rounded-2xl shadow-lg border-2 border-dashed transition-all duration-200 ${
            dragActive ? 'border-teal-500 bg-teal-50/50' : 'border-gray-200 hover:border-teal-300'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          {!uploadedFile && !isProcessing ? (
            <div className="text-center py-14 px-4">
              <div className="w-24 h-24 bg-gradient-to-br from-teal-100 to-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-inner">
                <svg className="w-12 h-12 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Drop your report here</h3>
              <p className="text-gray-500 mb-6">or choose a file / use camera</p>
              
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-6 py-3.5 bg-gradient-to-r from-teal-500 to-blue-600 text-white font-semibold rounded-xl hover:from-teal-600 hover:to-blue-700 transition-all shadow-md hover:shadow-lg"
                >
                  Choose File
                </button>
                <button
                  type="button"
                  onClick={openCamera}
                  className="px-6 py-3.5 bg-white border-2 border-teal-500 text-teal-600 font-semibold rounded-xl hover:bg-teal-50 transition-all flex items-center justify-center gap-2"
                >
                  <span aria-hidden>📷</span> Use Camera
                </button>
              </div>
              
              <p className="text-xs text-gray-500 mt-6">
                Max {MAX_FILE_SIZE_MB}MB per file · Images (JPG, PNG) or PDF
              </p>
              
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf"
                multiple
                onChange={handleFileInput}
                className="hidden"
              />
            </div>
          ) : (
            <div className="text-center py-8">
              {isProcessing && (
                <>
                  <div className="w-16 h-16 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">
                    {uploadedFiles.length > 1 ? `Processing ${uploadedFiles.length} reports...` : 'Processing Report...'}
                  </h3>
                  <p className="text-gray-600">AI is extracting values from your report{uploadedFiles.length > 1 ? 's' : ''}</p>
                  <p className="text-sm text-gray-500 mt-2">This may take a few moments...</p>
                </>
              )}
              {!isProcessing && uploadError && (
                <>
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">Upload Failed</h3>
                  <p className="text-red-600 mb-4">{uploadError}</p>
                  <button
                    onClick={() => {
                      setUploadedFile(null);
                      setUploadedFiles([]);
                      setIsProcessing(false);
                      setUploadError(null);
                    }}
                    className="px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-colors"
                  >
                    Try Again
                  </button>
                </>
              )}
              {!isProcessing && !uploadError && (uploadedFile || uploadedFiles.length > 0) && (
                <>
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">Report(s) Uploaded!</h3>
                  <p className="text-gray-600 mb-4">{uploadedFile ? uploadedFile.name : `${uploadedFiles.length} file(s) selected`}</p>
                  <button
                    onClick={() => {
                      setUploadedFile(null);
                      setUploadedFiles([]);
                      setIsProcessing(false);
                    }}
                    className="text-teal-600 font-semibold hover:text-teal-700"
                  >
                    Upload Another
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Guidelines */}
        <div className="mt-8 bg-white rounded-2xl shadow-md border border-gray-100 p-6">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <span className="text-lg">💡</span> Tips for best results
          </h3>
          <ul className="space-y-2.5 text-sm text-gray-600">
            <li className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center text-xs font-bold">✓</span>
              <span>Use a clear, well-lit image or PDF</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center text-xs font-bold">✓</span>
              <span>Ensure all lab values are visible</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center text-xs font-bold">✓</span>
              <span>Confirm the report date on the next step so it appears under the correct month</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ReportUpload;

