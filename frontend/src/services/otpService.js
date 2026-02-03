import api from './api';

export const sendOtp = async (phoneNumber) => {
  return api.post('/api/otp/send', { phoneNumber });
};

export const verifyOtp = async (phoneNumber, code) => {
  return api.post('/api/otp/verify', { phoneNumber, code });
};
