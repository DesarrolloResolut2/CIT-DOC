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
  updateCentro(id: string, centro: Partial<InsertCentro>): Promise<Centro | undefined>;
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

  async updateCentro(id: string, updateData: Partial<InsertCentro>): Promise<Centro | undefined> {
    const centro = this.centros.get(id);
    if (!centro) return undefined;
    
    const updatedCentro: Centro = { ...centro, ...updateData };
    this.centros.set(id, updatedCentro);
    return updatedCentro;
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
          id: "Badajoz",
          nombre: "CIT Lab Badajoz",
          ubicacion: "Badajoz",
          region: "Extremadura",
          lineasTrabajo: ["Innovación", "Tecnología", "Laboratorio"]
        },
        {
          id: "Cáceres",
          nombre: "CIT Circular FAB Cáceres",
          ubicacion: "Cáceres",
          region: "Extremadura",
          lineasTrabajo: ["Economía Circular", "Fabricación", "Sostenibilidad"]
        },
        {
          id: "Jaén",
          nombre: "CIT Jaén",
          ubicacion: "Jaén",
          region: "Andalucía",
          lineasTrabajo: ["Olivar", "Agroalimentario", "Aceite"]
        },
        {
          id: "León",
          nombre: "CIT León Sostenible",
          ubicacion: "León",
          region: "Castilla y León",
          lineasTrabajo: ["Sostenibilidad", "Minería", "Energía"]
        },
        {
          id: "Cuenca",
          nombre: "CIT Cuenca",
          ubicacion: "Cuenca",
          region: "Castilla-La Mancha",
          lineasTrabajo: ["Patrimonio", "Turismo", "Cultural"]
        },
        {
          id: "Teruel",
          nombre: "CIT Teruel",
          ubicacion: "Teruel",
          region: "Aragón",
          lineasTrabajo: ["Rural", "Desarrollo", "Territorial"]
        },
        {
          id: "Soria",
          nombre: "CIT Soria",
          ubicacion: "Soria",
          region: "Castilla y León",
          lineasTrabajo: ["Despoblación", "Innovación Rural", "Desarrollo"]
        },
        {
          id: "Alto Aragón",
          nombre: "CIT Alto Aragón",
          ubicacion: "Huesca",
          region: "Aragón",
          lineasTrabajo: ["Montaña", "Pirineos", "Turismo Rural"]
        },
        {
          id: "Valencia",
          nombre: "CIT Valencia",
          ubicacion: "Valencia",
          region: "Comunidad Valenciana",
          lineasTrabajo: ["Agroalimentario", "Cítricos", "Innovación"]
        },
        {
          id: "Lugo",
          nombre: "CIT Lugo",
          ubicacion: "Lugo",
          region: "Galicia",
          lineasTrabajo: ["Forestal", "Madera", "Bioeconomía"]
        },
        {
          id: "Ourense",
          nombre: "CIT Ourense",
          ubicacion: "Ourense",
          region: "Galicia",
          lineasTrabajo: ["Termal", "Bienestar", "Salud"]
        },
        {
          id: "Asturias",
          nombre: "CIT Asturias",
          ubicacion: "Oviedo",
          region: "Asturias",
          lineasTrabajo: ["Industrial", "Siderurgia", "Energía"]
        },
        {
          id: "Guadalajara",
          nombre: "CIT Guadalajara",
          ubicacion: "Guadalajara",
          region: "Castilla-La Mancha",
          lineasTrabajo: ["Logística", "Automoción", "Industrial"]
        },
        {
          id: "Tarragona",
          nombre: "CIT Tarragona",
          ubicacion: "Tarragona",
          region: "Cataluña",
          lineasTrabajo: ["Químico", "Petroquímico", "Industrial"]
        },
        {
          id: "Castellón",
          nombre: "CIT Castellón",
          ubicacion: "Castellón",
          region: "Comunidad Valenciana",
          lineasTrabajo: ["Cerámica", "Azulejo", "Materiales"]
        },
        {
          id: "Navarra",
          nombre: "CIT Navarra",
          ubicacion: "Pamplona",
          region: "Navarra",
          lineasTrabajo: ["Renovables", "Eólica", "Energía"]
        },
        {
          id: "Burgos",
          nombre: "CIT Burgos",
          ubicacion: "Burgos",
          region: "Castilla y León",
          lineasTrabajo: ["Automoción", "Industrial", "Logística"]
        },
        {
          id: "Lleida",
          nombre: "CIT Célula de Innovacion Terres de Lleida, Pirineu i Aran",
          ubicacion: "Lleida",
          region: "Cataluña",
          lineasTrabajo: ["Agroalimentario", "Frutas", "Rural"]
        },
        {
          id: "Palencia",
          nombre: "CIT Palencia",
          ubicacion: "Palencia",
          region: "Castilla y León",
          lineasTrabajo: ["Agroalimentario", "Cereales", "Ganadería"]
        },
        {
          id: "Vall d'aran",
          nombre: "CIT HÉPIC Vall d'Arán",
          ubicacion: "Vall d'Aran",
          region: "Cataluña",
          lineasTrabajo: ["Turismo", "Montaña", "Nieve"]
        },
        {
          id: "Ciudad Real",
          nombre: "CIT Ciudad Real",
          ubicacion: "Ciudad Real",
          region: "Castilla-La Mancha",
          lineasTrabajo: ["Vitivinícola", "Agricultura", "Alimentaria"]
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
      if (!id || typeof id !== 'string' || id.length > 100) {
        return undefined;
      }
      
      // Decodificar URL múltiples veces para manejar doble codificación
      let decodedId = id.trim();
      try {
        decodedId = decodeURIComponent(decodedId);
        // Intentar decodificar otra vez por si está doblemente codificado
        if (decodedId.includes('%')) {
          decodedId = decodeURIComponent(decodedId);
        }
      } catch (decodeError) {
        // Si falla la decodificación, usar el ID original
        decodedId = id.trim();
      }
      
      // Buscar por ID exacto
      const [centro] = await db.select().from(centros).where(eq(centros.id, decodedId));
      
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

  async updateCentro(id: string, updateData: Partial<InsertCentro>): Promise<Centro | undefined> {
    try {
      const [centro] = await db
        .update(centros)
        .set(updateData)
        .where(eq(centros.id, id))
        .returning();
      return centro || undefined;
    } catch (error) {
      console.error("Error al actualizar centro:", error);
      return undefined;
    }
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
      
      // Decodificar URL múltiples veces para manejar doble codificación
      let decodedId = centroId.trim();
      try {
        decodedId = decodeURIComponent(decodedId);
        // Intentar decodificar otra vez por si está doblemente codificado
        if (decodedId.includes('%')) {
          decodedId = decodeURIComponent(decodedId);
        }
      } catch (decodeError) {
        // Si falla la decodificación, usar el ID original
        decodedId = centroId.trim();
      }
      
      // Usar el ID decodificado directamente para la consulta
      const docs = await db
        .select()
        .from(documentos)
        .where(eq(documentos.centroId, decodedId))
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
