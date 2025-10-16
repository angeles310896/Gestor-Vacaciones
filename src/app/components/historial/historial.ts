import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewChild, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { amservicio } from '../../services/amservicio';


@Component({
  selector: 'app-historial',
  imports: [CommonModule, FormsModule],
  templateUrl: './historial.html',
  styleUrl: './historial.scss'
})
export class Historial implements OnInit, OnDestroy {
  historialSolicitudes: any[] = [];
  solicitudesFiltradas: any[] = [];
  idUsuario: number = 0;
  estadoFiltro: string = 'Todos';
  anioFiltro: string = 'Todos';
  aniosDisponibles: number[] = [];
  mensajeHistorial: string = '';
  mostrarPlantilla: boolean = false;
  solicitudSeleccionada: any = null;
  isLoading: boolean = false;
  private filterTimer: any = null;
  private minSpinnerMs = 200; // tiempo mínimo a mostrar el spinner 
  constructor(private server:amservicio) {}
  ngOnInit(): void {
    const id = localStorage.getItem('idUsuario');
    if (id) {
      this.idUsuario = parseInt(id);
      this.cargarHistorial();
    } else {
      this.mensajeHistorial = 'No se encontró el usuario en sesión.';
    }
  }
  ngOnDestroy(): void {
    if (this.filterTimer) {
      clearTimeout(this.filterTimer);
    }
  }
  async cargarHistorial() {
    this.isLoading = true;
    const spinnerStart = Date.now();
    try {
      const resp: any = await this.server.obtenerHistorial(this.idUsuario);
      this.historialSolicitudes = Array.isArray(resp) ? resp.map(solicitud => ({
        ...solicitud,
        dias_solicitados: solicitud.dias_solicitados ? solicitud.dias_solicitados.split(',') : [],
        proceso: solicitud.proceso
      })) : [];
      this.generarAniosDisponibles();
      this.actualizarFiltroImmediate(); // aplicación inicial del filtro sin delay extra
    } catch (error) {
      console.error('Error al cargar el historial:', error);
      this.mensajeHistorial = 'Error al cargar el historial de solicitudes.';
      this.solicitudesFiltradas = [];
    } finally {
      // asegurar mínimo de visualización del spinner
      const elapsed = Date.now() - spinnerStart;
      const remaining = this.minSpinnerMs - elapsed;
      if (remaining > 0) {
        setTimeout(() => this.isLoading = false, remaining);
      } else {
        this.isLoading = false;
      }
    }
  }
  generarAniosDisponibles() {
    const aniosSet = new Set<number>();
    this.historialSolicitudes.forEach(solicitud => {
      const anio = new Date(solicitud.fecha_solicitud).getFullYear();
      aniosSet.add(anio);
    });
    this.aniosDisponibles = Array.from(aniosSet).sort((a,b) => b - a);
  }
  /** versión pública usada por el template: muestra spinner con pequeño delay para UX */
  actualizarFiltro() {
    // cancelar timer previo
    if (this.filterTimer) clearTimeout(this.filterTimer);
    // activar spinner inmediatamente (pero lo mantendremos visible al menos minSpinnerMs)
    const spinnerStart = Date.now();
    this.isLoading = true;
    // Simular trabajo / permitir que el spinner se vea un poco para que el usuario note la actualización.
    // Aquí hacemos el filtrado en la siguiente macrotarea para no bloquear la UI.
    this.filterTimer = setTimeout(() => {
      this.actualizarFiltroImmediate();
      // garantizar que el spinner dure al menos minSpinnerMs
      const elapsed = Date.now() - spinnerStart;
      const remaining = this.minSpinnerMs - elapsed;
      if (remaining > 0) {
        setTimeout(() => this.isLoading = false, remaining);
      } else {
        this.isLoading = false;
      }
    }, 120); // 120ms de "debounce" visual (ajusta si quieres)
  }
  /** realiza el filtrado sin timers (interno) */
  private actualizarFiltroImmediate() {
    this.solicitudesFiltradas = this.historialSolicitudes.filter(solicitud =>
      (this.estadoFiltro === 'Todos' || solicitud.estatus === this.estadoFiltro) &&
      (this.anioFiltro === 'Todos' || new Date(solicitud.fecha_solicitud).getFullYear() === +this.anioFiltro)
    );
    if (this.solicitudesFiltradas.length === 0) {
      const estado = this.estadoFiltro.toLowerCase();
      const anioTexto = this.anioFiltro !== 'Todos' ? ` del año ${this.anioFiltro}` : '';
      this.mensajeHistorial = `No hay solicitudes ${estado === 'todos' ? 'registradas' : estado}${anioTexto}.`;
    } else {
      this.mensajeHistorial = '';
    }
  }
  verDetalles(solicitud: any) {
    this.solicitudSeleccionada = solicitud;
    this.mostrarPlantilla = true;
  }
  
}