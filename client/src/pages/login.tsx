import { useState } from "react";
import { Lock, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";
import redCitLogo from "@assets/REDCIT_H_POS_COMP_RGB_versión digital (2) (2)_1749727144420.png";

/**
 * Página de inicio de sesión para acceder a la aplicación CIT DOCS
 * Requiere contraseña para acceder al sistema de gestión de documentos
 */
export default function Login() {
  const { login } = useAuth();
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!password.trim()) {
      toast({
        title: "Campo requerido",
        description: "Por favor, ingresa la contraseña de acceso.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    // Simular un pequeño delay para UX
    await new Promise(resolve => setTimeout(resolve, 800));

    const success = await login(password);
    
    if (success) {
      toast({
        title: "¡Bienvenido a CIT DOCS!",
        description: "Acceso concedido. Redirigiendo al sistema...",
      });
    } else {
      toast({
        title: "Contraseña incorrecta",
        description: "La contraseña ingresada no es válida. Inténtalo nuevamente.",
        variant: "destructive",
      });
      setPassword("");
    }
    
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen cit-gradient flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo y bienvenida */}
        <div className="text-center mb-8">
          <div className="mb-6">
            <img
              src={redCitLogo}
              alt="RED CIT Logo"
              className="h-16 mx-auto object-contain drop-shadow-sm"
            />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Bienvenido a CIT DOCS
          </h1>
          <p className="text-gray-600 text-sm leading-relaxed">
            Sistema de gestión documental para los centros de la Red CIT.
            <br />
            Ingresa tu contraseña para acceder.
          </p>
        </div>

        {/* Formulario de login */}
        <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
          <CardHeader className="text-center pb-6">
            <CardTitle className="flex items-center justify-center gap-2 text-xl text-gray-800">
              <Lock className="h-5 w-5 text-primary" />
              Acceso al Sistema
            </CardTitle>
            <CardDescription className="text-gray-600">
              Introduce la contraseña de acceso para continuar
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium text-gray-700">
                  Contraseña de acceso
                </label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ingresa la contraseña..."
                    className="pr-10 h-11 text-base"
                    disabled={isLoading}
                    autoFocus
                    autoComplete="current-password"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-11 px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-gray-400" />
                    ) : (
                      <Eye className="h-4 w-4 text-gray-400" />
                    )}
                    <span className="sr-only">
                      {showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                    </span>
                  </Button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading || !password.trim()}
                className="w-full h-11 text-base font-medium cit-primary hover:cit-primary-dark transition-all duration-200"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Verificando...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4" />
                    Acceder al Sistema
                  </div>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Información adicional */}
        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500">
            Sistema seguro de gestión documental
            <br />
            RED CIT - Centros de Innovación Turística
          </p>
        </div>
      </div>
    </div>
  );
}