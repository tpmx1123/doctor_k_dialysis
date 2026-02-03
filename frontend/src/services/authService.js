import api from './api';

/**
 * Login with mobile number and password. Returns { token, patient }.
 * Validated from database; JWT has 1 hour session.
 */
export const login = async (phone, password) => {
  const response = await api.post('/api/auth/login', { phone, password });
  return response.data;
};

/**
 * Register with OTP + full profile (name, email, address, city, pincode, phone, password).
 * Saves to patient table. Returns { token, patient }.
 */
export const register = async (payload) => {
  const response = await api.post('/api/auth/register', payload);
  return response.data;
};
