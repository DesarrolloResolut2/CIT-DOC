import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState, useMemo, useCallback } from "react";
import { FileText, Building, Plus, Search, Eye, EyeOff, LogOut, Edit } from "lucide-react";
import redCitLogo from "@assets/REDCIT_H_POS_COMP_RGB_versión digital (2) (2)_1749727144420.png";
import CentroCard from "@/components/centro-card";
import DocumentsModal from "@/components/documents-modal";
import CreateCentroModal from "@/components/create-centro-modal";
import EditCentroModal from "@/components/edit-centro-modal";
import AuthButton from "@/components/auth-button";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Centro } from "@shared/schema";

/**
 * Página principal de RED CIT
 * Muestra el grid de 12 centros CIT con funcionalidad de gestión de documentos
 */
export default function RedCit() {
  // Estado para el modal de documentos
  const [selectedCentro, setSelectedCentro] = useState<Centro | null>(null);
  
  // Estado para el modal de crear centro
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  
  // Estado para el modal de editar centro
  const [selectedCentroForEdit, setSelectedCentroForEdit] = useState<Centro | null>(null);
  
  // Estado para la búsqueda
  const [searchTerm, setSearchTerm] = useState("");
  
  // Contexto de autenticación
  const { isAdminAuthenticated, logout } = useAuth();
  
  // Hook para acceder al query client
  const queryClient = useQueryClient();
  
  // Hook para notificaciones
  const { toast } = useToast();

  // Consulta para obtener centros - solo visibles si no es admin, todos si es admin
  const { data: centros = [], isLoading } = useQuery<Centro[]>({
    queryKey: isAdminAuthenticated ? ["/api/centros"] : ["/api/centros/visibles"],
  });

  // Filtrar y ordenar centros por búsqueda y ubicación alfabéticamente
  const filteredCentros = useMemo(() => {
    let filtered = centros;
    
    // Aplicar filtro de búsqueda si existe
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase().trim();
      filtered = centros.filter(centro => 
        centro.id.toLowerCase().includes(searchLower) ||
        centro.nombre.toLowerCase().includes(searchLower) ||
        centro.ubicacion.toLowerCase().includes(searchLower) ||
        centro.region.toLowerCase().includes(searchLower)
      );
    }
    
    // Ordenar alfabéticamente por ubicación
    return filtered.sort((a, b) => 
      a.ubicacion.localeCompare(b.ubicacion, 'es', { sensitivity: 'base' })
    );
  }, [centros, searchTerm]);

  // Mutación para alternar visibilidad de centros
  const toggleVisibilityMutation = useMutation({
    mutationFn: async (centroId: string) => {
      const response = await fetch(`/api/centros/${centroId}/visibility`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
      });
      
      if (!response.ok) {
        throw new Error("Error al cambiar visibilidad");
      }
      
      return response.json();
    },
    onSuccess: () => {
      // Invalidar ambas queries para mantener consistencia
      queryClient.invalidateQueries({ queryKey: ["/api/centros"] });
      queryClient.invalidateQueries({ queryKey: ["/api/centros/visibles"] });
      toast({
        title: "Visibilidad actualizada",
        description: "La visibilidad del centro ha sido cambiada.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo cambiar la visibilidad del centro.",
        variant: "destructive",
      });
    },
  });

  // Función para manejar cambio de visibilidad con debounce
  const handleToggleVisibility = useCallback((centroId: string) => {
    toggleVisibilityMutation.mutate(centroId);
  }, [toggleVisibilityMutation]);

  // Obtener documentos de todos los centros para calcular el total
  const documentQueries = useQuery({
    queryKey: ["total-documents", filteredCentros.map(c => c.id)],
    queryFn: async () => {
      const promises = filteredCentros.map(centro => 
        fetch(`/api/centros/${centro.id}/documentos`).then(res => res.json())
      );
      const results = await Promise.all(promises);
      return results.flat().length;
    },
    enabled: filteredCentros.length > 0,
  });

  const totalDocs = documentQueries.data || 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Cargando centros CIT...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Principal */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo y título */}
            <div className="flex items-center space-x-3">
              <img 
                src={redCitLogo} 
                alt="RED CIT Logo" 
                className="h-10 w-auto"
              />
              <h1 className="text-2xl font-bold text-gray-900" style={{ fontFamily: 'Inter, sans-serif' }}>
                Documentos CIT
              </h1>
            </div>
            
            {/* Controles de la derecha */}
            <div className="flex items-center space-x-4">
              {/* Botón de cerrar sesión */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  logout();
                  toast({
                    title: "Sesión cerrada",
                    description: "Has salido de CIT DOCS correctamente.",
                  });
                }}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
              >
                <LogOut className="h-4 w-4" />
                Salir
              </Button>
              
              {/* Botón de autenticación de administrador */}
              <AuthButton />
              
              {/* Indicador de sección activa */}
              <div className="px-3 py-1 bg-blue-100 rounded-full">
                <span className="text-sm font-medium text-blue-600">RED CIT</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Título de sección y estadísticas */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2" style={{ fontFamily: 'Inter, sans-serif' }}>
                Red de Centros de Innovación Territorial
              </h2>
              <p className="text-gray-600">
                Gestiona y consulta los documentos de los centros de la red
              </p>
              <div className="mt-4 flex items-center space-x-6 text-sm text-gray-500">
                <span className="flex items-center">
                  <Building className="h-4 w-4 mr-2" />
                  {filteredCentros.length} de {centros.length} Centro{centros.length !== 1 ? 's' : ''}
                </span>
                <span className="flex items-center">
                  <FileText className="h-4 w-4 mr-2" />
                  {totalDocs} Documentos
                </span>
              </div>
            </div>
            
            {/* Botones de administración - solo visibles para usuarios autenticados */}
            {isAdminAuthenticated && (
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                  onClick={() => setIsCreateModalOpen(true)}
                >
                  <Plus className="h-4 w-4" />
                  Nuevo Centro
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Barra de búsqueda */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              type="text"
              placeholder="Buscar por ID o nombre del centro..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full"
            />
          </div>
          {searchTerm && (
            <p className="mt-2 text-sm text-gray-500">
              Mostrando {filteredCentros.length} resultado{filteredCentros.length !== 1 ? 's' : ''} para "{searchTerm}"
            </p>
          )}
        </div>

        {/* Área de scroll con grid de tarjetas */}
        <ScrollArea className="h-[calc(100vh-300px)] min-h-[400px] w-full rounded-md border p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6 auto-rows-fr">
            {filteredCentros.map((centro) => (
              <div key={centro.id} className="relative group">
                <CentroCard
                  centro={centro}
                  onViewDocuments={() => setSelectedCentro(centro)}
                />
                
                {/* Controles de administrador - solo visible para usuarios autenticados */}
                {isAdminAuthenticated && (
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="flex gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => setSelectedCentroForEdit(centro)}
                        title="Editar centro"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => handleToggleVisibility(centro.id)}
                        disabled={toggleVisibilityMutation.isPending}
                        title={centro.visible ? "Ocultar centro" : "Mostrar centro"}
                      >
                        {toggleVisibilityMutation.isPending ? (
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600"></div>
                        ) : centro.visible ? (
                          <Eye className="h-4 w-4" />
                        ) : (
                          <EyeOff className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                )}
                
                {/* Indicador de visibilidad para administradores */}
                {isAdminAuthenticated && !centro.visible && (
                  <div className="absolute top-2 left-2 bg-gray-500 text-white text-xs px-2 py-1 rounded">
                    Oculto
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Mensaje cuando no hay resultados */}
          {filteredCentros.length === 0 && (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
              <Building className="h-12 w-12 mb-4" />
              <p className="text-lg font-medium">No se encontraron centros</p>
              <p className="text-sm">
                {searchTerm 
                  ? `No hay centros que coincidan con "${searchTerm}"`
                  : "No hay centros disponibles"
                }
              </p>
            </div>
          )}
        </ScrollArea>
      </main>

      {/* Modal de Documentos */}
      {selectedCentro && (
        <DocumentsModal
          centro={selectedCentro}
          isOpen={!!selectedCentro}
          onClose={() => setSelectedCentro(null)}
        />
      )}

      {/* Modal de Crear Centro */}
      <CreateCentroModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />

      {/* Modal de Editar Centro */}
      <EditCentroModal
        centro={selectedCentroForEdit}
        isOpen={!!selectedCentroForEdit}
        onClose={() => setSelectedCentroForEdit(null)}
      />
    </div>
  );
}
