import { createContext, useContext, useState, useEffect } from "react";

interface AuthContextType {
  isLoggedIn: boolean;
  isAdminAuthenticated: boolean;
  login: (password: string) => boolean;
  adminLogin: (password: string) => boolean;
  logout: () => void;
  adminLogout: () => void;
  clearAllAuth: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Contraseñas fijas para el sistema
const APP_PASSWORD = "DocumentacioncitmitecociudenREDCIT25";
const ADMIN_PASSWORD = "DocumentacioncitmitecociudenREDCIT25";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);

  // Verificar si hay sesiones guardadas al cargar
  useEffect(() => {
    const savedAppAuth = localStorage.getItem("cit-app-auth");
    const savedAdminAuth = localStorage.getItem("cit-admin-auth");
    
    if (savedAppAuth === "true") {
      setIsLoggedIn(true);
    }
    if (savedAdminAuth === "true") {
      setIsAdminAuthenticated(true);
    }
  }, []);

  const login = (password: string): boolean => {
    if (password === APP_PASSWORD) {
      setIsLoggedIn(true);
      localStorage.setItem("cit-app-auth", "true");
      return true;
    }
    return false;
  };

  const adminLogin = (password: string): boolean => {
    if (password === ADMIN_PASSWORD) {
      setIsAdminAuthenticated(true);
      localStorage.setItem("cit-admin-auth", "true");
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsLoggedIn(false);
    setIsAdminAuthenticated(false);
    localStorage.removeItem("cit-app-auth");
    localStorage.removeItem("cit-admin-auth");
  };

  const adminLogout = () => {
    setIsAdminAuthenticated(false);
    localStorage.removeItem("cit-admin-auth");
  };

  // Función para limpiar completamente la autenticación
  const clearAllAuth = () => {
    setIsLoggedIn(false);
    setIsAdminAuthenticated(false);
    localStorage.removeItem("cit-app-auth");
    localStorage.removeItem("cit-admin-auth");
  };

  return (
    <AuthContext.Provider value={{ 
      isLoggedIn, 
      isAdminAuthenticated, 
      login, 
      adminLogin, 
      logout, 
      adminLogout,
      clearAllAuth
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}