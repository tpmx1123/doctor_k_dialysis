import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { sendOtp } from '../services/otpService';
import { register } from '../services/authService';

const Register = ({ onLoginSuccess }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [showOTP, setShowOTP] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [otpVerified, setOtpVerified] = useState(false);
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    address: '',
    city: '',
    pincode: '',
  });
  const [registerPassword, setRegisterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePhoneSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (phoneNumber.length !== 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }

    setIsLoading(true);
    try {
      await sendOtp(`+91${phoneNumber}`);
      setShowOTP(true);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to send OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOTPChange = (index, value) => {
    if (value.length > 1) return;
    const newOtp = [...otp];
    newOtp[index] = value.replace(/\D/g, '');
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
  };

  const handleOTPSubmit = (e) => {
    e.preventDefault();
    setError('');
    const otpValue = otp.join('');
    if (otpValue.length !== 6) {
      setError('Please enter complete 6-digit OTP');
      return;
    }
    // Don't verify OTP here – backend verifies once when user submits registration.
    // Verifying here would consume the Twilio code and cause "Invalid or expired OTP" on register.
    setShowOTP(false);
    setOtpVerified(true);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (!profile.name?.trim()) {
      setError('Name is required');
      return;
    }
    if (!profile.email?.trim()) {
      setError('Email is required');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) {
      setError('Invalid email format');
      return;
    }
    if (registerPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (registerPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        phone: phoneNumber,
        otpCode: otp.join(''),
        name: profile.name.trim(),
        email: profile.email.trim(),
        address: profile.address?.trim() || '',
        city: profile.city?.trim() || '',
        pincode: profile.pincode?.trim() || '',
        password: registerPassword,
      };
      const { token, patient } = await register(payload);
      localStorage.setItem('token', token);
      const user = { id: patient.id, name: patient.name, phone: patient.phone, email: patient.email, address: patient.address, city: patient.city, pincode: patient.pincode };
      localStorage.setItem('currentUser', JSON.stringify(user));
      onLoginSuccess(user, true);
    } catch (err) {
      if (err.response && err.response.status === 409) {
        setError('User with this mobile number already exists. Please login instead.');
      } else {
        setError(err.response?.data?.message || 'Registration failed');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToPhone = () => {
    setShowOTP(false);
    setOtpVerified(false);
    setOtp(['', '', '', '', '', '']);
    setError('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-blue-50 to-white flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Back Button */}
        {(showOTP || otpVerified) && (
          <button
            onClick={() => {
              if (otpVerified) {
                setOtpVerified(false);
                setRegisterPassword('');
                setConfirmPassword('');
              } else if (showOTP) {
                setShowOTP(false);
                setOtp(['', '', '', '', '', '']);
              }
            }}
            className="mb-4 flex items-center gap-2 text-gray-600 hover:text-teal-600 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span className="font-medium">Back</span>
          </button>
        )}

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
          {/* Registration - Phone Number Step */}
          {!showOTP && !otpVerified && (
            <>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Create Account</h2>
              <p className="text-gray-600 mb-6">Enter your mobile number to get started</p>
              
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {error}
                </div>
              )}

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

              <div className="mt-6 text-center">
                <p className="text-gray-600">
                  Already have an account?{' '}
                  <Link to="/login" className="text-teal-600 font-semibold hover:text-teal-700">
                    Login
                  </Link>
                </p>
              </div>
            </>
          )}

          {/* OTP Verification Step */}
          {showOTP && (
            <>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Enter OTP</h2>
              <p className="text-gray-600 mb-2">We sent a 6-digit code to</p>
              <p className="text-teal-600 font-semibold mb-6">+91 {phoneNumber}</p>
              
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {error}
                </div>
              )}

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
                  {isLoading ? 'Verifying...' : 'Verify OTP'}
                </button>
                <button
                  type="button"
                  onClick={handleBackToPhone}
                  className="w-full text-gray-600 font-medium py-2 hover:text-teal-600 transition-colors"
                >
                  ← Back to Phone Number
                </button>
              </form>
            </>
          )}

          {/* Profile & Password Step (After OTP) – like Edit Profile form */}
          {otpVerified && (
            <>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Your details</h2>
              <p className="text-gray-600 mb-4">Fill your profile (same as edit profile). This will be saved and shown on the dashboard.</p>
              <p className="text-sm text-gray-500 mb-4">Mobile: +91 {phoneNumber}</p>

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleRegister} className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Enter your full name"
                    className="w-full px-4 py-2.5 rounded-lg border-2 border-gray-200 focus:border-teal-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Email *</label>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                    placeholder="your.email@example.com"
                    className="w-full px-4 py-2.5 rounded-lg border-2 border-gray-200 focus:border-teal-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Address</label>
                  <textarea
                    value={profile.address}
                    onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
                    placeholder="Complete address"
                    rows={2}
                    className="w-full px-4 py-2.5 rounded-lg border-2 border-gray-200 focus:border-teal-500 focus:outline-none resize-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">City</label>
                    <input
                      type="text"
                      value={profile.city}
                      onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
                      placeholder="City"
                      className="w-full px-4 py-2.5 rounded-lg border-2 border-gray-200 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Pincode</label>
                    <input
                      type="text"
                      value={profile.pincode}
                      onChange={(e) => setProfile((p) => ({ ...p, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                      placeholder="6-digit"
                      maxLength={6}
                      className="w-full px-4 py-2.5 rounded-lg border-2 border-gray-200 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Password *</label>
                  <input
                    type="password"
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-4 py-2.5 rounded-lg border-2 border-gray-200 focus:border-teal-500 focus:outline-none"
                    required
                    minLength="6"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Confirm Password *</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full px-4 py-2.5 rounded-lg border-2 border-gray-200 focus:border-teal-500 focus:outline-none"
                    required
                    minLength="6"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!profile.name?.trim() || !profile.email?.trim() || registerPassword.length < 6 || confirmPassword !== registerPassword || isLoading}
                  className="w-full bg-gradient-to-r from-teal-500 to-blue-600 text-white font-semibold py-3 rounded-lg hover:from-teal-600 hover:to-blue-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? 'Creating Account...' : 'Create Account'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOtpVerified(false);
                    setProfile({ name: '', email: '', address: '', city: '', pincode: '' });
                    setRegisterPassword('');
                    setConfirmPassword('');
                    setError('');
                  }}
                  className="w-full text-gray-600 font-medium py-2 hover:text-teal-600 transition-colors"
                >
                  Back to OTP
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

export default Register;
