import { CommonModule ,registerLocaleData} from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { Component, Output,EventEmitter, Input, OnInit, LOCALE_ID} from '@angular/core';
import { Historial } from "../historial/historial";
import { FormsModule } from '@angular/forms';
import { Nuevasolicitud } from "../nuevasolicitud/nuevasolicitud";
import { Festivos } from "../festivos/festivos";

registerLocaleData(localeEs);

@Component({
  selector: 'app-menu',
  imports: [CommonModule, FormsModule, Historial, Nuevasolicitud, Festivos],
  templateUrl: './menu.html',
  styleUrl: './menu.scss',
  providers: [{ provide: LOCALE_ID, useValue: 'es-MX' }]
})

export class Menu implements OnInit {

  constructor() {  }

  @Input() arrayUsuario: any[] = [];

  nombreUsuario = "";
  apellidosUsuario = "";
  puestoUsuario = "";
  departamentoUsuario = "";
  fechaIngresoUsuario = "";
  vacacionesTotalesUsuario = 0;
  vacacionesDisfrutadasUsuario = 0;
  vacacionesDisponiblesUsuario = 0;
  id_usuario = 0;
  
  fechaActual = new Date();
  rangoTrabajo: any = 0;
  tiempoTrabajo = "";

  mostrarHistorial = false;
  mostrarSolicitud = false;
  mostrarFestivos = true;

  diasFestivos: { mes: number; nombre: string; fecha: Date }[] = [];

  ngOnInit(): void {
    console.log('Recibido: ', this.arrayUsuario);

    this.id_usuario = this.arrayUsuario[0]?.id_usuario;
    this.nombreUsuario = this.arrayUsuario[0]?.nombre;
    this.apellidosUsuario = this.arrayUsuario[0]?.apellidos;
    this.puestoUsuario = this.arrayUsuario[0]?.puesto;
    this.departamentoUsuario = this.arrayUsuario[0]?.area;
    this.fechaIngresoUsuario = this.arrayUsuario[0]?.fecha_ingreso;
    this.vacacionesTotalesUsuario = 0;
    this.vacacionesDisfrutadasUsuario = Number(this.arrayUsuario[0]?.dias_usados || 0);
    this.vacacionesDisponiblesUsuario = Number(this.arrayUsuario[0]?.dias_disponibles || 0);

    var ingreso = new Date(this.fechaIngresoUsuario);
    this.rangoTrabajo = intervaloDuracion({ start: ingreso, end: this.fechaActual});
    this.tiempoTrabajo = `${this.rangoTrabajo.years} años, ${this.rangoTrabajo.months} meses, ${this.rangoTrabajo.days-1} días`;

     this.diasFestivos = obtenerDiasFestivos(this.fechaActual.getFullYear())
     .sort((a, b) => a.fecha.getTime() - b.fecha.getTime());

     this.verificarVacacioneTotales()
  }

  verHistorial() {
    this.mostrarFestivos = false;
    this.mostrarSolicitud = false;
    this.mostrarHistorial = true;
  }

  verNuevaSolicitud() {
    this.mostrarFestivos = false;
    this.mostrarHistorial = false;
    this.mostrarSolicitud = true;
  }

  verFestivos() {
    this.mostrarSolicitud = false;
    this.mostrarHistorial = false;
    this.mostrarFestivos = true;
  }

  verificarVacacioneTotales() {
  const match = this.tiempoTrabajo.match(/(\d+)\s*años?/);
  const años = match ? parseInt(match[1]) : 0;
    if (años < 1) {
      this.vacacionesTotalesUsuario = 0;
    } else if (años <= 5) {
      this.vacacionesTotalesUsuario = 12 + (años - 1) * 2;
    } else {
      const bloquesExtra = Math.floor((años - 6) / 5) + 1;
      this.vacacionesTotalesUsuario = 22 + bloquesExtra * 2;
    }
    console.log("Vacaciones totales actualizadas: ", this.vacacionesTotalesUsuario);
  }

  @Output() cerrarSesionEvent = new EventEmitter<void>();

  cerrarSesion() {
    this.cerrarSesionEvent.emit();
  }
}

function intervaloDuracion({ start, end }: { start: Date; end: Date; }) {
  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    // Obtener días del mes anterior
    const prevMonth = new Date(end.getFullYear(), end.getMonth(), 0);
    days += prevMonth.getDate();
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days};
}

function obtenerDiasFestivos(year: number): { mes: number; nombre: string; fecha: Date }[] {
  const dias: { mes: number; nombre: string; fecha: Date }[] = [];
  dias.push({ mes: 0, nombre: 'Año Nuevo', fecha: new Date(year, 0, 1) });
  dias.push({ mes: 4, nombre: 'Día del Trabajo', fecha: new Date(year, 4, 1) });
  dias.push({ mes: 8, nombre: 'Independencia de México', fecha: new Date(year, 8, 16) });
  dias.push({ mes: 11, nombre: 'Navidad', fecha: new Date(year, 11, 25) });
  dias.push({ mes: 1, nombre: 'Constitución (primer lunes de febrero)', fecha: primerLunes(year, 1) });
  dias.push({ mes: 2, nombre: 'Natalicio de Benito Juárez (tercer lunes de marzo)', fecha: tercerLunes(year, 2) });
  dias.push({ mes: 10, nombre: 'Revolución Mexicana (tercer lunes de noviembre)', fecha: tercerLunes(year, 10) });
  if ((year - 2024) % 6 === 0) {
    dias.push({ mes: 9, nombre: 'Transmisión del Poder Ejecutivo', fecha: new Date(year, 9, 1) });
  }
  return dias;
}
function primerLunes(year: number, mes: number): Date {
  const d = new Date(year, mes, 1);
  const day = d.getDay();
  const offset = day === 1 ? 0 : (8 - day) % 7;
  return new Date(year, mes, 1 + offset);
}
function tercerLunes(year: number, mes: number): Date {
  const d = new Date(year, mes, 1);
  const day = d.getDay();
  const offset = day === 1 ? 14 : ((8 - day) % 7) + 14;
  return new Date(year, mes, 1 + offset);
}
