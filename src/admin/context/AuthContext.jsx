import { createContext, useContext, useState, useEffect } from "react";
import { api } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("admin_token");
    if (!token) { setLoading(false); return; }
    api.verify()
      .then((data) => setAdmin({ username: data.username }))
      .catch((error) => { if(error.status === 401) localStorage.removeItem("admin_token"); })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { window.addEventListener("admin-session-expired", logout); return () => window.removeEventListener("admin-session-expired", logout); }, []);

  async function login(username, password) {
    const data = await api.login({ username, password });
    localStorage.setItem("admin_token", data.token);
    setAdmin({ username: data.username });
  }

  function logout() {
    localStorage.removeItem("admin_token");
    setAdmin(null);
  }

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
