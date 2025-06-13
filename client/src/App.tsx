import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/auth-context";
import RedCit from "@/pages/red-cit";
import Login from "@/pages/login";
import NotFound from "@/pages/not-found";

function Router() {
  const { isLoggedIn } = useAuth();

  // Si el usuario no ha iniciado sesión, mostrar pantalla de login
  if (!isLoggedIn) {
    return <Login />;
  }

  // Usuario autenticado - mostrar aplicación principal
  return (
    <Switch>
      {/* Ruta principal - RED CIT */}
      <Route path="/" component={RedCit} />
      <Route path="/red-cit" component={RedCit} />
      {/* Fallback a 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
