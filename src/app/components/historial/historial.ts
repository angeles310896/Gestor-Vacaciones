import { CommonModule } from '@angular/common';
import { Component, OnInit, } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { amservicio } from '../../services/amservicio';


@Component({
  selector: 'app-historial',
  imports: [CommonModule, FormsModule],
  templateUrl: './historial.html',
  styleUrl: './historial.scss'
})
export class Historial implements OnInit{
  
  historialUsuario: any[] = [];
  mensajeHistorial: string = '';

  constructor(private server: amservicio) {}

  ngOnInit(): void {
    const id = localStorage.getItem('idUsuario');
    if (id) {
      const idUsuario = parseInt(id, 10);
      this.cargarHistorial(idUsuario);
    } else {
      this.mensajeHistorial = 'No se encontró el usuario en sesión.';
    }
  }

  async cargarHistorial(idUsuario: number) {
    try {
      const resp: any = await this.server.obtenerHistorial(idUsuario);

      this.historialUsuario = Array.isArray(resp)
        ? resp.map(solicitud => ({
            ...solicitud,
            dias_solicitados: solicitud.dias_solicitados || ''
          }))
        : [];

      if (this.historialUsuario.length === 0) {
        this.mensajeHistorial = 'No tienes solicitudes registradas.';
      } else {
        this.mensajeHistorial = '';
      }
    } catch (error) {
      console.error(error);
      this.mensajeHistorial = 'Error al cargar el historial.';
    }
  }
}