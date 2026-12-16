import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getMe, loginUser, registerUser, getSetupStatus } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('bf_user');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('bf_token') || '');
  const [loading, setLoading] = useState(true);
  const [setup, setSetup] = useState({ needsSetup: false, allowRegistration: false });

  // A 401 from any API request clears localStorage; keep React state in sync.
  useEffect(() => {
    const clearSession = () => {
      setToken('');
      setUser(null);
    };
    window.addEventListener('bf:session-expired', clearSession);
    return () => window.removeEventListener('bf:session-expired', clearSession);
  }, []);

  // On mount: check setup status and validate token (if any)
  useEffect(() => {
    const init = async () => {
      try {
        const setupRes = await getSetupStatus();
        setSetup(setupRes.data);
      } catch {
        // ignore; backend may be down
      }

      const savedToken = localStorage.getItem('bf_token');
      if (!savedToken) {
        setLoading(false);
        return;
      }

      try {
        const res = await getMe();
        setUser(res.data.user);
        localStorage.setItem('bf_user', JSON.stringify(res.data.user));
      } catch {
        // invalid token (the API interceptor also dispatches bf:session-expired)
        localStorage.removeItem('bf_token');
        localStorage.removeItem('bf_user');
        setToken('');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    init();
  }, []);

  const login = async (email, password) => {
    const res = await loginUser({ email, password });
    const { token: newToken, user: newUser } = res.data;
    localStorage.setItem('bf_token', newToken);
    localStorage.setItem('bf_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    return newUser;
  };

  const register = async (name, email, password) => {
    const res = await registerUser({ name, email, password });
    const { token: newToken, user: newUser } = res.data;
    localStorage.setItem('bf_token', newToken);
    localStorage.setItem('bf_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    return newUser;
  };

  const logout = () => {
    localStorage.removeItem('bf_token');
    localStorage.removeItem('bf_user');
    setToken('');
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      setup,
      refreshSetup: async () => {
        try {
          const setupRes = await getSetupStatus();
          setSetup(setupRes.data);
        } catch {
          // ignore
        }
      },
      login,
      register,
      logout,
    }),
    [user, token, loading, setup]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
