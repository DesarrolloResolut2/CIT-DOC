import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Tabla de centros CIT
export const centros = pgTable("centros", {
  id: text("id").primaryKey(), // madrid, barcelona, valencia, etc.
  nombre: text("nombre").notNull(),
  ubicacion: text("ubicacion").notNull(),
  region: text("region").notNull(),
  lineasTrabajo: text("lineas_trabajo").array().notNull(), // Array de strings con las líneas de trabajo
  visible: boolean("visible").default(true).notNull(), // Campo para controlar visibilidad
});

// Tabla de documentos PDF
export const documentos = pgTable("documentos", {
  id: serial("id").primaryKey(),
  centroId: text("centro_id").notNull().references(() => centros.id),
  nombre: text("nombre").notNull(),
  nombreArchivo: text("nombre_archivo").notNull(), // nombre original del archivo
  rutaArchivo: text("ruta_archivo").notNull(), // ruta donde se almacena el archivo
  tamano: integer("tamano").notNull(), // tamaño en bytes
  fechaSubida: timestamp("fecha_subida").defaultNow().notNull(),
});

// Schemas de inserción
export const insertCentroSchema = createInsertSchema(centros);
export const insertDocumentoSchema = createInsertSchema(documentos).omit({
  id: true,
  fechaSubida: true,
});

// Tipos
export type Centro = typeof centros.$inferSelect;
export type InsertCentro = z.infer<typeof insertCentroSchema>;
export type Documento = typeof documentos.$inferSelect;
export type InsertDocumento = z.infer<typeof insertDocumentoSchema>;
