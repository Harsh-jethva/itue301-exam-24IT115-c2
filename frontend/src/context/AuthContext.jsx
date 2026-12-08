import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

function loadInitialAuth() {
  try {
    const saved = localStorage.getItem('swiftparcel_auth');
    if (saved) {
      return JSON.parse(saved);
    }
  } catch {
    // Ignore invalid storage data
  }
  return { customer: null, token: null, role: null };
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadInitialAuth);

  function login(customer, token) {
    const nextAuth = {
      customer,
      token,
      role: customer?.role || null,
    };
    setAuth(nextAuth);
    localStorage.setItem('swiftparcel_auth', JSON.stringify(nextAuth));
  }

  function logout() {
    const emptyAuth = { customer: null, token: null, role: null };
    setAuth(emptyAuth);
    localStorage.removeItem('swiftparcel_auth');
  }

  return (
    <AuthContext.Provider
      value={{
        customer: auth.customer,
        token: auth.token,
        role: auth.role,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
