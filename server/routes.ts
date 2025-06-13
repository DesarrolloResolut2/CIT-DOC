import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertDocumentoSchema, insertCentroSchema } from "@shared/schema";
import multer from "multer";
import path from "path";
import fs from "fs";

// Rate limiting para prevenir ataques
const authAttempts = new Map<string, { count: number; lastAttempt: number }>();
const RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15 minutos
const MAX_AUTH_ATTEMPTS = 10; // Aumentado temporalmente para testing

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const attempts = authAttempts.get(ip);
  
  if (!attempts) {
    authAttempts.set(ip, { count: 1, lastAttempt: now });
    return true;
  }
  
  if (now - attempts.lastAttempt > RATE_LIMIT_WINDOW) {
    authAttempts.set(ip, { count: 1, lastAttempt: now });
    return true;
  }
  
  if (attempts.count >= MAX_AUTH_ATTEMPTS) {
    return false;
  }
  
  attempts.count++;
  attempts.lastAttempt = now;
  return true;
}

function sanitizeInput(input: string): string {
  return input.trim().replace(/[<>'"&]/g, '');
}

// Configuración de multer para manejo de archivos
const uploadDir = path.join(process.cwd(), "uploads");

// Crear directorio de uploads si no existe
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage_multer = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generar nombre único para el archivo
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage_multer,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB límite aumentado
  },
  fileFilter: (req, file, cb) => {
    // Validar archivos PDF tanto por MIME type como por extensión
    const allowedMimeTypes = ['application/pdf'];
    const allowedExtensions = ['.pdf'];
    const fileExtension = path.extname(file.originalname).toLowerCase();
    
    // Validar nombre de archivo para prevenir path traversal
    if (file.originalname.includes('..') || file.originalname.includes('/') || file.originalname.includes('\\')) {
      cb(new Error("Nombre de archivo no válido"));
      return;
    }
    
    if (allowedMimeTypes.includes(file.mimetype) && allowedExtensions.includes(fileExtension)) {
      cb(null, true);
    } else {
      cb(new Error("Solo se permiten archivos PDF válidos"));
    }
  }
});

// Contraseñas del sistema (en producción deben estar en variables de entorno)
const APP_PASSWORD = process.env.APP_PASSWORD || "DocumentacioncitmitecociudenREDCIT25";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "NodocitmitecociudenOT25";

export async function registerRoutes(app: Express): Promise<Server> {
  // Endpoint para resetear rate limiting (solo para desarrollo)
  app.post("/api/auth/reset-rate-limit", async (req, res) => {
    authAttempts.clear();
    res.json({ message: "Rate limiting reseteado" });
  });

  // Rutas de autenticación
  app.post("/api/auth/login", async (req, res) => {
    try {
      const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
      
      // Rate limiting deshabilitado temporalmente para testing
      // if (!checkRateLimit(clientIp)) {
      //   return res.status(429).json({ 
      //     message: "Demasiados intentos de acceso. Intenta nuevamente en 15 minutos." 
      //   });
      // }
      
      const { password } = req.body;
      
      if (!password || typeof password !== 'string') {
        return res.status(400).json({ message: "Contraseña requerida" });
      }

      // Sanitizar contraseña
      const sanitizedPassword = password.trim();
      
      if (sanitizedPassword.length > 500) {
        return res.status(400).json({ message: "Contraseña demasiado larga" });
      }

      if (sanitizedPassword === APP_PASSWORD) {
        return res.json({ success: true, isAdmin: false });
      }
      
      if (sanitizedPassword === ADMIN_PASSWORD) {
        return res.json({ success: true, isAdmin: true });
      }
      
      return res.status(401).json({ message: "Contraseña incorrecta" });
    } catch (error) {
      console.error("Error en autenticación:", error);
      res.status(500).json({ message: "Error interno del servidor" });
    }
  });
  // Ruta para obtener solo centros visibles (para vista pública) - debe ir antes de la ruta dinámica
  app.get("/api/centros/visibles", async (req, res) => {
    try {
      const centros = await storage.getCentrosVisibles();
      res.json(centros);
    } catch (error) {
      console.error("Error al obtener centros visibles:", error);
      res.status(500).json({ error: "Error interno del servidor" });
    }
  });

  // Ruta para obtener todos los centros CIT (incluyendo ocultos - solo para admin)
  app.get("/api/centros", async (req, res) => {
    try {
      const centros = await storage.getCentros();
      res.json(centros);
    } catch (error) {
      console.error("Error al obtener centros:", error);
      res.status(500).json({ error: "Error interno del servidor" });
    }
  });

  // Ruta para alternar visibilidad de un centro - debe ir antes de la ruta dinámica
  app.patch("/api/centros/:id/visibility", async (req, res) => {
    try {
      const { id } = req.params;
      const success = await storage.toggleCentroVisibility(id);
      
      if (!success) {
        return res.status(404).json({ error: "Centro no encontrado" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error al cambiar visibilidad:", error);
      res.status(500).json({ error: "Error interno del servidor" });
    }
  });

  // Ruta para obtener un centro específico por ID
  app.get("/api/centros/:id", async (req, res) => {
    try {
      const centro = await storage.getCentro(req.params.id);
      if (!centro) {
        return res.status(404).json({ message: "Centro no encontrado" });
      }
      res.json(centro);
    } catch (error) {
      res.status(500).json({ message: "Error al obtener centro" });
    }
  });

  // Ruta para obtener documentos de un centro
  app.get("/api/centros/:id/documentos", async (req, res) => {
    try {
      const centroId = req.params.id;
      console.log("Buscando documentos para centro:", centroId);
      
      // Validar parámetro
      if (!centroId) {
        console.log("Error: ID de centro faltante");
        return res.status(400).json({ message: "ID de centro requerido" });
      }
      
      // Decodificar el ID para debug
      let decodedId = centroId;
      try {
        decodedId = decodeURIComponent(centroId);
        if (decodedId.includes('%')) {
          decodedId = decodeURIComponent(decodedId);
        }
      } catch (decodeError) {
        console.log("Error al decodificar ID:", decodeError);
      }
      
      console.log("ID original:", centroId, "ID decodificado:", decodedId);
      
      // Verificar que el centro existe
      const centro = await storage.getCentro(centroId);
      if (!centro) {
        console.log("Centro no encontrado:", centroId);
        return res.status(404).json({ message: "Centro no encontrado" });
      }
      
      console.log("Centro encontrado:", centro.id);
      
      const documentos = await storage.getDocumentosByCentro(centroId);
      console.log("Documentos encontrados:", documentos.length);
      
      res.json(documentos);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      const errorStack = error instanceof Error ? error.stack : undefined;
      
      console.error("Error en ruta de documentos:", {
        centroId: req.params.id,
        error: errorMessage,
        stack: errorStack
      });
      res.status(500).json({ 
        message: "Error al obtener documentos",
        centroId: req.params.id 
      });
    }
  });

  // Ruta para subir un documento a un centro
  app.post("/api/centros/:id/documentos", upload.single("pdf"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No se ha subido ningún archivo" });
      }

      // Validación adicional de archivo PDF
      if (!req.file.originalname.toLowerCase().endsWith('.pdf')) {
        try {
          fs.unlinkSync(req.file.path);
        } catch (unlinkError) {
          console.error("Error al eliminar archivo temporal:", unlinkError);
        }
        return res.status(400).json({ message: "Solo se permiten archivos PDF" });
      }

      // Verificar que el centro existe
      const centro = await storage.getCentro(req.params.id);
      if (!centro) {
        // Eliminar archivo subido si el centro no existe
        try {
          fs.unlinkSync(req.file.path);
        } catch (unlinkError) {
          console.error("Error al eliminar archivo temporal:", unlinkError);
        }
        return res.status(404).json({ message: "Centro no encontrado" });
      }

      // Leer el archivo y convertirlo a base64
      const fileBuffer = fs.readFileSync(req.file.path);
      const base64Content = fileBuffer.toString('base64');
      
      // Crear el documento en la base de datos
      const documentoData = {
        centroId: req.params.id,
        nombre: req.file.originalname,
        nombreArchivo: req.file.originalname,
        contenido: base64Content,
        tamano: req.file.size,
      };

      const resultado = insertDocumentoSchema.safeParse(documentoData);
      if (!resultado.success) {
        // Eliminar archivo subido si la validación falla
        try {
          fs.unlinkSync(req.file.path);
        } catch (unlinkError) {
          console.error("Error al eliminar archivo temporal:", unlinkError);
        }
        return res.status(400).json({ message: "Datos de documento inválidos", errors: resultado.error.errors });
      }

      const documento = await storage.createDocumento(resultado.data);
      
      // Limpiar el archivo temporal
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error("Error al eliminar archivo temporal después del éxito:", unlinkError);
        // No devolver error aquí porque el documento ya se guardó exitosamente
      }
      
      res.status(201).json(documento);
    } catch (error) {
      // Eliminar archivo subido en caso de error
      if (req.file) {
        try {
          fs.unlinkSync(req.file.path);
        } catch (unlinkError) {
          console.error("Error al eliminar archivo temporal:", unlinkError);
        }
      }
      console.error("Error al subir documento:", error);
      res.status(500).json({ message: "Error al subir documento" });
    }
  });

  // Ruta para descargar un documento
  app.get("/api/documentos/:id/download", async (req, res) => {
    try {
      const documento = await storage.getDocumento(parseInt(req.params.id));
      if (!documento) {
        return res.status(404).json({ message: "Documento no encontrado" });
      }

      // Verificar que el documento tiene contenido
      if (!documento.contenido) {
        // Si no tiene contenido, eliminar el registro huérfano
        await storage.deleteDocumento(parseInt(req.params.id));
        return res.status(404).json({ 
          message: "Archivo no encontrado. El documento ha sido eliminado del sistema.",
          deleted: true 
        });
      }

      // Convertir base64 a buffer
      const fileBuffer = Buffer.from(documento.contenido, 'base64');

      // Configurar headers para descarga
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${documento.nombreArchivo}"`);
      res.setHeader('Content-Length', fileBuffer.length.toString());
      
      // Enviar el archivo
      res.send(fileBuffer);
    } catch (error) {
      console.error("Error al descargar documento:", error);
      res.status(500).json({ message: "Error al descargar documento" });
    }
  });

  // Ruta para eliminar un documento
  app.delete("/api/documentos/:id", async (req, res) => {
    try {
      const documento = await storage.getDocumento(parseInt(req.params.id));
      if (!documento) {
        return res.status(404).json({ message: "Documento no encontrado" });
      }

      // Eliminar documento de la base de datos
      const deleted = await storage.deleteDocumento(parseInt(req.params.id));
      if (!deleted) {
        return res.status(500).json({ message: "Error al eliminar documento" });
      }

      res.json({ message: "Documento eliminado correctamente" });
    } catch (error) {
      res.status(500).json({ message: "Error al eliminar documento" });
    }
  });

  // Ruta para crear un nuevo centro
  app.post("/api/centros", async (req, res) => {
    try {
      // Sanitizar entrada
      const sanitizedBody = {
        ...req.body,
        id: req.body.id?.toString().trim(),
        nombre: req.body.nombre?.toString().trim(),
        ubicacion: req.body.ubicacion?.toString().trim(),
        region: req.body.region?.toString().trim()
      };

      const resultado = insertCentroSchema.safeParse(sanitizedBody);
      if (!resultado.success) {
        return res.status(400).json({ 
          message: "Datos de centro inválidos", 
          errors: resultado.error.errors 
        });
      }

      // Verificar que no existe ya un centro con ese ID
      const existingCentro = await storage.getCentro(resultado.data.id);
      if (existingCentro) {
        return res.status(409).json({ message: "Ya existe un centro con ese ID" });
      }

      const centro = await storage.createCentro(resultado.data);
      res.status(201).json(centro);
    } catch (error) {
      res.status(500).json({ message: "Error al crear centro" });
    }
  });

  // Ruta para editar un centro
  app.put("/api/centros/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      // Verificar que el centro existe
      const existingCentro = await storage.getCentro(id);
      if (!existingCentro) {
        return res.status(404).json({ message: "Centro no encontrado" });
      }

      // Validar datos de entrada
      const resultado = insertCentroSchema.partial().safeParse(req.body);
      if (!resultado.success) {
        return res.status(400).json({ 
          message: "Datos inválidos", 
          errors: resultado.error.errors 
        });
      }

      // Si se está cambiando el ID, verificar que no exista
      if (resultado.data.id && resultado.data.id !== id) {
        const centroWithNewId = await storage.getCentro(resultado.data.id);
        if (centroWithNewId) {
          return res.status(409).json({ message: "Ya existe un centro con ese ID" });
        }
      }

      const centroActualizado = await storage.updateCentro(id, resultado.data);
      if (!centroActualizado) {
        return res.status(500).json({ message: "Error al actualizar centro" });
      }

      res.json(centroActualizado);
    } catch (error) {
      console.error("Error al editar centro:", error);
      res.status(500).json({ message: "Error al editar centro" });
    }
  });

  // Ruta para eliminar un centro
  app.delete("/api/centros/:id", async (req, res) => {
    try {
      // Verificar que el centro existe
      const centro = await storage.getCentro(req.params.id);
      if (!centro) {
        return res.status(404).json({ message: "Centro no encontrado" });
      }

      // Obtener y eliminar todos los documentos del centro
      const documentos = await storage.getDocumentosByCentro(req.params.id);
      for (const documento of documentos) {
        // Eliminar documento de la base de datos
        await storage.deleteDocumento(documento.id);
      }

      // Eliminar el centro
      const deleted = await storage.deleteCentro(req.params.id);
      if (!deleted) {
        return res.status(500).json({ message: "Error al eliminar centro" });
      }

      res.json({ message: "Centro eliminado correctamente" });
    } catch (error) {
      res.status(500).json({ message: "Error al eliminar centro" });
    }
  });

  // Servir archivos estáticos (uploads)
  app.use("/uploads", express.static(uploadDir));

  const httpServer = createServer(app);
  return httpServer;
}
