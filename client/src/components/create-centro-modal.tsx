import { useState } from "react";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { insertCentroSchema, type InsertCentro } from "@shared/schema";

interface CreateCentroModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CreateCentroModal({ isOpen, onClose }: CreateCentroModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<InsertCentro>({
    id: "",
    nombre: "",
    ubicacion: "",
    region: "",
    lineasTrabajo: [],
    visible: true
  });
  const [lineasTrabajoText, setLineasTrabajoText] = useState("");

  const createMutation = useMutation({
    mutationFn: async (data: InsertCentro) => {
      const response = await apiRequest("POST", "/api/centros", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Centro creado",
        description: "El nuevo centro CIT ha sido creado exitosamente.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/centros"] });
      onClose();
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error al crear centro",
        description: error.message || "Ha ocurrido un error al crear el centro.",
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
    
    // Procesar líneas de trabajo desde el texto
    const lineasArray = lineasTrabajoText
      .split(",")
      .map(linea => linea.trim())
      .filter(linea => linea.length > 0);

    const dataToSubmit = {
      ...formData,
      lineasTrabajo: lineasArray
    };

    // Validar datos
    const result = insertCentroSchema.safeParse(dataToSubmit);
    if (!result.success) {
      toast({
        title: "Datos inválidos",
        description: "Por favor, revisa los campos del formulario.",
        variant: "destructive",
      });
      return;
    }

    createMutation.mutate(dataToSubmit);
  };

  const handleChange = (field: keyof InsertCentro, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleClose = () => {
    if (!createMutation.isPending) {
      resetForm();
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Crear Nuevo Centro CIT
          </DialogTitle>
          <DialogDescription>
            Completa los campos para agregar un nuevo centro a la red CIT
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="id">ID del Centro</Label>
            <Input
              id="id"
              value={formData.id}
              onChange={(e) => handleChange("id", e.target.value)}
              placeholder="madrid, barcelona, etc."
              required
              disabled={createMutation.isPending}
            />
            <p className="text-xs text-gray-500 mt-1">
              Identificador único (solo letras minúsculas)
            </p>
          </div>

          <div>
            <Label htmlFor="nombre">Nombre del Centro</Label>
            <Input
              id="nombre"
              value={formData.nombre}
              onChange={(e) => handleChange("nombre", e.target.value)}
              placeholder="CIT Madrid"
              required
              disabled={createMutation.isPending}
            />
          </div>

          <div>
            <Label htmlFor="ubicacion">Ubicación</Label>
            <Input
              id="ubicacion"
              value={formData.ubicacion}
              onChange={(e) => handleChange("ubicacion", e.target.value)}
              placeholder="Madrid"
              required
              disabled={createMutation.isPending}
            />
          </div>

          <div>
            <Label htmlFor="region">Región</Label>
            <Input
              id="region"
              value={formData.region}
              onChange={(e) => handleChange("region", e.target.value)}
              placeholder="Comunidad de Madrid"
              required
              disabled={createMutation.isPending}
            />
          </div>

          <div>
            <Label htmlFor="lineasTrabajo">Líneas de Trabajo</Label>
            <Textarea
              id="lineasTrabajo"
              value={lineasTrabajoText}
              onChange={(e) => setLineasTrabajoText(e.target.value)}
              placeholder="Innovación, Tecnología, I+D+i"
              rows={3}
              disabled={createMutation.isPending}
            />
            <p className="text-xs text-gray-500 mt-1">
              Separar con comas las diferentes líneas de trabajo
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={createMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending || !formData.id || !formData.nombre}
            >
              {createMutation.isPending ? "Creando..." : "Crear Centro"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}