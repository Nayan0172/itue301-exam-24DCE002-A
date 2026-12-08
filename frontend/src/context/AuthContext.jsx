import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const AuthContext = createContext(null);
const STORAGE_KEY = 'swiftparcel-auth';

export function hasValidToken(token) {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' && payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

function readStoredAuth() {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (!stored) return { customer: null, token: null, role: null };
    const parsed = JSON.parse(stored);
    if (!parsed || !hasValidToken(parsed.token)) {
      sessionStorage.removeItem(STORAGE_KEY);
      return { customer: null, token: null, role: null };
    }
    return {
      customer: parsed.customer ?? null,
      token: parsed.token,
      role: parsed.role ?? null,
    };
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    return { customer: null, token: null, role: null };
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);

  function login({ customer, token, role }) {
    if (!hasValidToken(token)) {
      throw new Error('The login response did not include a valid token.');
    }
    const nextAuth = { customer: customer ?? null, token, role: role ?? null };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
    setAuth(nextAuth);
  }

  function logout() {
    sessionStorage.removeItem(STORAGE_KEY);
    setAuth({ customer: null, token: null, role: null });
  }

  useEffect(() => {
    if (!auth.token) return undefined;
    const payloadPart = auth.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const expiresAt = JSON.parse(atob(payloadPart)).exp * 1000;
    const timeout = Math.max(0, expiresAt - Date.now());
    const timer = window.setTimeout(logout, Math.min(timeout, 2147483647));
    return () => window.clearTimeout(timer);
  }, [auth.token]);

  const value = useMemo(() => ({ ...auth, login, logout }), [auth]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside an AuthProvider.');
  return context;
}
