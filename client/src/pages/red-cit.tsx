import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { FileText, Building } from "lucide-react";
import CentroCard from "@/components/centro-card";
import DocumentsModal from "@/components/documents-modal";
import type { Centro } from "@shared/schema";

/**
 * Página principal de RED CIT
 * Muestra el grid de 12 centros CIT con funcionalidad de gestión de documentos
 */
export default function RedCit() {
  // Estado para el modal de documentos
  const [selectedCentro, setSelectedCentro] = useState<Centro | null>(null);

  // Consulta para obtener todos los centros CIT
  const { data: centros = [], isLoading } = useQuery<Centro[]>({
    queryKey: ["/api/centros"],
  });

  // Consulta para obtener el total de documentos (solo para el contador)
  const { data: totalDocs = 0 } = useQuery<number>({
    queryKey: ["/api/centros/total-docs"],
    queryFn: async () => {
      // Obtener documentos de todos los centros para el contador total
      const promises = centros.map(centro =>
        fetch(`/api/centros/${centro.id}/documentos`, { credentials: "include" })
          .then(res => res.json())
      );
      const allDocs = await Promise.all(promises);
      return allDocs.reduce((total, docs) => total + (docs?.length || 0), 0);
    },
    enabled: centros.length > 0,
  });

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
              <div className="w-8 h-8 cit-primary rounded-lg flex items-center justify-center">
                <FileText className="text-white h-5 w-5" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900" style={{ fontFamily: 'Inter, sans-serif' }}>
                Documentos CIT
              </h1>
            </div>
            
            {/* Indicador de sección activa */}
            <div className="flex items-center space-x-2">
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
          <h2 className="text-3xl font-bold text-gray-900 mb-2" style={{ fontFamily: 'Inter, sans-serif' }}>
            Red de Centros CIT
          </h2>
          <p className="text-gray-600">
            Gestiona y consulta los documentos de los 12 centros de la red
          </p>
          <div className="mt-4 flex items-center space-x-6 text-sm text-gray-500">
            <span className="flex items-center">
              <Building className="h-4 w-4 mr-2" />
              12 Centros
            </span>
            <span className="flex items-center">
              <FileText className="h-4 w-4 mr-2" />
              {totalDocs} Documentos
            </span>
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
    </div>
  );
}
