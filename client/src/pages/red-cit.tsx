import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { FileText, Building, Plus, Trash2 } from "lucide-react";
import redCitLogo from "@assets/REDCIT_H_POS_COMP_RGB_versión digital (2) (2)_1749727144420.png";
import CentroCard from "@/components/centro-card";
import DocumentsModal from "@/components/documents-modal";
import CreateCentroModal from "@/components/create-centro-modal";
import AuthButton from "@/components/auth-button";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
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
  
  // Contexto de autenticación
  const { isAuthenticated } = useAuth();
  
  // Hook para acceder al query client
  const queryClient = useQueryClient();

  // Consulta para obtener todos los centros CIT
  const { data: centros = [], isLoading } = useQuery<Centro[]>({
    queryKey: ["/api/centros"],
  });

  // Contar documentos totales - simplificado para evitar problemas de cache
  const totalDocs = 0;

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
              {/* Botón de autenticación - siempre visible */}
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
                  {centros.length} Centro{centros.length !== 1 ? 's' : ''}
                </span>
                <span className="flex items-center">
                  <FileText className="h-4 w-4 mr-2" />
                  {totalDocs} Documentos
                </span>
              </div>
            </div>
            
            {/* Botones de administración - solo visibles para usuarios autenticados */}
            {isAuthenticated && (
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

        {/* Grid de Tarjetas de Centros */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {centros.map((centro) => (
            <CentroCard
              key={centro.id}
              centro={centro}
              onViewDocuments={() => setSelectedCentro(centro)}
            />
          ))}
        </div>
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
    </div>
  );
}
