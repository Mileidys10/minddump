import { Injectable, inject } from '@angular/core';
import { DatabaseService, generateSyncId } from '../repositories/database.service';
import { Espacio } from '../models';

export const UTILES_ESPACIO_NOMBRE = 'Útiles';
export const STORAGE_KEY_DEMO_CLEARED = 'minddump_demo_cleared';

@Injectable({
  providedIn: 'root'
})
export class AppInitService {
  private readonly dbService = inject(DatabaseService);

  async init(): Promise<void> {
    await this.initUtilesSpace();
    if (this.dbService.mode === 'demo') {
      await this.seedDemoDataIfEmpty();
    }
  }

  async initUtilesSpace(): Promise<Espacio> {
    const existing = await this.dbService.espacios
      .filter((espacio: Espacio) => espacio.esSistema === true || espacio.nombre === UTILES_ESPACIO_NOMBRE)
      .first();

    if (existing) {
      // Si existe pero no tenía marcado esSistema, asegurar que lo tenga
      if (!existing.esSistema) {
        existing.esSistema = true;
        if (existing.id) {
          await this.dbService.espacios.update(existing.id, { esSistema: true });
        }
      }
      return existing;
    }

    const utiles: Espacio = {
      nombre: UTILES_ESPACIO_NOMBRE,
      titulo: UTILES_ESPACIO_NOMBRE,
      descripcion: 'Espacio predefinido del sistema para elementos generales y utilidades',
      color: '#6366f1',
      esSistema: true,
      fechaCreacion: new Date().toISOString(),
      syncId: generateSyncId(),
      syncPending: false,
      deletedAt: null
    };

    const id = await this.dbService.espacios.add(utiles);
    return { ...utiles, id };
  }

  async seedDemoDataIfEmpty(): Promise<void> {
    if (this.dbService.mode !== 'demo') return;
    if (typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY_DEMO_CLEARED) === 'true') {
      return;
    }

    const [inboxCount, notasCount, tareasCount, eventosCount] = await Promise.all([
      this.dbService.inbox.count(),
      this.dbService.notas.count(),
      this.dbService.tareas.count(),
      this.dbService.eventos.count()
    ]);

    if (inboxCount > 0 || notasCount > 0 || tareasCount > 0 || eventosCount > 0) {
      return;
    }

    const utiles = await this.initUtilesSpace();
    const ahora = Date.now();
    const haceMin = (m: number) => new Date(ahora - m * 60_000).toISOString();
    const haceHoras = (h: number) => new Date(ahora - h * 3_600_000).toISOString();
    const enDias = (d: number, hour?: number, minute = 0) => {
      const fecha = new Date(ahora + d * 86_400_000);
      if (hour !== undefined) {
        fecha.setHours(hour, minute, 0, 0);
      }
      return fecha.toISOString();
    };

    const espaciosExistentes = await this.dbService.espacios.toArray();
    let universidad = espaciosExistentes.find(e => e.nombre === 'Universidad');
    if (!universidad) {
      const universidadData: Espacio = {
        nombre: 'Universidad',
        titulo: 'Universidad',
        descripcion: 'Apuntes, entregas y seminarios del semestre actual.',
        color: '#0ea5e9',
        esSistema: false,
        fechaCreacion: haceHoras(72),
        syncId: generateSyncId(),
        syncPending: false,
        deletedAt: null
      };
      const id = await this.dbService.espacios.add(universidadData);
      universidad = { ...universidadData, id };
    }

    const proyectos = espaciosExistentes.find(e => e.nombre === 'Proyectos');
    if (!proyectos) {
      await this.dbService.espacios.add({
        nombre: 'Proyectos',
        titulo: 'Proyectos',
        descripcion: 'Ideas técnicas, prototipos y mejoras del portafolio.',
        color: '#10b981',
        esSistema: false,
        fechaCreacion: haceHoras(48),
        syncId: generateSyncId(),
        syncPending: false,
        deletedAt: null
      });
    }

    const utilesId = utiles.id ?? null;
    const uniId = universidad.id ?? null;

    await this.dbService.inbox.bulkAdd([
      {
        titulo: 'Revisar artículo sobre arquitectura offline-first',
        descripcion: 'Comparar IndexedDB con Dexie y estrategias de resolución de conflictos.',
        organizado: false,
        fechaCreacion: haceMin(25),
        syncId: generateSyncId(),
        syncPending: false,
        deletedAt: null
      },
      {
        titulo: 'Pedir tutoría de Bases de Datos II',
        descripcion: 'Resolver dudas sobre índices compuestos y planes de ejecución.',
        organizado: false,
        fechaCreacion: haceHoras(2),
        syncId: generateSyncId(),
        syncPending: false,
        deletedAt: null
      },
      {
        titulo: 'Idea para presentar la demo del portafolio',
        descripcion: 'Mostrar captura rápida, conversión a tarea y uso sin conexión en vivo.',
        organizado: false,
        fechaCreacion: haceHoras(5),
        syncId: generateSyncId(),
        syncPending: false,
        deletedAt: null
      },
      {
        titulo: 'Comprar cuaderno de apuntes y marcadores',
        descripcion: 'Para diagramas de clase y esquemas del laboratorio.',
        organizado: false,
        fechaCreacion: enDias(-1),
        syncId: generateSyncId(),
        syncPending: false,
        deletedAt: null
      }
    ]);

    await this.dbService.notas.bulkAdd([
      {
        titulo: 'Resumen: Normalización en Bases de Datos',
        contenido: '1FN: atributos atómicos sin grupos repetidos.\n2FN: sin dependencias funcionales parciales respecto a la clave compuesta.\n3FN: sin dependencias transitivas entre atributos no clave.',
        categoria: 'Estudio',
        espacioId: utilesId,
        fechaCreacion: haceHoras(36),
        fechaActualizacion: haceHoras(6),
        syncId: generateSyncId(),
        syncPending: false,
        deletedAt: null
      },
      {
        titulo: 'Comandos esenciales de Git para trabajo en equipo',
        contenido: 'git status — revisa cambios locales.\ngit checkout -b feature/nombre — crea una rama nueva.\ngit pull --rebase origin main — integra cambios sin commits de fusión innecesarios.',
        categoria: 'Desarrollo',
        espacioId: utilesId,
        fechaCreacion: haceHoras(24),
        fechaActualizacion: haceHoras(4),
        syncId: generateSyncId(),
        syncPending: false,
        deletedAt: null
      },
      {
        titulo: 'Estructura del anteproyecto de grado',
        contenido: 'Secciones requeridas: planteamiento del problema, justificación, objetivos general y específicos, marco teórico, metodología y cronograma de entregas.',
        categoria: 'Tesis',
        espacioId: uniId,
        fechaCreacion: haceHoras(60),
        fechaActualizacion: haceHoras(12),
        syncId: generateSyncId(),
        syncPending: false,
        deletedAt: null
      }
    ]);

    await this.dbService.tareas.bulkAdd([
      {
        titulo: 'Entregar informe del laboratorio de redes',
        descripcion: 'Incluir capturas de Wireshark, tabla de subredes y conclusiones.',
        estado: 'En progreso',
        prioridad: 'Urgente',
        fechaLimite: enDias(1, 23, 59),
        categoria: 'Universidad',
        espacioId: utilesId,
        fechaCreacion: haceHoras(30),
        fechaActualizacion: haceHoras(3),
        syncId: generateSyncId(),
        syncPending: false,
        deletedAt: null
      },
      {
        titulo: 'Preparar exposición de Ingeniería de Software',
        descripcion: 'Revisar diapositivas sobre pruebas unitarias y arquitectura limpia.',
        estado: 'Pendiente',
        prioridad: 'Normal',
        fechaLimite: enDias(3, 18, 0),
        categoria: 'Estudio',
        espacioId: utilesId,
        fechaCreacion: haceHoras(20),
        fechaActualizacion: haceHoras(5),
        syncId: generateSyncId(),
        syncPending: false,
        deletedAt: null
      },
      {
        titulo: 'Organizar apuntes del primer corte',
        descripcion: 'Clasificar notas por materia y archivar los borradores antiguos.',
        estado: 'Pendiente',
        prioridad: 'Baja',
        fechaLimite: enDias(6, 20, 0),
        categoria: 'Personal',
        espacioId: uniId,
        fechaCreacion: haceHoras(15),
        fechaActualizacion: haceHoras(10),
        syncId: generateSyncId(),
        syncPending: false,
        deletedAt: null
      }
    ]);

    await this.dbService.eventos.bulkAdd([
      {
        titulo: 'Seminario de Arquitectura de Software',
        descripcion: 'Charla presencial en el auditorio principal sobre diseño modular y escalabilidad.',
        fechaInicio: enDias(1, 10, 0),
        fechaFin: enDias(1, 11, 30),
        categoria: 'Académico',
        espacioId: uniId,
        fechaCreacion: haceHoras(40),
        syncId: generateSyncId(),
        syncPending: false,
        deletedAt: null
      },
      {
        titulo: 'Reunión de avance con equipo de proyecto',
        descripcion: 'Revisión de entregables, pendientes de interfaz y próximos hitos.',
        fechaInicio: enDias(3, 15, 0),
        fechaFin: enDias(3, 16, 0),
        categoria: 'Proyecto',
        espacioId: utilesId,
        fechaCreacion: haceHoras(28),
        syncId: generateSyncId(),
        syncPending: false,
        deletedAt: null
      }
    ]);
  }

  async borrarTodoYReiniciar(): Promise<Espacio> {
    await Promise.all([
      this.dbService.espacios.clear(),
      this.dbService.inbox.clear(),
      this.dbService.notas.clear(),
      this.dbService.tareas.clear(),
      this.dbService.eventos.clear(),
      this.dbService.recordatorios.clear()
    ]);
    if (this.dbService.mode === 'demo' && typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_DEMO_CLEARED, 'true');
    }
    return await this.initUtilesSpace();
  }
}
