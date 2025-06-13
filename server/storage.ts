import { centros, documentos, type Centro, type InsertCentro, type Documento, type InsertDocumento } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import fs from "fs";

// Interfaz de almacenamiento que define las operaciones CRUD necesarias
export interface IStorage {
  // Operaciones de centros
  getCentros(): Promise<Centro[]>;
  getCentrosVisibles(): Promise<Centro[]>;
  getCentro(id: string): Promise<Centro | undefined>;
  createCentro(centro: InsertCentro): Promise<Centro>;
  deleteCentro(id: string): Promise<boolean>;
  toggleCentroVisibility(id: string): Promise<boolean>;
  
  // Operaciones de documentos
  getDocumentosByCentro(centroId: string): Promise<Documento[]>;
  createDocumento(documento: InsertDocumento): Promise<Documento>;
  deleteDocumento(id: number): Promise<boolean>;
  getDocumento(id: number): Promise<Documento | undefined>;
}

// Implementación en memoria para almacenamiento
export class MemStorage implements IStorage {
  private centros: Map<string, Centro>;
  private documentos: Map<number, Documento>;
  private currentDocId: number;

  constructor() {
    this.centros = new Map();
    this.documentos = new Map();
    this.currentDocId = 1;
    
    // Inicializar con los 12 centros CIT
    this.initializeCentros();
  }

  private initializeCentros() {
    const centrosData: Centro[] = [
      {
        id: "madrid",
        nombre: "CIT Madrid",
        ubicacion: "Madrid",
        region: "Comunidad de Madrid",
        lineasTrabajo: ["Innovación", "Tecnología", "I+D+i"],
        visible: true
      },
      {
        id: "barcelona",
        nombre: "CIT Barcelona",
        ubicacion: "Barcelona",
        region: "Cataluña",
        lineasTrabajo: ["Biotecnología", "Salud", "Farmacia"],
        visible: true
      },
      {
        id: "valencia",
        nombre: "CIT Valencia",
        ubicacion: "Valencia",
        region: "Comunidad Valenciana",
        lineasTrabajo: ["Agroalimentario", "Sostenibilidad", "Medio Ambiente"],
        visible: true
      },
      {
        id: "sevilla",
        nombre: "CIT Sevilla",
        ubicacion: "Sevilla",
        region: "Andalucía",
        lineasTrabajo: ["Energías Renovables", "Solar", "Eficiencia"],
        visible: true
      },
      {
        id: "bilbao",
        nombre: "CIT Bilbao",
        ubicacion: "Bilbao",
        region: "País Vasco",
        lineasTrabajo: ["Industrial", "Manufactura", "Metalurgia"],
        visible: true
      },
      {
        id: "zaragoza",
        nombre: "CIT Zaragoza",
        ubicacion: "Zaragoza",
        region: "Aragón",
        lineasTrabajo: ["Logística", "Transporte", "Movilidad"],
        visible: true
      },
      {
        id: "vigo",
        nombre: "CIT Vigo",
        ubicacion: "Vigo",
        region: "Galicia",
        lineasTrabajo: ["Marino", "Pesca", "Acuicultura"],
        visible: true
      },
      {
        id: "palma",
        nombre: "CIT Palma",
        ubicacion: "Palma",
        region: "Islas Baleares",
        lineasTrabajo: ["Turismo", "Hospitalidad", "Servicios"],
        visible: true
      },
      {
        id: "laspalmas",
        nombre: "CIT Las Palmas",
        ubicacion: "Las Palmas",
        region: "Canarias",
        lineasTrabajo: ["Eólica", "Insular", "Sostenible"],
        visible: true
      },
      {
        id: "murcia",
        nombre: "CIT Murcia",
        ubicacion: "Murcia",
        region: "Región de Murcia",
        lineasTrabajo: ["Agricultura", "Alimentaria", "Conservación"],
        visible: true
      },
      {
        id: "santander",
        nombre: "CIT Santander",
        ubicacion: "Santander",
        region: "Cantabria",
        lineasTrabajo: ["Náutica", "Ingeniería", "Coastal"],
        visible: true
      },
      {
        id: "teruel",
        nombre: "CIT Teruel",
        ubicacion: "Teruel",
        region: "Aragón",
        lineasTrabajo: ["Rural", "Desarrollo", "Territorial"],
        visible: true
      }
    ];

    centrosData.forEach(centro => {
      this.centros.set(centro.id, centro);
    });
  }

  async getCentros(): Promise<Centro[]> {
    return Array.from(this.centros.values());
  }

  async getCentrosVisibles(): Promise<Centro[]> {
    return Array.from(this.centros.values()).filter(centro => centro.visible);
  }

  async getCentro(id: string): Promise<Centro | undefined> {
    return this.centros.get(id);
  }

  async toggleCentroVisibility(id: string): Promise<boolean> {
    const centro = this.centros.get(id);
    if (!centro) return false;
    
    centro.visible = !centro.visible;
    this.centros.set(id, centro);
    return true;
  }

  async createCentro(insertCentro: InsertCentro): Promise<Centro> {
    const centro: Centro = { ...insertCentro, visible: insertCentro.visible ?? true };
    this.centros.set(centro.id, centro);
    return centro;
  }

  async deleteCentro(id: string): Promise<boolean> {
    return this.centros.delete(id);
  }

  async getDocumentosByCentro(centroId: string): Promise<Documento[]> {
    return Array.from(this.documentos.values())
      .filter(doc => doc.centroId === centroId)
      .sort((a, b) => new Date(b.fechaSubida).getTime() - new Date(a.fechaSubida).getTime());
  }

  async createDocumento(insertDocumento: InsertDocumento): Promise<Documento> {
    const id = this.currentDocId++;
    const documento: Documento = {
      ...insertDocumento,
      id,
      fechaSubida: new Date(),
    };
    this.documentos.set(id, documento);
    return documento;
  }

  async deleteDocumento(id: number): Promise<boolean> {
    return this.documentos.delete(id);
  }

  async getDocumento(id: number): Promise<Documento | undefined> {
    return this.documentos.get(id);
  }
}

// Implementación con base de datos PostgreSQL usando Drizzle
export class DatabaseStorage implements IStorage {
  private hasInitialized = false;
  
  // Inicializar los datos de centros en la base de datos si no existen
  async initializeCentros() {
    // Solo inicializar una vez por sesión del servidor
    if (this.hasInitialized) return;
    
    const existingCentros = await db.select().from(centros);
    
    if (existingCentros.length === 0) {
      this.hasInitialized = true;
      const centrosData: InsertCentro[] = [
        {
          id: "madrid",
          nombre: "CIT Madrid",
          ubicacion: "Madrid",
          region: "Comunidad de Madrid",
          lineasTrabajo: ["Innovación", "Tecnología", "I+D+i"]
        },
        {
          id: "barcelona",
          nombre: "CIT Barcelona",
          ubicacion: "Barcelona",
          region: "Cataluña",
          lineasTrabajo: ["Biotecnología", "Salud", "Farmacia"]
        },
        {
          id: "valencia",
          nombre: "CIT Valencia",
          ubicacion: "Valencia",
          region: "Comunidad Valenciana",
          lineasTrabajo: ["Agroalimentario", "Sostenibilidad", "Medio Ambiente"]
        },
        {
          id: "sevilla",
          nombre: "CIT Sevilla",
          ubicacion: "Sevilla",
          region: "Andalucía",
          lineasTrabajo: ["Energías Renovables", "Solar", "Eficiencia"]
        },
        {
          id: "bilbao",
          nombre: "CIT Bilbao",
          ubicacion: "Bilbao",
          region: "País Vasco",
          lineasTrabajo: ["Industrial", "Manufactura", "Metalurgia"]
        },
        {
          id: "zaragoza",
          nombre: "CIT Zaragoza",
          ubicacion: "Zaragoza",
          region: "Aragón",
          lineasTrabajo: ["Logística", "Transporte", "Movilidad"]
        },
        {
          id: "vigo",
          nombre: "CIT Vigo",
          ubicacion: "Vigo",
          region: "Galicia",
          lineasTrabajo: ["Marino", "Pesca", "Acuicultura"]
        },
        {
          id: "palma",
          nombre: "CIT Palma",
          ubicacion: "Palma",
          region: "Islas Baleares",
          lineasTrabajo: ["Turismo", "Hospitalidad", "Servicios"]
        },
        {
          id: "laspalmas",
          nombre: "CIT Las Palmas",
          ubicacion: "Las Palmas",
          region: "Canarias",
          lineasTrabajo: ["Eólica", "Insular", "Sostenible"]
        },
        {
          id: "murcia",
          nombre: "CIT Murcia",
          ubicacion: "Murcia",
          region: "Región de Murcia",
          lineasTrabajo: ["Agricultura", "Alimentaria", "Conservación"]
        },
        {
          id: "santander",
          nombre: "CIT Santander",
          ubicacion: "Santander",
          region: "Cantabria",
          lineasTrabajo: ["Náutica", "Ingeniería", "Coastal"]
        },
        {
          id: "teruel",
          nombre: "CIT Teruel",
          ubicacion: "Teruel",
          region: "Aragón",
          lineasTrabajo: ["Rural", "Desarrollo", "Territorial"]
        }
      ];

      await db.insert(centros).values(centrosData);
    } else {
      // Marcar como inicializado si ya existen centros
      this.hasInitialized = true;
    }
  }

  async getCentros(): Promise<Centro[]> {
    await this.initializeCentros();
    return await db.select().from(centros);
  }

  async getCentrosVisibles(): Promise<Centro[]> {
    await this.initializeCentros();
    return await db.select().from(centros).where(eq(centros.visible, true));
  }

  async getCentro(id: string): Promise<Centro | undefined> {
    try {
      // Validar y sanitizar el ID antes de la consulta
      if (!id || typeof id !== 'string' || id.length > 50) {
        return undefined;
      }
      
      // Decodificar URL y normalizar
      const decodedId = decodeURIComponent(id.trim());
      
      // Buscar primero por ID exacto
      let [centro] = await db.select().from(centros).where(eq(centros.id, decodedId));
      
      // Si no se encuentra, buscar por ID en minúsculas
      if (!centro) {
        const lowerCaseId = decodedId.toLowerCase();
        [centro] = await db.select().from(centros).where(eq(centros.id, lowerCaseId));
      }
      
      return centro || undefined;
    } catch (error) {
      console.error("Error al obtener centro:", error);
      return undefined;
    }
  }

  async toggleCentroVisibility(id: string): Promise<boolean> {
    const centro = await this.getCentro(id);
    if (!centro) return false;
    
    const result = await db
      .update(centros)
      .set({ visible: !centro.visible })
      .where(eq(centros.id, id));
    
    return result.rowCount ? result.rowCount > 0 : false;
  }

  async createCentro(insertCentro: InsertCentro): Promise<Centro> {
    const [centro] = await db
      .insert(centros)
      .values(insertCentro)
      .returning();
    return centro;
  }

  async deleteCentro(id: string): Promise<boolean> {
    const result = await db
      .delete(centros)
      .where(eq(centros.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  async getDocumentosByCentro(centroId: string): Promise<Documento[]> {
    try {
      // Validar y sanitizar centroId
      if (!centroId || typeof centroId !== 'string') {
        console.error("ID de centro inválido:", centroId);
        return [];
      }
      
      // Decodificar URL y normalizar
      const decodedId = decodeURIComponent(centroId.trim());
      
      // Verificar que el centro existe para obtener el ID correcto
      const centro = await this.getCentro(centroId);
      const actualId = centro ? centro.id : decodedId;
      
      const docs = await db
        .select()
        .from(documentos)
        .where(eq(documentos.centroId, actualId))
        .orderBy(documentos.fechaSubida);
        
      return docs.reverse(); // Mostrar más recientes primero
    } catch (error) {
      console.error("Error al obtener documentos para centro:", centroId, error);
      return [];
    }
  }

  async createDocumento(insertDocumento: InsertDocumento): Promise<Documento> {
    try {
      // Validar datos antes de insertar
      if (!insertDocumento.centroId || !insertDocumento.nombre || !insertDocumento.contenido) {
        throw new Error("Datos de documento incompletos");
      }
      
      // Verificar tamaño del contenido base64 (límite 50MB)
      if (insertDocumento.contenido.length > 67108864) { // ~50MB en base64
        throw new Error("Archivo demasiado grande");
      }
      
      const [documento] = await db
        .insert(documentos)
        .values({
          ...insertDocumento,
          nombre: insertDocumento.nombre.substring(0, 255), // Limitar nombre
          nombreArchivo: insertDocumento.nombreArchivo.substring(0, 255)
        })
        .returning();
      return documento;
    } catch (error) {
      console.error("Error al crear documento:", error);
      throw error;
    }
  }

  async deleteDocumento(id: number): Promise<boolean> {
    const result = await db
      .delete(documentos)
      .where(eq(documentos.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  async getDocumento(id: number): Promise<Documento | undefined> {
    const [documento] = await db.select().from(documentos).where(eq(documentos.id, id));
    return documento || undefined;
  }
}

export const storage = new DatabaseStorage();
