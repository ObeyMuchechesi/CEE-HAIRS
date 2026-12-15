import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { apiMessage } from '../api.js';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);
const readSession = () => {
  try {
    const user = JSON.parse(localStorage.getItem('cee_user') || 'null');
    return user?.token && user?.email ? user : null;
  } catch { return null; }
};
export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSession);
  const [loading, setLoading] = useState(true);
  const save = data => { localStorage.setItem('cee_user', JSON.stringify(data)); setUser(data); return data; };
  const logout = useCallback(() => { setUser(null); localStorage.removeItem('cee_user'); }, []);
  useEffect(() => {
    let active = true;
    const onStorage = e => { if (e.key === 'cee_user') setUser(readSession()); };
    window.addEventListener('storage', onStorage);
    const saved = readSession();
    if (!saved) { setLoading(false); return () => window.removeEventListener('storage', onStorage); }
    api.get('/users/profile').then(({ data }) => {
      if (active) save({ ...saved, ...data, token: saved.token });
    }).catch(err => { if (active && err.response?.status === 401) logout(); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; window.removeEventListener('storage', onStorage); };
  }, [logout]);
  const login = async (email, password) => save((await api.post('/users/login', { email, password })).data);
  const adminLogin = async (email, password) => save((await api.post('/users/admin-login', { email, password })).data);
  const register = async (name, email, password) => save((await api.post('/users/register', { name, email, password })).data);
  const signOut = async () => {
    const previous = localStorage.getItem('cee_user');
    const currentToken = user?.token;
    logout();
    try { await api.post('/users/logout', {}, { headers: { Authorization: `Bearer ${currentToken}` } }); }
    catch { if (localStorage.getItem('cee_user') === previous) localStorage.setItem('cee_user', previous); throw new Error('We could not reach the shop to sign you out everywhere. Please try again.'); }
  };
  const updateProfile = async payload => {
    const { data } = await api.put('/users/profile', payload);
    return save({ ...data, token: user.token });
  };
  const changePassword = async (currentPassword, newPassword) => {
    const { data } = await api.put('/users/password', { currentPassword, newPassword });
    return save(data);
  };
  return <AuthContext.Provider value={{ user, loading, login, adminLogin, register, logout, signOut, updateProfile, changePassword }}>{children}</AuthContext.Provider>;
}
export const errorText = apiMessage;
