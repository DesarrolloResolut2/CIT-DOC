import { useState, useEffect } from "react";
import { Edit } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { insertCentroSchema, type InsertCentro, type Centro } from "@shared/schema";

interface EditCentroModalProps {
  centro: Centro | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function EditCentroModal({ centro, isOpen, onClose }: EditCentroModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<Partial<InsertCentro>>({
    id: "",
    nombre: "",
    ubicacion: "",
    region: "",
    lineasTrabajo: [],
    visible: true
  });
  const [lineasTrabajoText, setLineasTrabajoText] = useState("");

  // Cargar datos del centro cuando se abre el modal
  useEffect(() => {
    if (centro && isOpen) {
      setFormData({
        id: centro.id,
        nombre: centro.nombre,
        ubicacion: centro.ubicacion,
        region: centro.region,
        lineasTrabajo: centro.lineasTrabajo,
        visible: centro.visible
      });
      setLineasTrabajoText(centro.lineasTrabajo.join(", "));
    }
  }, [centro, isOpen]);

  const editMutation = useMutation({
    mutationFn: async (data: Partial<InsertCentro>) => {
      if (!centro) throw new Error("No hay centro seleccionado");
      const response = await apiRequest("PUT", `/api/centros/${centro.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Centro actualizado",
        description: "Los datos del centro han sido actualizados exitosamente.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/centros"] });
      queryClient.invalidateQueries({ queryKey: ["/api/centros/visibles"] });
      onClose();
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error al actualizar centro",
        description: error.message || "Ha ocurrido un error al actualizar el centro.",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      id: "",
      nombre: "",
      ubicacion: "",
      region: "",
      lineasTrabajo: [],
      visible: true
    });
    setLineasTrabajoText("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Procesar líneas de trabajo
    const lineasTrabajo = lineasTrabajoText
      .split(",")
      .map(linea => linea.trim())
      .filter(linea => linea.length > 0);

    const dataToSubmit: Partial<InsertCentro> = {
      ...formData,
      lineasTrabajo
    };

    // Validar datos (parcial para edición)
    const result = insertCentroSchema.partial().safeParse(dataToSubmit);
    if (!result.success) {
      toast({
        title: "Datos inválidos",
        description: "Por favor, revisa los campos del formulario.",
        variant: "destructive",
      });
      return;
    }

    editMutation.mutate(dataToSubmit);
  };

  const handleChange = (field: keyof InsertCentro, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleClose = () => {
    if (!editMutation.isPending) {
      resetForm();
      onClose();
    }
  };

  if (!centro) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit className="h-5 w-5" />
            Editar Centro CIT
          </DialogTitle>
          <DialogDescription>
            Modifica los datos del centro {centro.nombre}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="edit-id">ID del Centro</Label>
            <Input
              id="edit-id"
              value={formData.id || ""}
              onChange={(e) => handleChange("id", e.target.value)}
              placeholder="madrid, barcelona, etc."
              disabled={editMutation.isPending}
            />
            <p className="text-xs text-gray-500 mt-1">
              Identificador único (solo letras minúsculas)
            </p>
          </div>

          <div>
            <Label htmlFor="edit-nombre">Nombre del Centro</Label>
            <Input
              id="edit-nombre"
              value={formData.nombre || ""}
              onChange={(e) => handleChange("nombre", e.target.value)}
              placeholder="CIT Madrid"
              disabled={editMutation.isPending}
            />
          </div>

          <div>
            <Label htmlFor="edit-ubicacion">Ubicación</Label>
            <Input
              id="edit-ubicacion"
              value={formData.ubicacion || ""}
              onChange={(e) => handleChange("ubicacion", e.target.value)}
              placeholder="Madrid"
              disabled={editMutation.isPending}
            />
          </div>

          <div>
            <Label htmlFor="edit-region">Región</Label>
            <Input
              id="edit-region"
              value={formData.region || ""}
              onChange={(e) => handleChange("region", e.target.value)}
              placeholder="Comunidad de Madrid"
              disabled={editMutation.isPending}
            />
          </div>

          <div>
            <Label htmlFor="edit-lineas-trabajo">Líneas de Trabajo</Label>
            <Textarea
              id="edit-lineas-trabajo"
              value={lineasTrabajoText}
              onChange={(e) => setLineasTrabajoText(e.target.value)}
              placeholder="Innovación, Tecnología, I+D+i"
              rows={3}
              disabled={editMutation.isPending}
            />
            <p className="text-xs text-gray-500 mt-1">
              Separa las líneas de trabajo con comas
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="edit-visible"
              checked={formData.visible || false}
              onChange={(e) => handleChange("visible", e.target.checked)}
              disabled={editMutation.isPending}
              className="rounded"
            />
            <Label htmlFor="edit-visible">Centro visible</Label>
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={editMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={editMutation.isPending}
            >
              {editMutation.isPending ? "Guardando..." : "Guardar Cambios"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}