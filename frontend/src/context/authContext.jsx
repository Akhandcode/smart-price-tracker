import { useState, useEffect } from 'react';
import { login as loginApi, register as registerApi, getMe } from '../api/auth';
import { AuthContext } from './authContextValue';

// 2. Build the Provider component
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));

  // On app load, verify existing token with the backend
  useEffect(() => {
    const savedToken = localStorage.getItem('token');

    if (!savedToken) {
      return;
    }

    getMe()
      .then((userData) => {
        setUser(userData); // { id, email }
      })
      .catch((err) => {
        // Token is expired or invalid; clean up
        if(err?.response?.status==401) {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
        }
      })
      .finally(() => {
        setLoading(false);
      });
  }, []); // <-- Empty dependency array: run once on mount

  const login = async (email, password) => {
    // POST /api/auth/login returns { message, token }
    const data = await loginApi(email, password);
    localStorage.setItem('token', data.token);
    setToken(data.token);

    // Fetch the user's profile ({ id, email }) using the new token
    const userData = await getMe();
    setUser(userData);
    return userData;
  };

  const register = async (email, password) => {
    // POST /api/auth/register returns { id, email, createdAt }
    await registerApi(email, password);
    // Log in immediately so the user gets a token and session
    return await login(email, password);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}