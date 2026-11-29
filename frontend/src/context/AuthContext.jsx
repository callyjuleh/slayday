import { createContext, useContext, useState } from "react";
import { loginUser, registerUser } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("slayday_user"));
    } catch {
      return null;
    }
  });

  function saveSession(data) {
    localStorage.setItem("slayday_token", data.token);
    localStorage.setItem("slayday_user", JSON.stringify(data.user));
    setUser(data.user);
  }

  async function login(email, password) {
    const response = await loginUser({ email, password });
    saveSession(response.data);
  }

  async function register(full_name, email, password) {
    const response = await registerUser({ full_name, email, password });
    saveSession(response.data);
  }

  function logout() {
    localStorage.removeItem("slayday_token");
    localStorage.removeItem("slayday_user");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}