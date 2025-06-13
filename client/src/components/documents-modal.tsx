import { useState, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { X, Building, CloudUpload, FileText, Download, Trash2, AlertTriangle, Lock } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { formatFileSize, formatDate } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/contexts/auth-context";
import type { Centro, Documento } from "@shared/schema";

interface DocumentsModalProps {
  centro: Centro;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Modal para gestión de documentos de un centro específico
 * Incluye funcionalidad de drag & drop, subida, listado y eliminación de PDFs
 */
export default function DocumentsModal({ centro, isOpen, onClose }: DocumentsModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Estados locales
  const [isDragActive, setIsDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const { isAdminAuthenticated } = useAuth();

  // Consulta para obtener documentos del centro
  const { data: documentos = [], isLoading } = useQuery<Documento[]>({
    queryKey: [`/api/centros/${centro.id}/documentos`],
    enabled: isOpen,
  });

  // Mutación para subir documento
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("pdf", file);
      
      setIsUploading(true);
      setUploadProgress(0);
      
      // Simular progreso de subida
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + Math.random() * 30, 90));
      }, 200);

      try {
        const response = await apiRequest("POST", `/api/centros/${centro.id}/documentos`, formData);
        clearInterval(progressInterval);
        setUploadProgress(100);
        return response.json();
      } catch (error) {
        clearInterval(progressInterval);
        throw error;
      } finally {
        setTimeout(() => {
          setIsUploading(false);
          setUploadProgress(0);
        }, 1000);
      }
    },
    onSuccess: () => {
      // Invalidar solo la consulta específica del centro
      queryClient.invalidateQueries({ queryKey: [`/api/centros/${centro.id}/documentos`] });
      toast({
        title: "Documento subido",
        description: "El documento se ha subido correctamente.",
      });
      // Limpiar input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error al subir documento",
        description: error.message || "Ha ocurrido un error inesperado.",
        variant: "destructive",
      });
    },
  });

  // Mutación para eliminar documento
  const deleteMutation = useMutation({
    mutationFn: async (documentoId: number) => {
      await apiRequest("DELETE", `/api/documentos/${documentoId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/centros/${centro.id}/documentos`] });
      toast({
        title: "Documento eliminado",
        description: "El documento se ha eliminado correctamente.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error al eliminar documento",
        description: error.message || "Ha ocurrido un error inesperado.",
        variant: "destructive",
      });
    },
  });

  // Manejadores de drag and drop
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  }, []);

  // Manejar selección de archivo
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  // Validar y subir archivo
  const handleFileUpload = (file: File) => {
    // Verificar autenticación
    if (!isAdminAuthenticated) {
      toast({
        title: "Acceso restringido",
        description: "Necesitas iniciar sesión como administrador para subir documentos.",
        variant: "destructive",
      });
      return;
    }

    // Validar que sea PDF
    if (file.type !== "application/pdf") {
      toast({
        title: "Formato no válido",
        description: "Solo se permiten archivos PDF.",
        variant: "destructive",
      });
      return;
    }

    // Validar tamaño (50MB para consistencia con backend)
    if (file.size > 50 * 1024 * 1024) {
      toast({
        title: "Archivo muy grande",
        description: "El archivo debe ser menor a 50MB.",
        variant: "destructive",
      });
      return;
    }

    // Subir archivo
    uploadMutation.mutate(file);
  };

  // Descargar documento
  const handleDownload = async (documento: Documento) => {
    try {
      const response = await fetch(`/api/documentos/${documento.id}/download`);
      
      if (!response.ok) {
        const errorData = await response.json();
        
        if (response.status === 404) {
          toast({
            title: "Archivo no disponible",
            description: errorData.deleted 
              ? "El archivo ha sido eliminado automáticamente porque ya no existe en el servidor."
              : "El archivo no se encuentra disponible.",
            variant: "destructive",
          });
          
          // Si el archivo fue eliminado automáticamente, refrescar la lista
          if (errorData.deleted) {
            queryClient.invalidateQueries({ queryKey: [`/api/centros/${centro.id}/documentos`] });
          }
          return;
        }
        
        throw new Error(errorData.message || "Error al descargar archivo");
      }
      
      // Si la respuesta es exitosa, descargar el archivo
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = documento.nombreArchivo;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Descarga completada",
        description: `${documento.nombre} descargado correctamente.`,
      });
      
    } catch (error: any) {
      toast({
        title: "Error de descarga",
        description: error.message || "No se pudo descargar el archivo.",
        variant: "destructive",
      });
    }
  };

  // Eliminar documento
  const handleDelete = (documento: Documento) => {
    // Verificar autenticación
    if (!isAdminAuthenticated) {
      toast({
        title: "Acceso restringido",
        description: "Necesitas iniciar sesión como administrador para eliminar documentos.",
        variant: "destructive",
      });
      return;
    }

    if (window.confirm(`¿Estás seguro de que quieres eliminar "${documento.nombre}"?`)) {
      deleteMutation.mutate(documento.id);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader className="bg-gradient-to-r from-blue-50 to-blue-100 -m-6 p-6 mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 cit-primary rounded-xl flex items-center justify-center">
              <Building className="text-white h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-gray-900" style={{ fontFamily: 'Inter, sans-serif' }}>
                {centro.nombre}
              </DialogTitle>
              <DialogDescription className="text-sm text-gray-600 mt-1">
                Gestión de documentos del centro {centro.ubicacion}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-8">
          {/* Área de subida de archivos - solo visible para usuarios autenticados */}
          {isAdminAuthenticated && (
            <div>
              <h4 className="text-lg font-semibold text-gray-900 mb-4" style={{ fontFamily: 'Inter, sans-serif' }}>
                Subir Documento
              </h4>
              
              {/* Zona de drag & drop */}
              <div
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                  isUploading 
                    ? "cursor-not-allowed opacity-50 border-gray-200 bg-gray-50"
                    : isDragActive
                      ? "cursor-pointer border-blue-500 bg-blue-50"
                      : "cursor-pointer border-blue-300 bg-blue-25 hover:bg-blue-50"
                }`}
                onDragEnter={!isUploading ? handleDragEnter : undefined}
                onDragLeave={!isUploading ? handleDragLeave : undefined}
                onDragOver={!isUploading ? handleDragOver : undefined}
                onDrop={!isUploading ? handleDrop : undefined}
                onClick={!isUploading ? () => fileInputRef.current?.click() : undefined}
              >
                <div className="space-y-4">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                    <CloudUpload className="h-8 w-8 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-lg font-medium text-gray-900">
                      Arrastra tu archivo PDF aquí
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      o haz clic para seleccionar archivo
                    </p>
                  </div>
                  <div className="text-xs text-gray-500">
                    <p>Formatos soportados: PDF</p>
                    <p>Tamaño máximo: 50MB</p>
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept=".pdf"
                  onChange={handleFileSelect}
                  disabled={isUploading}
                />
              </div>
              
              {/* Indicador de progreso de subida */}
              {isUploading && (
                <div className="mt-4 space-y-2">
                  <Progress value={uploadProgress} className="w-full" />
                  <p className="text-sm text-gray-600 text-center">
                    Subiendo documento... {Math.round(uploadProgress)}%
                  </p>
                </div>
              )}
            </div>
          )}
          
          {/* Lista de documentos */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold text-gray-900" style={{ fontFamily: 'Inter, sans-serif' }}>
                Documentos del Centro
              </h4>
              <span className="text-sm text-gray-500">
                {documentos.length} documento{documentos.length !== 1 ? "s" : ""}
              </span>
            </div>
            
            {/* Container para lista de documentos */}
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
                  <p className="text-sm text-gray-600">Cargando documentos...</p>
                </div>
              ) : documentos.length === 0 ? (
                /* Estado vacío */
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FileText className="h-8 w-8 text-gray-400" />
                  </div>
                  <h5 className="text-lg font-medium text-gray-900 mb-2">
                    Aún no hay documentos
                  </h5>
                  <p className="text-gray-600">
                    {isAdminAuthenticated 
                      ? "Sube el primer documento para este centro" 
                      : "Este centro no tiene documentos disponibles"}
                  </p>
                </div>
              ) : (
                /* Lista de documentos */
                documentos.map((documento) => (
                  <div
                    key={documento.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <FileText className="h-5 w-5 text-red-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {documento.nombre}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatFileSize(documento.tamano)} • Subido el {formatDate(documento.fechaSubida)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDownload(documento)}
                        className="text-gray-400 hover:text-blue-600"
                        title="Descargar documento"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      {/* Botón de eliminar - solo para usuarios autenticados */}
                      {isAdminAuthenticated && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(documento)}
                          className="text-gray-400 hover:text-red-600"
                          title="Eliminar documento"
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
