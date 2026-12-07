
import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const Ctx = createContext(null);

export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('bhojpur_token');

    if (!token) {
      setLoading(false);
      return;
    }

    api.get('/auth/me')
      .then((res) => {
        setUser(res.data.user);
      })
      .catch((error) => {
        console.error('Authentication error:', error.response?.data || error);
        localStorage.removeItem('bhojpur_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (mobile, password) => {
    const { data } = await api.post('/auth/login', { mobile, password });

    localStorage.setItem('bhojpur_token', data.token);

    const me = await api.get('/auth/me');
    setUser(me.data.user);
  };

  const logout = () => {
    localStorage.removeItem('bhojpur_token');
    setUser(null);
    window.location.href = '/login';
  };

  return (
    <Ctx.Provider value={{ user, loading, login, logout }}>
      {children}
    </Ctx.Provider>
  );
}
