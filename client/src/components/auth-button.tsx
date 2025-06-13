import { useState } from "react";
import { User, Lock, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";

export default function AuthButton() {
  const { isAdminAuthenticated, adminLogin, adminLogout } = useAuth();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Simular un pequeño delay para UX
    await new Promise(resolve => setTimeout(resolve, 500));

    try {
      const success = await adminLogin(password);
      
      if (success) {
        toast({
          title: "Acceso concedido",
          description: "Ahora tienes acceso completo al sistema.",
        });
        setIsOpen(false);
        setPassword("");
      } else {
        toast({
          title: "Contraseña incorrecta",
          description: "La contraseña ingresada no es válida.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error de conexión",
        description: "No se pudo conectar con el servidor.",
        variant: "destructive",
      });
    }
    
    setIsLoading(false);
  };

  const handleLogout = () => {
    adminLogout();
    toast({
      title: "Sesión cerrada",
      description: "Has salido del modo administrador.",
    });
  };

  if (isAdminAuthenticated) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={handleLogout}
        className="flex items-center gap-2 bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
      >
        <User className="h-4 w-4" />
        Admin
        <LogOut className="h-4 w-4" />
      </Button>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
        >
          <User className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            Acceso de Administrador
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="password" className="text-sm font-medium text-gray-700">
              Contraseña
            </label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresa la contraseña de administrador"
              className="mt-1"
              disabled={isLoading}
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsOpen(false)}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isLoading || !password.trim()}
            >
              {isLoading ? "Verificando..." : "Acceder"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}