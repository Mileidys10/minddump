import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NotificacionService, EstadoPermiso } from '../../services/notificacion.service';
import { TemaService, TemaVisual } from '../../services/tema.service';
import { PwaUpdateService } from '../../services/pwa-update.service';
import { AppInitService } from '../../services/init.service';
import { InboxService } from '../../services/inbox.service';
import { NotaService } from '../../services/nota.service';
import { TareaService } from '../../services/tarea.service';
import { EventoService } from '../../services/evento.service';
import { EspacioService } from '../../services/espacio.service';
import { RecordatorioService } from '../../services/recordatorio.service';
import { AuthService } from '../../services/auth.service';
import { FirestoreSyncService } from '../../services/firestore-sync.service';
import { FirebaseService, FirebaseConfig } from '../../services/firebase.service';
import { BackupService } from '../../services/backup.service';
import { PermisoNotificacionModalComponent } from './permiso-notificacion-modal.component';
import { BorrarDatosModalComponent } from './borrar-datos-modal.component';
import { PwaUpdateBannerComponent } from './pwa-update-banner.component';

@Component({
  selector: 'app-configuracion',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    PermisoNotificacionModalComponent,
    BorrarDatosModalComponent,
    PwaUpdateBannerComponent
  ],
  template: `
    <div class="view-container" id="view-configuracion">
      <header class="view-header">
        <div>
          <span class="badge">Ajustes Generales</span>
          <h1 class="view-title">Configuración</h1>
          <p class="view-subtitle">Cuenta de usuario, sincronización en la nube, personalización y almacenamiento local.</p>
        </div>
      </header>

      <!-- Banner de Actualización PWA si está disponible -->
      <app-pwa-update-banner />

      @if (mensajeExitoBorrado()) {
        <div class="alert-success glass" id="alert-borrado-exitoso">
          <span>Todos los datos han sido borrados con éxito. El espacio de sistema <strong>Útiles</strong> ha sido restaurado limpio.</span>
          <button type="button" class="btn-close-alert" (click)="mensajeExitoBorrado.set(false)" aria-label="Cerrar aviso">✕</button>
        </div>
      }

      @if (mensajeBackup()) {
        <div class="alert-success glass" id="alert-backup-feedback">
          <span>{{ mensajeBackup() }}</span>
          <button type="button" class="btn-close-alert" (click)="mensajeBackup.set(null)" aria-label="Cerrar aviso">✕</button>
        </div>
      }

      <div class="config-sections">
        <!-- SECCIÓN 0: Cuenta y Sincronización en la Nube -->
        <section class="config-card glass sync-card" id="section-cuenta-sync">
          <div class="config-info">
            <span class="section-tag sync-tag">Nube y Sincronización</span>
            <div class="title-with-badge">
              <h3>Cuenta y Sincronización</h3>
              <span
                class="status-badge"
                [class.local-only]="!authService.isGoogleUser()"
                [class.success]="authService.isGoogleUser() && syncService.syncStatus() === 'synced'"
                [class.syncing]="authService.isGoogleUser() && syncService.syncStatus() === 'syncing'"
                [class.danger]="authService.isGoogleUser() && syncService.syncStatus() === 'error'"
                id="badge-sync-status"
              >
                {{ getSyncStatusLabel() }}
              </span>
            </div>

            <!-- Perfil de Usuario -->
            <div class="user-profile-bar" id="user-profile-info">
              <div class="user-avatar-pill">
                <span class="avatar-initials" aria-hidden="true">{{ getAvatarInitials() }}</span>
                <div class="user-details">
                  <strong class="user-name">{{ authService.currentUser()?.displayName || 'Modo Local (Invitado)' }}</strong>
                  <span class="user-email">{{ authService.isDemoUser() ? 'Modo Demo aislado — Guardado solo en este navegador' : (authService.currentUser()?.email || 'Sin cuenta conectada — Guardado solo en este navegador') }}</span>
                </div>
              </div>
            </div>

            <!-- Telemetría de Sincronización -->
            <div class="sync-telemetry">
              @if (authService.isGoogleUser()) {
                <div class="telemetry-pill">
                  <span>Última sincronización: <strong>{{ formatearTiempoRelativo(syncService.lastSyncTime()) }}</strong></span>
                </div>

                <div class="telemetry-pill">
                  <span>Pendientes por subir: <strong>{{ syncService.pendingCount() }} cambio{{ syncService.pendingCount() === 1 ? '' : 's' }}</strong></span>
                </div>
              } @else {
                <div class="telemetry-pill">
                  <span>Almacenamiento: <strong>Local en este navegador (IndexedDB)</strong></span>
                </div>

                <div class="telemetry-pill">
                  <span>Nube: <strong>Sin sesión de Google activa</strong></span>
                </div>
              }

              <div class="telemetry-pill">
                <span class="telemetry-dot" [class.online]="syncService.isOnline()" aria-hidden="true"></span>
                <span>Red: <strong>{{ syncService.isOnline() ? 'Conectado a internet' : 'Sin conexión (modo local activo)' }}</strong></span>
              </div>
            </div>

            @if (!authService.isGoogleUser()) {
              <p class="sync-local-hint" id="sync-local-explanation">
                Inicia sesión con Google para activar la sincronización en la nube. En Modo Demo y Modo Local tus datos permanecen solo en este dispositivo.
              </p>
            }

            @if (authService.isGoogleUser() && syncService.errorMessage()) {
              <div class="sync-error-banner" id="sync-error-banner">
                {{ syncService.errorMessage() }}
              </div>
            }
          </div>

          <div class="config-action sync-actions">
            <button
              type="button"
              class="btn-action btn-sync-now"
              id="btn-sincronizar-ahora"
              [disabled]="!authService.isGoogleUser() || syncService.syncStatus() === 'syncing'"
              [title]="!authService.isGoogleUser() ? 'Disponible solo al iniciar sesión con Google' : 'Sincronizar datos con la nube'"
              (click)="onSincronizar()"
            >
              {{ syncService.syncStatus() === 'syncing' ? 'Sincronizando...' : 'Sincronizar ahora' }}
            </button>

            @if (authService.currentUser()) {
              <button
                type="button"
                class="btn-action-secondary"
                id="btn-logout"
                (click)="onCerrarSesion()"
              >
                Cerrar sesión
              </button>
            } @else {
              <button
                type="button"
                class="btn-action-secondary"
                id="btn-ir-login"
                (click)="onIrALogin()"
              >
                Volver a la pantalla de acceso
              </button>
            }

            @if (authService.isGoogleUser()) {
              <button
                type="button"
                class="btn-link"
                id="btn-toggle-firebase-config"
                (click)="mostrarConfigFirebase.set(!mostrarConfigFirebase())"
              >
                {{ mostrarConfigFirebase() ? 'Ocultar claves de Firebase' : 'Configurar claves de Firebase' }}
              </button>
            }
          </div>
        </section>

        <!-- Subpanel opcional: Configuración personalizada de credenciales Firebase (solo sesión Google real) -->
        @if (authService.isGoogleUser() && mostrarConfigFirebase()) {
          <section class="config-card glass firebase-config-card" id="section-firebase-keys">
            <div class="config-info">
              <span class="section-tag">Credenciales del Proyecto</span>
              <h3>Configuración de Firebase Firestore</h3>
              <p>Puedes conectar tu propio proyecto de Google Firebase Console.</p>

              <div class="form-grid">
                <div class="form-group">
                  <label>API Key:</label>
                  <input type="text" [(ngModel)]="firebaseConfigForm.apiKey" class="input-text" />
                </div>
                <div class="form-group">
                  <label>Project ID:</label>
                  <input type="text" [(ngModel)]="firebaseConfigForm.projectId" class="input-text" />
                </div>
                <div class="form-group">
                  <label>Auth Domain:</label>
                  <input type="text" [(ngModel)]="firebaseConfigForm.authDomain" class="input-text" />
                </div>
                <div class="form-group">
                  <label>App ID:</label>
                  <input type="text" [(ngModel)]="firebaseConfigForm.appId" class="input-text" />
                </div>
              </div>

              @if (mensajeConfigFirebase()) {
                <div class="config-feedback">
                  {{ mensajeConfigFirebase() }}
                </div>
              }
            </div>

            <div class="config-action firebase-action-buttons">
              <button type="button" class="btn-action" (click)="guardarConfigFirebase()" id="btn-save-firebase-config">
                Guardar y reiniciar
              </button>
              <button type="button" class="btn-action-secondary" (click)="restaurarDefaultFirebase()" id="btn-reset-firebase-config">
                Restaurar por defecto
              </button>
            </div>
          </section>
        }

        <!-- SECCIÓN GUÍA: Acceso en Celular y PC (Multidispositivo) -->
        <section class="config-card glass multi-device-card" id="section-multi-dispositivo">
          <div class="config-info">
            <span class="section-tag device-tag">Multidispositivo</span>
            <h3>¿Cómo usar en Celular y PC?</h3>
            <p>Sigue estos sencillos pasos para tener exactamente la misma información en tu teléfono y computador:</p>

            <div class="device-steps-grid">
              <div class="device-step">
                <span class="step-num">1</span>
                <div>
                  <strong>Abre en tu celular</strong>
                  <p>Entra a <code id="app-deploy-url">{{ appUrl }}</code> desde Chrome o Safari móvil.</p>
                </div>
              </div>
              <div class="device-step">
                <span class="step-num">2</span>
                <div>
                  <strong>Instala como app (PWA)</strong>
                  <p>Toca el menú (3 puntos) y selecciona <em>«Instalar aplicación»</em> o <em>«Agregar a pantalla principal»</em>.</p>
                </div>
              </div>
              <div class="device-step">
                <span class="step-num">3</span>
                <div>
                  <strong>Inicia sesión con Google</strong>
                  <p>Conecta la misma cuenta en ambos dispositivos para sincronizar en tiempo real y sin conexión.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- SECCIÓN RESPALDO: Copia de Seguridad Soberana (JSON Sin Nube) -->
        <section class="config-card glass backup-card" id="section-respaldo-soberano">
          <div class="config-info">
            <span class="section-tag backup-tag">Datos Soberanos</span>
            <h3>Copia de Seguridad y Restauración (JSON)</h3>
            <p>Descarga un archivo seguro con todas tus notas, tareas, eventos y espacios en tu dispositivo, o restáuralos sin depender de internet ni de la nube.</p>

            <input
              type="file"
              #fileInput
              accept=".json"
              (change)="onImportarArchivo($event)"
              style="display: none"
              id="input-archivo-backup"
            />
          </div>

          <div class="config-action backup-actions">
            <button
              type="button"
              class="btn-action"
              id="btn-exportar-backup"
              [disabled]="exportando()"
              (click)="onDescargarRespaldo()"
            >
              {{ exportando() ? 'Generando...' : 'Descargar Respaldo JSON' }}
            </button>

            <button
              type="button"
              class="btn-action-secondary"
              id="btn-importar-backup"
              [disabled]="importando()"
              (click)="fileInput.click()"
            >
              {{ importando() ? 'Restaurando...' : 'Restaurar desde Archivo' }}
            </button>
          </div>
        </section>

        <!-- SECCIÓN 1: Tema Visual -->
        <section class="config-card glass" id="section-tema-visual">
          <div class="config-info">
            <span class="section-tag">Apariencia</span>
            <h3>Tema Visual</h3>
            <p>Elige entre el tema oscuro de alto contraste y el tema claro optimizado para lectura diurna.</p>
          </div>
          <div class="config-action">
            <div class="theme-selector-group" role="group" aria-label="Selector de tema visual">
              <button
                type="button"
                class="btn-theme-toggle"
                [class.active]="temaService.tema() === 'dark'"
                [attr.aria-pressed]="temaService.tema() === 'dark'"
                id="btn-tema-oscuro"
                (click)="onSeleccionarTema('dark')"
              >
                Modo Oscuro
              </button>
              <button
                type="button"
                class="btn-theme-toggle"
                [class.active]="temaService.tema() === 'light'"
                [attr.aria-pressed]="temaService.tema() === 'light'"
                id="btn-tema-claro"
                (click)="onSeleccionarTema('light')"
              >
                Modo Claro
              </button>
            </div>
          </div>
        </section>

        <!-- SECCIÓN 2: Permisos de Notificación -->
        <section class="config-card glass notification-card" id="section-notificaciones">
          <div class="config-info">
            <span class="section-tag">Alertas</span>
            <div class="title-with-badge">
              <h3>Permisos de Notificación</h3>
              <span
                class="status-badge"
                [class.success]="notifService.permiso() === 'granted'"
                [class.danger]="notifService.permiso() === 'denied'"
                id="badge-estado-permiso"
              >
                {{ getPermisoLabel(notifService.permiso()) }}
              </span>
            </div>
            <p>Controla las alertas sonoras y visuales para tareas y eventos programados.</p>

            <div class="notif-notice">
              <span class="notice-text">
                <strong>Aviso:</strong> Las notificaciones funcionan exclusivamente con la app abierta o en segundo plano activo.
                Tus recordatorios siempre se guardan de forma local en el dispositivo independientemente de este permiso.
              </span>
            </div>

            @if (notifService.mensajeDenegadoVisible()) {
              <div class="denied-alert" id="alerta-permiso-denegado">
                El permiso fue denegado en este navegador. Para recibir alertas, actívalo en los ajustes de privacidad del navegador.
              </div>
            }

            @if (mensajePruebaNotif()) {
              <div class="test-feedback-alert" id="feedback-notificacion-prueba">
                {{ mensajePruebaNotif() }}
              </div>
            }
          </div>

          <div class="config-action">
            @if (notifService.permiso() !== 'granted') {
              <button
                type="button"
                class="btn-action"
                id="btn-solicitar-permiso-notif"
                (click)="onSolicitarPermiso()"
              >
                Solicitar permiso
              </button>
            } @else {
              <div class="notif-granted-container">
                <span class="granted-indicator" id="indicator-alertas-activadas">Alertas activadas</span>
                <div class="test-notif-buttons">
                  <button
                    type="button"
                    class="btn-test-notif"
                    id="btn-probar-notificacion"
                    (click)="onProbarNotificacionInmediata()"
                    title="Envía una notificación de prueba en este instante"
                  >
                    Probar ahora
                  </button>
                  <button
                    type="button"
                    class="btn-test-notif-secondary"
                    id="btn-probar-notificacion-segundo-plano"
                    (click)="onProbarNotificacionSegundoPlano()"
                    title="Programa una alerta en 5 segundos para que puedas minimizar o cambiar de pestaña"
                  >
                    Probar en 5s
                  </button>
                </div>
              </div>
            }
          </div>
        </section>

        <!-- SECCIÓN 3: Estado PWA y Actualizaciones -->
        <section class="config-card glass" id="section-estado-pwa">
          <div class="config-info">
            <span class="section-tag">PWA y sin conexión</span>
            <div class="title-with-badge">
              <h3>Estado de la Aplicación PWA</h3>
              <span class="status-badge" [class.success]="isPwaInstalled()" id="badge-estado-pwa">
                {{ isPwaInstalled() ? 'Instalada como app (modo independiente)' : 'Navegador web (instalable como PWA)' }}
              </span>
            </div>
            <p>MindDump opera de manera completamente autónoma sin conexión a internet mediante Service Worker.</p>
          </div>
          <div class="config-action">
            <button
              type="button"
              class="btn-action-secondary"
              id="btn-comprobar-actualizaciones"
              [disabled]="pwaUpdateService.comprobando()"
              (click)="onComprobarActualizaciones()"
            >
              {{ pwaUpdateService.comprobando() ? 'Comprobando...' : 'Buscar actualizaciones' }}
            </button>
          </div>
        </section>

        <!-- SECCIÓN 4: Información de Versión -->
        <section class="config-card glass" id="section-info-version">
          <div class="config-info">
            <span class="section-tag">Sistema</span>
            <h3>Información de la Aplicación</h3>
            <p>Segundo Cerebro Digital optimizado para celular y PC con almacenamiento local y sincronización en la nube.</p>
            <div class="version-meta">
              <span>Tecnologías: Angular 20 + IndexedDB (Dexie) + Firebase</span>
              <span>•</span>
              <span>Arquitectura: Offline-First y respaldo soberano</span>
            </div>
          </div>
          <div class="config-action">
            <span class="version-badge" id="badge-version-app">v1.0.0-mvp</span>
          </div>
        </section>

        <!-- SECCIÓN 5: Zona de Peligro - Borrar Todo -->
        <section class="config-card glass danger-zone" id="section-borrar-datos">
          <div class="config-info">
            <span class="section-tag danger">Privacidad de Datos</span>
            <h3 class="danger-title">Borrar Todos los Datos</h3>
            <p>Elimina permanentemente todas las notas, tareas, eventos, recordatorios y espacios de IndexedDB. Requiere doble confirmación.</p>
            <div class="safety-note">
              El espacio predefinido <strong>Útiles</strong> se regenerará automáticamente limpio tras el vaciado.
            </div>
          </div>
          <div class="config-action">
            <button
              type="button"
              class="btn-danger"
              id="btn-reset-data"
              (click)="abrirModalBorrado()"
            >
              Borrar todo
            </button>
          </div>
        </section>
      </div>

      <!-- Modal explicativo previo al permiso del navegador -->
      <app-permiso-notificacion-modal
        [visible]="notifService.mostrarModalExplicativo()"
        (confirmar)="notifService.onConfirmarExplicacion()"
        (cancelar)="notifService.onCancelarExplicacion()"
      />

      <!-- Modal de Doble Confirmación para Borrado de Datos (T-11.1) -->
      <app-borrar-datos-modal
        [visible]="mostrarModalBorrado()"
        (cancelado)="cerrarModalBorrado()"
        (confirmado)="ejecutarBorradoTotal()"
      />
    </div>
  `,
  styles: [`
    .view-container { display: flex; flex-direction: column; gap: 24px; animation: fadeIn 0.3s ease; }
    .badge {
      display: inline-block; font-size: 0.75rem; font-weight: 600; text-transform: uppercase;
      letter-spacing: 0.05em; padding: 4px 10px; border-radius: var(--radius-full);
      background: var(--primary-subtle); color: var(--text-secondary); border: 1px solid var(--border-color); margin-bottom: 8px;
    }
    .view-title { font-size: 2rem; font-weight: 700; color: var(--text-primary); }
    .view-subtitle { color: var(--text-secondary); margin-top: 6px; font-size: 0.95rem; }
    .config-sections { display: flex; flex-direction: column; gap: 18px; }
    .config-card {
      padding: 22px 26px; border-radius: var(--radius-lg); display: flex;
      justify-content: space-between; align-items: center; gap: 24px;
      transition: border-color var(--transition-fast);
      background: var(--bg-surface); border: 1px solid var(--border-color);
    }
    .config-card:hover { border-color: var(--border-focus); }
    .config-info { flex: 1; min-width: 0; }
    .section-tag {
      font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em;
      color: var(--accent-indigo-text); margin-bottom: 4px; display: inline-block;
    }
    .section-tag.danger { color: var(--accent-rose-text); }
    .section-tag.sync-tag { color: var(--accent-sky-text); }
    .section-tag.backup-tag { color: var(--accent-emerald-text); }
    .section-tag.device-tag { color: var(--accent-amber-text); }
    .title-with-badge { display: flex; align-items: center; gap: 12px; margin-bottom: 4px; flex-wrap: wrap; }
    .config-info h3 { font-size: 1.15rem; font-weight: 600; color: var(--text-primary); margin: 0 0 4px 0; }
    .config-info p { font-size: 0.9rem; color: var(--text-secondary); margin: 0 0 8px 0; line-height: 1.45; }

    /* Estilos de la sección Cuenta y Sincronización */
    .sync-card {
      border-left: 4px solid var(--accent-sky-text);
    }
    .multi-device-card {
      border-left: 4px solid var(--accent-amber-text);
      flex-direction: column;
      align-items: stretch;
    }
    .device-steps-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 14px;
      margin-top: 10px;
    }
    .device-step {
      display: flex;
      gap: 12px;
      align-items: flex-start;
      background: var(--bg-surface-elevated);
      padding: 12px 14px;
      border-radius: var(--radius-md, 10px);
      border: 1px solid var(--border-color);
      min-width: 0;
    }
    .step-num {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: #f59e0b;
      color: #09090b;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      flex-shrink: 0;
    }
    .device-step strong { display: block; font-size: 0.9rem; color: var(--text-primary); margin-bottom: 2px; }
    .device-step p { margin: 0; font-size: 0.82rem; color: var(--text-secondary); }
    .device-step code {
      font-size: 0.78rem;
      font-weight: 600;
      background: var(--code-bg);
      color: var(--code-color);
      border: 1px solid var(--code-border);
      padding: 2px 6px;
      border-radius: 4px;
      overflow-wrap: anywhere;
    }

    .backup-card {
      border-left: 4px solid var(--accent-emerald-text);
    }
    .backup-actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 210px;
    }

    .user-profile-bar {
      margin: 10px 0 14px 0;
    }
    .user-avatar-pill {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      max-width: 100%;
      background: var(--bg-surface-elevated);
      border: 1px solid var(--border-color);
      padding: 8px 14px;
      border-radius: var(--radius-md, 10px);
    }
    .avatar-initials {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: var(--primary-subtle);
      border: 1px solid var(--border-color);
      color: var(--text-primary);
      font-size: 0.78rem;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .user-details { display: flex; flex-direction: column; min-width: 0; }
    .user-name { font-size: 0.95rem; color: var(--text-primary); }
    .user-email { font-size: 0.8rem; color: var(--text-secondary); overflow-wrap: anywhere; }
    .sync-telemetry {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 8px;
    }
    .telemetry-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.82rem;
      padding: 5px 10px;
      border-radius: var(--radius-sm, 6px);
      background: var(--bg-surface-elevated);
      color: var(--text-secondary);
      border: 1px solid var(--border-color);
    }
    .telemetry-pill strong { color: var(--text-primary); }
    .telemetry-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #e11d48;
      flex-shrink: 0;
    }
    .telemetry-dot.online { background: #10b981; }
    .sync-local-hint {
      margin-top: 10px !important;
      padding: 8px 12px;
      background: var(--code-bg);
      border: 1px solid var(--code-border);
      border-radius: 8px;
      color: var(--code-color) !important;
      font-size: 0.82rem !important;
      font-weight: 500;
    }
    .sync-error-banner {
      margin-top: 10px;
      padding: 8px 12px;
      background: var(--accent-terracotta-subtle);
      border: 1px solid rgba(244, 63, 94, 0.35);
      border-radius: 8px;
      color: var(--accent-rose-text);
      font-size: 0.85rem;
    }
    .sync-actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 210px;
    }
    .btn-link {
      background: none;
      border: none;
      color: var(--text-secondary);
      font-size: 0.8rem;
      font-weight: 500;
      cursor: pointer;
      text-decoration: underline;
      padding: 4px;
      text-align: center;
    }
    .btn-link:hover { color: var(--text-primary); }

    /* Formulario de credenciales Firebase */
    .firebase-config-card {
      background: var(--bg-surface);
      border: 1px dashed var(--accent-sky-text);
      flex-direction: column;
      align-items: stretch;
    }
    .form-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 12px;
      margin-top: 12px;
    }
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .form-group label {
      font-size: 0.78rem;
      color: var(--text-secondary);
    }
    .input-text {
      background: var(--bg-surface-elevated);
      border: 1px solid var(--border-color);
      padding: 8px 12px;
      border-radius: 6px;
      color: var(--text-primary);
      font-size: 0.85rem;
      font-family: monospace;
    }
    .firebase-action-buttons {
      display: flex;
      gap: 10px;
      margin-top: 16px;
      flex-wrap: wrap;
    }
    .config-feedback {
      margin-top: 10px;
      font-size: 0.85rem;
      color: var(--accent-sky-text);
    }

    /* Botones principales y secundarios con alto contraste en oscuro y claro */
    .btn-action {
      padding: 9px 18px; border-radius: 8px; font-size: 0.88rem; font-weight: 600;
      background: var(--primary); color: var(--primary-contrast); border: 1px solid var(--primary); cursor: pointer;
      transition: all 0.2s; white-space: nowrap; text-align: center;
    }
    .btn-action:hover:not(:disabled) {
      background: var(--primary-hover); color: var(--primary-contrast);
      box-shadow: var(--shadow-sm); transform: translateY(-1px);
    }
    .btn-action:disabled {
      background: var(--btn-disabled-bg);
      color: var(--btn-disabled-text);
      border: 1px solid var(--btn-disabled-border);
      opacity: 1;
      cursor: not-allowed;
      box-shadow: none;
    }
    .btn-sync-now:not(:disabled) {
      background: var(--primary);
      color: var(--primary-contrast);
    }
    .btn-action-secondary {
      padding: 8px 16px; border-radius: 8px; font-size: 0.85rem; font-weight: 600;
      background: var(--bg-surface-elevated); color: var(--text-primary); border: 1px solid var(--border-color);
      cursor: pointer; transition: all 0.2s; white-space: nowrap; text-align: center;
    }
    .btn-action-secondary:hover:not(:disabled) {
      background: var(--bg-surface-hover); border-color: var(--border-focus); color: var(--text-primary);
    }
    .btn-action-secondary:disabled {
      background: var(--btn-disabled-bg); color: var(--btn-disabled-text); border-color: var(--btn-disabled-border);
      opacity: 1; cursor: not-allowed;
    }

    /* Selector de Tema Visual */
    .theme-selector-group {
      display: inline-flex;
      gap: 4px;
      padding: 4px;
      border-radius: 10px;
      background: var(--bg-surface-elevated);
      border: 1px solid var(--border-color);
    }
    .btn-theme-toggle {
      padding: 8px 14px;
      border-radius: 7px;
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--text-secondary);
      background: transparent;
      border: 1px solid transparent;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.2s;
    }
    .btn-theme-toggle:hover:not(.active) {
      color: var(--text-primary);
      background: var(--bg-surface-hover);
    }
    .btn-theme-toggle.active {
      background: var(--primary);
      color: var(--primary-contrast);
      border-color: var(--primary);
      box-shadow: var(--shadow-sm);
    }

    /* Avisos y bloques de notas */
    .notif-notice {
      margin-top: 8px;
      padding: 10px 12px;
      border-radius: 8px;
      background: var(--bg-surface-elevated);
      border: 1px solid var(--border-color);
      color: var(--text-secondary);
      font-size: 0.84rem;
      line-height: 1.45;
    }
    .notif-notice strong { color: var(--text-primary); }
    .denied-alert {
      margin-top: 10px;
      padding: 10px 12px;
      border-radius: 8px;
      background: var(--accent-terracotta-subtle);
      border: 1px solid rgba(244, 63, 94, 0.35);
      color: var(--accent-rose-text);
      font-size: 0.84rem;
    }
    .safety-note {
      margin-top: 8px;
      padding: 8px 12px;
      border-radius: 8px;
      background: var(--code-bg);
      border: 1px solid var(--code-border);
      color: var(--code-color);
      font-size: 0.83rem;
    }
    .version-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 8px;
      font-size: 0.82rem;
      color: var(--text-muted);
    }

    .granted-indicator {
      font-size: 0.88rem; font-weight: 600; color: var(--accent-emerald-text); padding: 6px 14px;
      background: var(--accent-emerald-subtle); border-radius: 999px; border: 1px solid rgba(16, 185, 129, 0.35);
      white-space: nowrap;
    }
    .notif-granted-container { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
    .test-notif-buttons { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
    .btn-test-notif {
      padding: 6px 12px; border-radius: 6px; font-size: 0.8rem; font-weight: 600;
      background: var(--bg-surface-elevated); color: var(--accent-indigo-text); border: 1px solid var(--border-color);
      cursor: pointer; transition: all 0.2s; white-space: nowrap;
    }
    .btn-test-notif:hover { background: var(--bg-surface-hover); color: var(--text-primary); border-color: var(--border-focus); }
    .btn-test-notif-secondary {
      padding: 6px 12px; border-radius: 6px; font-size: 0.8rem; font-weight: 600;
      background: var(--code-bg); color: var(--code-color); border: 1px solid var(--code-border);
      cursor: pointer; transition: all 0.2s; white-space: nowrap;
    }
    .btn-test-notif-secondary:hover { filter: brightness(1.08); }
    .test-feedback-alert {
      margin-top: 10px; font-size: 0.82rem; color: var(--accent-indigo-text); background: var(--bg-surface-elevated);
      padding: 8px 12px; border-radius: 8px; border: 1px solid var(--border-color); animation: fadeIn 0.2s ease;
    }
    .status-badge {
      padding: 4px 12px; border-radius: var(--radius-full); font-size: 0.8rem; font-weight: 600;
      background: var(--bg-surface-elevated); color: var(--text-secondary); border: 1px solid var(--border-color);
    }
    .status-badge.local-only {
      background: var(--code-bg); color: var(--code-color); border: 1px solid var(--code-border);
    }
    .status-badge.success {
      background: var(--accent-emerald-subtle); color: var(--accent-emerald-text); border: 1px solid rgba(16, 185, 129, 0.35);
    }
    .status-badge.syncing {
      background: rgba(56, 189, 248, 0.14); color: var(--accent-sky-text); border: 1px solid rgba(14, 165, 233, 0.35);
    }
    .status-badge.danger {
      background: var(--accent-terracotta-subtle); color: var(--accent-rose-text); border: 1px solid rgba(244, 63, 94, 0.35);
    }
    .version-badge {
      font-family: monospace; font-size: 0.92rem; font-weight: 700; padding: 6px 14px;
      border-radius: var(--radius-sm); background: var(--bg-surface-elevated); color: var(--accent-indigo-text);
      border: 1px solid var(--border-color); white-space: nowrap;
    }
    .danger-zone {
      border-color: rgba(244, 63, 94, 0.3);
    }
    .danger-title { color: var(--accent-rose-text) !important; }
    .btn-danger {
      padding: 9px 20px; border-radius: var(--radius-md); font-size: 0.88rem; font-weight: 700;
      background: var(--accent-terracotta-subtle); color: var(--accent-rose-text); border: 1px solid rgba(244, 63, 94, 0.38);
      cursor: pointer; transition: all 0.2s; white-space: nowrap;
    }
    .btn-danger:hover { background: var(--accent-rose); color: #ffffff; border-color: var(--accent-rose); }
    .alert-success {
      padding: 14px 20px; border-radius: var(--radius-md); background: var(--accent-emerald-subtle);
      border: 1px solid rgba(16, 185, 129, 0.35); color: var(--accent-emerald-text); font-size: 0.92rem;
      display: flex; justify-content: space-between; align-items: center; gap: 12px;
    }
    .btn-close-alert { color: inherit; font-size: 1.1rem; cursor: pointer; border: none; background: none; }

    @media (max-width: 768px) {
      .config-card {
        flex-direction: column;
        align-items: stretch;
        padding: 18px 16px;
        gap: 16px;
      }
      .config-info { min-width: 0; width: 100%; }
      .config-action,
      .sync-actions,
      .backup-actions {
        width: 100%;
        min-width: 0;
      }
      .sync-actions > button,
      .backup-actions > button,
      .config-action > .btn-action,
      .config-action > .btn-action-secondary,
      .config-action > .btn-danger {
        width: 100%;
        white-space: normal;
      }
      .device-steps-grid { grid-template-columns: 1fr; }
      .device-step code { word-break: break-all; display: inline-block; max-width: 100%; }
      .user-avatar-pill { width: 100%; max-width: 100%; }
      .user-details { min-width: 0; }
      .user-email { overflow-wrap: anywhere; }
      .theme-selector-group { width: 100%; display: flex; }
      .btn-theme-toggle { flex: 1; text-align: center; }
      .notif-granted-container { align-items: stretch; width: 100%; }
      .test-notif-buttons { justify-content: flex-start; }
    }

    @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class ConfiguracionComponent implements OnInit {
  readonly notifService = inject(NotificacionService);
  readonly temaService = inject(TemaService);
  readonly pwaUpdateService = inject(PwaUpdateService);
  readonly authService = inject(AuthService);
  readonly syncService = inject(FirestoreSyncService);
  readonly firebaseService = inject(FirebaseService);
  readonly backupService = inject(BackupService);
  private readonly router = inject(Router);

  private readonly appInitService = inject(AppInitService);
  private readonly inboxService = inject(InboxService);
  private readonly notaService = inject(NotaService);
  private readonly tareaService = inject(TareaService);
  private readonly eventoService = inject(EventoService);
  private readonly espacioService = inject(EspacioService);
  private readonly recordatorioService = inject(RecordatorioService);

  readonly isPwaInstalled = signal(false);
  readonly mostrarModalBorrado = signal(false);
  readonly mensajeExitoBorrado = signal(false);
  readonly mensajePruebaNotif = signal<string | null>(null);
  readonly mensajeBackup = signal<string | null>(null);
  readonly exportando = signal(false);
  readonly importando = signal(false);

  readonly mostrarConfigFirebase = signal(false);
  readonly mensajeConfigFirebase = signal<string | null>(null);
  readonly appUrl = typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'https://minddump-app-agamez.web.app';

  firebaseConfigForm: FirebaseConfig = {
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: ''
  };

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;
      this.isPwaInstalled.set(isStandalone);
      this.notifService.actualizarEstadoPermiso();
    }

    // Inicializar formulario con la config actual
    const cfg = this.firebaseService.currentConfig();
    this.firebaseConfigForm = { ...cfg };
  }

  getAvatarInitials(): string {
    const user = this.authService.currentUser();
    const label = user?.displayName || user?.email || 'ML';
    const parts = label.trim().split(/\s+/);
    if (parts.length >= 2 && parts[0] && parts[1]) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return label.slice(0, 2).toUpperCase();
  }

  getSyncStatusLabel(): string {
    if (!this.authService.isGoogleUser()) {
      return 'Solo en este dispositivo';
    }
    switch (this.syncService.syncStatus()) {
      case 'synced': return 'Sincronizado';
      case 'syncing': return 'Sincronizando...';
      case 'offline': return 'Sin conexión';
      case 'error': return 'Error de sincronización';
      case 'idle': return 'Listo para sincronizar';
    }
  }

  formatearTiempoRelativo(isoDate: string | null): string {
    if (!isoDate) return 'Aún no sincronizado';
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return 'Hace instantes';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `Hace ${diffMin} min`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `Hace ${diffHours} h`;
    const d = new Date(isoDate);
    return `${d.toLocaleDateString('es-CO')} ${d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}`;
  }

  async onSincronizar(): Promise<void> {
    if (!this.authService.isGoogleUser()) return;
    await this.syncService.syncAll();
  }

  async onCerrarSesion(): Promise<void> {
    await this.authService.logout();
    this.notaService.espacioActivoId.set(null);
    this.tareaService.espacioActivoId.set(null);
    this.router.navigate(['/login']);
  }

  async onIrALogin(): Promise<void> {
    await this.authService.logout();
    this.notaService.espacioActivoId.set(null);
    this.tareaService.espacioActivoId.set(null);
    this.router.navigate(['/login']);
  }

  async onDescargarRespaldo(): Promise<void> {
    try {
      this.exportando.set(true);
      const nombreArchivo = await this.backupService.descargarRespaldo();
      this.mensajeBackup.set(`✓ Respaldo generado y descargado: ${nombreArchivo}`);
      setTimeout(() => this.mensajeBackup.set(null), 5000);
    } catch (err: any) {
      this.mensajeBackup.set(`⚠️ Error al generar respaldo: ${err.message}`);
    } finally {
      this.exportando.set(false);
    }
  }

  async onImportarArchivo(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    try {
      this.importando.set(true);
      const text = await file.text();
      const resultado = await this.backupService.restaurarBackup(text);

      if (resultado.exito) {
        // Recargar datos en servicios
        await Promise.all([
          this.inboxService.refresh(),
          this.notaService.refresh(),
          this.tareaService.refresh(),
          this.eventoService.cargarEventos(),
          this.espacioService.loadAll(),
          this.recordatorioService.loadAll()
        ]);
        this.mensajeBackup.set(`✓ ${resultado.mensaje}`);
      } else {
        this.mensajeBackup.set(`⚠️ ${resultado.mensaje}`);
      }
      setTimeout(() => this.mensajeBackup.set(null), 6000);
    } catch (err: any) {
      this.mensajeBackup.set(`⚠️ Error al leer archivo: ${err.message}`);
    } finally {
      this.importando.set(false);
      input.value = ''; // Limpiar para permitir volver a cargar
    }
  }

  guardarConfigFirebase(): void {
    const ok = this.firebaseService.saveCustomConfig(this.firebaseConfigForm);
    if (ok) {
      this.mensajeConfigFirebase.set('✓ Configuración de Firebase guardada con éxito.');
      setTimeout(() => this.mensajeConfigFirebase.set(null), 4000);
    } else {
      this.mensajeConfigFirebase.set('✕ Error al aplicar configuración.');
    }
  }

  restaurarDefaultFirebase(): void {
    this.firebaseService.resetToDefaultConfig();
    this.firebaseConfigForm = { ...this.firebaseService.currentConfig() };
    this.mensajeConfigFirebase.set('↺ Configuración restaurada a valores por defecto.');
    setTimeout(() => this.mensajeConfigFirebase.set(null), 4000);
  }

  onSeleccionarTema(tema: TemaVisual): void {
    this.temaService.setTema(tema);
  }

  getPermisoLabel(permiso: EstadoPermiso): string {
    switch (permiso) {
      case 'granted': return 'Concedido';
      case 'denied': return 'Denegado';
      case 'default': return 'Pendiente / No solicitado';
      case 'no-soportado': return 'No soportado';
    }
  }

  async onSolicitarPermiso(): Promise<void> {
    await this.notifService.solicitarPermisoConExplicacion();
  }

  async onProbarNotificacionInmediata(): Promise<void> {
    const emitida = await this.notifService.enviarNotificacionPrueba();
    if (emitida) {
      this.mensajePruebaNotif.set('⚡ Notificación de prueba emitida con éxito. Revisa el centro de notificaciones de tu sistema.');
    } else {
      this.mensajePruebaNotif.set('⚠️ No se pudo emitir la notificación. Verifica permisos del navegador o sistema.');
    }
    setTimeout(() => this.mensajePruebaNotif.set(null), 6000);
  }

  async onProbarNotificacionSegundoPlano(): Promise<void> {
    await this.notifService.programarPruebaEnSegundoPlano(5);
    this.mensajePruebaNotif.set('⏱️ Alerta programada en 5 segundos. ¡Minimiza o cambia de pestaña ahora!');
    setTimeout(() => this.mensajePruebaNotif.set(null), 8000);
  }

  async onComprobarActualizaciones(): Promise<void> {
    await this.pwaUpdateService.comprobarActualizacion();
  }

  abrirModalBorrado(): void {
    this.mostrarModalBorrado.set(true);
  }

  cerrarModalBorrado(): void {
    this.mostrarModalBorrado.set(false);
  }

  async ejecutarBorradoTotal(): Promise<void> {
    this.cerrarModalBorrado();
    await this.appInitService.borrarTodoYReiniciar();

    // Recargar estado reactivo de todos los servicios
    await Promise.all([
      this.inboxService.refresh(),
      this.notaService.refresh(),
      this.tareaService.refresh(),
      this.eventoService.cargarEventos(),
      this.espacioService.loadAll(),
      this.recordatorioService.loadAll()
    ]);

    this.mensajeExitoBorrado.set(true);
  }
}
