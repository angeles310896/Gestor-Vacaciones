import { CommonModule ,registerLocaleData} from '@angular/common';
import { Component, Output,EventEmitter, Input, OnInit} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Festivos } from "../festivos/festivos";
import { Nuevasolicitud } from "../nuevasolicitud/nuevasolicitud";
import { Historial } from "../historial/historial";
import { Equipo } from '../equipo/equipo';
import  moment from "moment"
import "moment/locale/es";


@Component({
  selector: 'app-menu',
  imports: [CommonModule, FormsModule, Historial, Nuevasolicitud, Festivos, Equipo],
  templateUrl: './menu.html',
  styleUrl: './menu.scss'
})

export class Menu implements OnInit {

  constructor() {  }

  @Input() arrayUsuario: any[] = [];
  @Output() cerrar = new EventEmitter<void>();

  nombreUsuario = "";
  apellidosUsuario = "";
  puestoUsuario = "";
  departamentoUsuario = "";
  fechaIngresoUsuario  = "";
  vacacionesTotalesUsuario = 0;
  vacacionesDisfrutadasUsuario = 0;
  vacacionesDisponiblesUsuario = 0;
  id_usuario = 0;
  tipoUsuario = 0;
  
  fechaActual = new Date();
  rangoTrabajo: any = 0;
  tiempoTrabajo = "";

  mostrarHistorial = false;
  mostrarSolicitud = false;
  mostrarFestivos = true;
  //AGREGADO POR ÁNGEL
  team = false;
  //
  ngOnInit(): void {

    moment.locale("es"); 
    const fecha = moment("09-10-2026","DD-MM-YYYY")
    console.log(fecha);
    console.log(fecha.format("LL"));


    console.log('Recibido: ', this.arrayUsuario);

    this.id_usuario = this.arrayUsuario[0]?.id_usuario;
    this.nombreUsuario = this.arrayUsuario[0]?.nombre;
    this.apellidosUsuario = this.arrayUsuario[0]?.apellidos;
    this.puestoUsuario = this.arrayUsuario[0]?.puesto;
    this.departamentoUsuario = this.arrayUsuario[0]?.area;
    this.fechaIngresoUsuario = moment(this.arrayUsuario[0]?.fecha_ingreso).format('LL');
    this.vacacionesTotalesUsuario = 0;
    this.vacacionesDisfrutadasUsuario = Number(this.arrayUsuario[0]?.dias_usados || 0);
    this.vacacionesDisponiblesUsuario = Number(this.arrayUsuario[0]?.dias_disponibles || 0);

    var ingreso = new Date(this.arrayUsuario[0]?.fecha_ingreso);
    this.rangoTrabajo = intervaloDuracion({ start: ingreso, end: this.fechaActual});
    this.tiempoTrabajo = `${this.rangoTrabajo.years} años, ${this.rangoTrabajo.months} meses, ${this.rangoTrabajo.days-1} días`;

     this.verificarVacacioneTotales()
     //AGREGADO POR ÁNGEL
     this.tipoUsuario = Number(this.arrayUsuario[0]?.fk_id_tipo_usuario || 0);
     //
  }

  //MODIFICADOR POR ÁNGEL
  verHistorial() {
    this.mostrarFestivos = false;
    this.mostrarSolicitud = false;
    this.mostrarHistorial = true;
    this.team = false;
  }

  verNuevaSolicitud() {
    this.mostrarFestivos = false;
    this.mostrarHistorial = false;
    this.mostrarSolicitud = true;
    this.team = false;
  }

  verFestivos() {
    this.mostrarSolicitud = false;
    this.mostrarHistorial = false;
    this.mostrarFestivos = true;
    this.team = false;
  }
  Equipo(){
    this.team = true;
    this.mostrarSolicitud = false;
    this.mostrarHistorial = false;
    this.mostrarFestivos = false;
  }

  permiso(): boolean {
    return this.tipoUsuario === 2 || this.tipoUsuario === 3;
  }
  cerrarSesion() {
    this.cerrar.emit();
  }
  //////////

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

