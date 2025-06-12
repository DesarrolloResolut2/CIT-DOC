import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formatea el tamaño de archivo en bytes a formato legible
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

/**
 * Formatea una fecha a formato legible en español
 */
export function formatDate(date: string | Date | undefined): string {
  if (!date) return "Fecha no disponible";
  
  const dateObj = typeof date === "string" ? new Date(date) : date;
  
  // Verificar si la fecha es válida
  if (isNaN(dateObj.getTime())) {
    return "Fecha inválida";
  }
  
  return dateObj.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/**
 * Valida si un archivo es PDF válido
 */
export function validatePDFFile(file: File): { isValid: boolean; error?: string } {
  // Verificar extensión
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    return { isValid: false, error: "El archivo debe tener extensión .pdf" };
  }

  // Verificar tipo MIME
  if (file.type !== "application/pdf") {
    return { isValid: false, error: "Solo se permiten archivos PDF" };
  }
  
  // Verificar tamaño (50MB máximo)
  if (file.size > 50 * 1024 * 1024) {
    return { isValid: false, error: "El archivo debe ser menor a 50MB" };
  }

  // Verificar que el archivo no esté vacío
  if (file.size === 0) {
    return { isValid: false, error: "El archivo no puede estar vacío" };
  }
  
  return { isValid: true };
}
