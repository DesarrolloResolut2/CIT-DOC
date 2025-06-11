import { centros, documentos, type Centro, type InsertCentro, type Documento, type InsertDocumento } from "@shared/schema";

// Interfaz de almacenamiento que define las operaciones CRUD necesarias
export interface IStorage {
  // Operaciones de centros
  getCentros(): Promise<Centro[]>;
  getCentro(id: string): Promise<Centro | undefined>;
  createCentro(centro: InsertCentro): Promise<Centro>;
  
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

    centrosData.forEach(centro => {
      this.centros.set(centro.id, centro);
    });
  }

  async getCentros(): Promise<Centro[]> {
    return Array.from(this.centros.values());
  }

  async getCentro(id: string): Promise<Centro | undefined> {
    return this.centros.get(id);
  }

  async createCentro(insertCentro: InsertCentro): Promise<Centro> {
    const centro: Centro = { ...insertCentro };
    this.centros.set(centro.id, centro);
    return centro;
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

export const storage = new MemStorage();
