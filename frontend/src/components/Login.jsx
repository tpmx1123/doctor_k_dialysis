import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { login } from '../services/authService';

const Login = ({ onLoginSuccess }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const { token, patient } = await login(phoneNumber.replace(/\D/g, '').slice(-10), password);
      localStorage.setItem('token', token);
      const user = { id: patient.id, name: patient.name, phone: patient.phone, email: patient.email, address: patient.address, city: patient.city, pincode: patient.pincode };
      localStorage.setItem('currentUser', JSON.stringify(user));
      onLoginSuccess(user, false);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid mobile number or password');
    } finally {
      setIsLoading(false);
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
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Welcome Back</h2>
          <p className="text-gray-600 mb-6">Login to continue</p>
          
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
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
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-teal-500 focus:outline-none text-lg"
                required
              />
            </div>
            <button
              type="submit"
              disabled={phoneNumber.length !== 10 || !password || isLoading}
              className="w-full bg-gradient-to-r from-teal-500 to-blue-600 text-white font-semibold py-3 rounded-lg hover:from-teal-600 hover:to-blue-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-600">
              New user?{' '}
              <Link to="/register" className="text-teal-600 font-semibold hover:text-teal-700">
                Register Now
              </Link>
            </p>
          </div>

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

export default Login;
