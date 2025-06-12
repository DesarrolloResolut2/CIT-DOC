import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MapPin, FolderOpen, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Centro, Documento } from "@shared/schema";

interface CentroCardProps {
  centro: Centro;
  onViewDocuments: () => void;
}

/**
 * Componente de tarjeta para cada centro CIT
 * Muestra información básica del centro y contador de documentos
 */
export default function CentroCard({ centro, onViewDocuments }: CentroCardProps) {
  // Consulta para obtener documentos del centro (solo para el contador)
  const { data: documentos = [] } = useQuery<Documento[]>({
    queryKey: [`/api/centros/${centro.id}/documentos`],
  });

  const documentCount = documentos.length;

  return (
    <div className="cit-gradient rounded-xl shadow-md cit-card-hover cit-border border overflow-hidden h-full">
      <div className="p-6 h-full flex flex-col">
        {/* Encabezado del centro - contenido flexible */}
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-1" style={{ fontFamily: 'Inter, sans-serif' }}>
            {centro.nombre}
          </h3>
          <p className="text-sm text-gray-600 mb-3 flex items-center">
            <MapPin className="h-3 w-3 mr-1" />
            {centro.ubicacion}, {centro.region}
          </p>
          
          {/* Líneas de trabajo (badges) - máximo 3 */}
          <div className="flex flex-wrap gap-2 mb-4">
            {centro.lineasTrabajo.slice(0, 3).map((linea, index) => (
              <Badge
                key={index}
                variant="secondary"
                className="bg-blue-100 text-blue-700 hover:bg-blue-200 text-xs font-medium"
              >
                {linea}
              </Badge>
            ))}
          </div>
        </div>
        
        {/* Contador de documentos - fijo en la parte inferior */}
        <div className="mb-4 p-3 bg-white/60 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Documentos</span>
            <span className="text-lg font-semibold text-blue-600">
              {documentCount}
            </span>
          </div>
        </div>
        
        {/* Botón Ver documentos - siempre en la parte inferior */}
        <Button
          onClick={onViewDocuments}
          className="w-full cit-primary hover:cit-primary-dark text-white font-medium transition-colors duration-200"
        >
          <FolderOpen className="h-4 w-4 mr-2" />
          Ver documentos
        </Button>
      </div>
    </div>
  );
}
