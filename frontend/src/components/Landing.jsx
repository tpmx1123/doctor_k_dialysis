import React, { useState } from 'react';
import { sendOtp, verifyOtp } from '../services/otpService';

const Landing = ({ onLoginSuccess }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [showOTP, setShowOTP] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);

  const handlePhoneSubmit = async (e) => {
    e.preventDefault();
    if (phoneNumber.length === 10) {
      setIsLoading(true);
      try {
        await sendOtp(`+91${phoneNumber}`);
        setShowOTP(true);
      } catch (err) {
        alert(err.response?.data || err.message || 'Failed to send OTP');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleOTPChange = (index, value) => {
    if (value.length > 1) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
  };

  const handleOTPSubmit = async (e) => {
    e.preventDefault();
    const otpValue = otp.join('');
    if (otpValue.length === 6) {
      setIsLoading(true);
      try {
        await verifyOtp(`+91${phoneNumber}`, otpValue);
        onLoginSuccess(phoneNumber);
      } catch (err) {
        alert(err.response?.data || err.message || 'Invalid OTP');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-blue-50 to-white flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Logo & Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-blue-600 rounded-xl flex items-center justify-center">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-gray-800">Doctor K</h1>
          </div>
          <p className="text-gray-600 text-lg">Dialysis Health Management</p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {!showOTP ? (
            <>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Get Started</h2>
              <p className="text-gray-600 mb-6">Upload your dialysis report & get AI-powered insights</p>
              
              <form onSubmit={handlePhoneSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit mobile number"
                    maxLength="10"
                    className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-teal-500 focus:outline-none text-lg"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={phoneNumber.length !== 10 || isLoading}
                  className="w-full bg-gradient-to-r from-teal-500 to-blue-600 text-white font-semibold py-3 rounded-lg hover:from-teal-600 hover:to-blue-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? 'Sending OTP...' : 'Send OTP'}
                </button>
              </form>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Enter OTP</h2>
              <p className="text-gray-600 mb-2">We sent a 6-digit code to</p>
              <p className="text-teal-600 font-semibold mb-6">+91 {phoneNumber}</p>
              
              <form onSubmit={handleOTPSubmit} className="space-y-6">
                <div className="flex gap-2 justify-center">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      id={`otp-${index}`}
                      type="text"
                      inputMode="numeric"
                      maxLength="1"
                      value={digit}
                      onChange={(e) => handleOTPChange(index, e.target.value)}
                      className="w-12 h-14 text-center text-2xl font-bold border-2 border-gray-200 rounded-lg focus:border-teal-500 focus:outline-none"
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={otp.join('').length !== 6 || isLoading}
                  className="w-full bg-gradient-to-r from-teal-500 to-blue-600 text-white font-semibold py-3 rounded-lg hover:from-teal-600 hover:to-blue-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? 'Verifying...' : 'Verify & Continue'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowOTP(false);
                    setOtp(['', '', '', '', '', '']);
                  }}
                  className="w-full text-gray-600 font-medium py-2 hover:text-teal-600 transition-colors"
                >
                  Change Number
                </button>
              </form>
            </>
          )}
        </div>

        {/* Features */}
        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          <div className="bg-white backdrop-blur-sm rounded-lg p-4">
            <div className="text-2xl mb-2">📤</div>
            <p className="text-xs text-gray-600">Upload Report</p>
          </div>
          <div className="bg-white backdrop-blur-sm rounded-lg p-4">
            <div className="text-2xl mb-2">🤖</div>
            <p className="text-xs text-gray-600">AI Analysis</p>
          </div>
          <div className="bg-white backdrop-blur-sm rounded-lg p-4">
            <div className="text-2xl mb-2">📊</div>
            <p className="text-xs text-gray-600">Track Trends</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;

