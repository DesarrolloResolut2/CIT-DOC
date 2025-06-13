import { createContext, useContext, useState, useEffect } from "react";

interface AuthContextType {
  isLoggedIn: boolean;
  isAdminAuthenticated: boolean;
  login: (password: string) => Promise<boolean>;
  adminLogin: (password: string) => Promise<boolean>;
  logout: () => void;
  adminLogout: () => void;
  clearAllAuth: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Las contraseñas se verifican en el servidor por seguridad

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

  const login = async (password: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/auth/login?t=${Date.now()}`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Accept": "application/json",
          "Cache-Control": "no-cache"
        },
        body: JSON.stringify({ password }),
        credentials: "same-origin",
        cache: "no-store"
      });
      
      console.log("Respuesta de login:", response.status, response.statusText);
      console.log("URL de petición:", response.url);
      
      if (response.ok) {
        const data = await response.json();
        console.log("Datos de respuesta:", data);
        setIsLoggedIn(true);
        localStorage.setItem("cit-app-auth", "true");
        
        if (data.isAdmin) {
          setIsAdminAuthenticated(true);
          localStorage.setItem("cit-admin-auth", "true");
        }
        
        return true;
      } else {
        const errorData = await response.text();
        console.error("Error de login:", response.status, errorData);
        return false;
      }
    } catch (error) {
      console.error("Error de red en login:", error);
      return false;
    }
  };

  const adminLogin = async (password: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/auth/login?t=${Date.now()}`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Accept": "application/json",
          "Cache-Control": "no-cache"
        },
        body: JSON.stringify({ password }),
        credentials: "same-origin",
        cache: "no-store"
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.isAdmin) {
          setIsAdminAuthenticated(true);
          localStorage.setItem("cit-admin-auth", "true");
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error("Error en adminLogin:", error);
      return false;
    }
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