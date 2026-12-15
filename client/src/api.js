import axios from 'axios';

const api = axios.create({ baseURL: '/api', timeout: 16000 });
api.interceptors.request.use((config) => {
  try {
    const user = JSON.parse(localStorage.getItem('cee_user') || 'null');
    if (user?.token) config.headers.Authorization = `Bearer ${user.token}`;
  } catch { /* A corrupt saved session is replaced on the next sign-in. */ }
  return config;
});
api.interceptors.response.use(res => res, (error) => {
  if (!error.response) error.friendly = error.code === 'ECONNABORTED' ? 'The shop is taking a moment to respond. Please try again.' : 'We could not reach the shop. Check your connection and try again.';
  else if (error.response.status >= 500) error.friendly = error.response.data?.message || 'We could not complete that right now. Please try again shortly.';
  return Promise.reject(error);
});
export const apiMessage = (err, fallback = 'Something went wrong. Please try again.') => err?.response?.data?.message || err?.friendly || fallback;
export default api;
