import { CommonModule } from '@angular/common';
import { Component, Output, EventEmitter, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Festivos } from '../festivos/festivos';
import { Nuevasolicitud } from '../nuevasolicitud/nuevasolicitud';
import { Historial } from '../historial/historial';
import { Equipo } from '../equipo/equipo';
import { Cumples } from '../cumples/cumples';
import moment from 'moment';
import 'moment/locale/es';
import { Perfil } from '../perfil/perfil';
import Swal from 'sweetalert2';
import { EAlogin } from '../../services/ealogin';
import 'animate.css';
import { Calendario } from '../calendario/calendario';

@Component({
  selector: 'app-menu',
  imports: [
    CommonModule,
    FormsModule,
    Historial,
    Nuevasolicitud,
    Festivos,
    Equipo,
    Cumples,
    Perfil,
    Calendario,
  ],
  templateUrl: './menu.html',
  styleUrl: './menu.scss',
})
export class Menu implements OnInit {
  constructor(private server: EAlogin) {}

  @Input() arrayUsuarioLogueado: any[] = [];
  arrayUsuarioMenu: any[] = [];
  arrayToPerfil: any[] = [];
  @Output() cerrar = new EventEmitter<void>();

  nombreUsuario = '';
  apellidosUsuario = '';
  puestoUsuario = '';
  departamentoUsuario = '';
  fechaIngresoUsuario = '';
  fechaCumpleUsuario = '';
  vacacionesCicloAnterior = 0;
  vacacionesTotalesUsuario = 0;
  vacacionesDisfrutadasUsuario = 0;
  vacacionesDisponiblesUsuario = 0;
  vacacionesNoDisfrutadas = 0;
  id_usuario = 0;
  id_tipoUsuario = 0;
  fotoUsuario: string = '';
  firmaUsuario: string | ArrayBuffer | null = null;
  tiempoLaborando = '';

  //fechaActual = new Date();
  rangoTrabajo: any = 0;
  getAntiguedad = '';

  activo: string = '';
  mostrarSolicitud = false;
  mostrarHistorial = false;
  mostrarPerfil = false;
  mostrarFestivos = true;
  mostrarCumples = false;
  mostrarCalendario = false;
  //AGREGADO POR ÁNGEL
  team = false;
  //
  async ngOnInit(): Promise<void> {
    if (!this.arrayUsuarioLogueado || this.arrayUsuarioLogueado.length === 0) {
      const usuarioGuardado = localStorage.getItem('usuarioActual');
      if (usuarioGuardado) {
        this.arrayUsuarioLogueado = [JSON.parse(usuarioGuardado)];
      } else {
        this.cerrar.emit();
        return;
      }
    }
    this.id_usuario = this.arrayUsuarioLogueado[0]?.id_usuario;
    await this.cargarDatosUsuario();

    //var ingreso = new Date(this.arrayUsuarioMenu[0]?.fecha_ingreso + "T00:00:00");
    //this.rangoTrabajo = intervaloDuracion({ start: ingreso, end: this.fechaActual});
    //this.getAntiguedad = `${this.rangoTrabajo.years} años, ${this.rangoTrabajo.months} meses, ${this.rangoTrabajo.days} días`;

    //this.verificarFechaDispositivo();
    this.felicitarUsuario();

    await this.verificarVacacionesTotales();
    this.verificarVacacionesDisponibles();
    this.registrarNoDisfrutadosAnual();
    this.cargarNoDisfrutados();

    //AGREGADO POR ÁNGEL
    this.id_tipoUsuario = Number(this.arrayUsuarioLogueado[0]?.fk_id_tipo_usuario || 0); //
  }

  async cargarDatosUsuario(usuarioActualizado?: any) {
    let resp: any = await this.server.infoUsuario(this.id_usuario);
    this.arrayUsuarioMenu = resp;
    this.arrayToPerfil = resp;
    //console.log(resp);
    if (usuarioActualizado) {
      // 🔹 Sobrescribe los valores en memoria con los nuevos
      this.arrayUsuarioMenu[0].nombre = usuarioActualizado.nombre;
      this.arrayUsuarioMenu[0].apellidos = usuarioActualizado.apellidos;
      this.arrayUsuarioMenu[0].correo = usuarioActualizado.correo;
      this.arrayUsuarioMenu[0].firma = usuarioActualizado.firma;
    }

    // 🔹 Actualiza las variables que se muestran en el HTML
    this.id_usuario = this.arrayUsuarioMenu[0]?.id_usuario;
    this.nombreUsuario = this.arrayUsuarioMenu[0]?.nombre;
    this.apellidosUsuario = this.arrayUsuarioMenu[0]?.apellidos;
    this.puestoUsuario = this.arrayUsuarioMenu[0]?.puesto;
    this.departamentoUsuario = this.arrayUsuarioMenu[0]?.area;
    this.fechaIngresoUsuario = moment(this.arrayUsuarioMenu[0]?.fecha_ingreso).format('LL');
    this.fechaCumpleUsuario = this.arrayUsuarioMenu[0]?.fecha_nacimiento + 'T00:00:00';
    this.vacacionesTotalesUsuario = 0;
    this.fotoUsuario = this.arrayUsuarioMenu[0]?.foto;
    this.firmaUsuario = this.arrayUsuarioMenu[0]?.firma;
    this.tiempoLaborando = this.arrayUsuarioMenu[0]?.tiempo_laborado;
  }

  actualizarVacaciones(diasUsados: number) {
    // Sumar los días nuevos a los ya usados
    this.vacacionesDisfrutadasUsuario += diasUsados;
    // Recalcular días disponibles
    this.vacacionesDisponiblesUsuario -= diasUsados;
  }

  verNuevaSolicitud() {
    this.mostrarFestivos = false;
    this.mostrarCalendario = false;
    this.mostrarHistorial = false;
    this.mostrarSolicitud = true;
    this.mostrarCumples = false;
    this.mostrarPerfil = false;
    this.team = false;
    this.activo = 'solicitud';
  }

  verHistorial() {
    this.mostrarFestivos = false;
    this.mostrarCalendario = false;
    this.mostrarSolicitud = false;
    this.mostrarHistorial = true;
    this.mostrarCumples = false;
    this.mostrarPerfil = false;
    this.team = false;
    this.activo = 'historial';
  }

  verFestivos() {
    this.mostrarFestivos = true;
    this.mostrarCalendario = false;
    this.mostrarSolicitud = false;
    this.mostrarHistorial = false;
    this.mostrarPerfil = false;
    this.mostrarCumples = false;
    this.team = false;
    this.activo = 'festivos';
  }

  verCumples() {
    this.mostrarCumples = true;
    this.mostrarCalendario = false;
    this.mostrarFestivos = false;
    this.mostrarSolicitud = false;
    this.mostrarHistorial = false;
    this.mostrarPerfil = false;
    this.team = false;
    this.activo = 'cumples';
  }

  verCalendario() {
    this.mostrarCalendario = true;
    this.mostrarCumples = false;
    this.mostrarFestivos = false;
    this.mostrarSolicitud = false;
    this.mostrarHistorial = false;
    this.mostrarPerfil = false;
    this.team = false;
    this.activo = 'calendario';
  }

  //MODIFICADOR POR ÁNGEL

  Equipo() {
    this.team = true;
    this.mostrarCalendario = false;
    this.mostrarSolicitud = false;
    this.mostrarHistorial = false;
    this.mostrarFestivos = false;
    this.mostrarCumples = false;
    this.mostrarPerfil = false;
    this.activo = 'equipo';
  }

  permiso(): boolean {
    return this.id_tipoUsuario === 2 || this.id_tipoUsuario === 3;
  }

  cerrarSesion() {
    this.cerrar.emit();
  }
  //////////

  verificarVacacionesTotales() {
    //const match = this.getAntiguedad.match(/(\d+)\s*años?/);
    const match = this.tiempoLaborando.match(/(\d+)\s*años?/);
    const años = match ? parseInt(match[1]) : 0;
    // Calcula las vacaciones del ciclo anterior
    const añosAnteriores = años > 0 ? años - 1 : 0;
    let vacacionesPrevias = 0;

    if (añosAnteriores < 1) {
      vacacionesPrevias = 0;
    } else if (añosAnteriores <= 5) {
      vacacionesPrevias = 12 + (añosAnteriores - 1) * 2;
    } else {
      const bloquesExtraPrevios = Math.floor((añosAnteriores - 6) / 5) + 1;
      vacacionesPrevias = 20 + bloquesExtraPrevios * 2;
    }
    this.vacacionesCicloAnterior = vacacionesPrevias;

    // Calcula las vacaciones actuales
    if (años < 1) {
      this.vacacionesTotalesUsuario = 0;
    } else if (años <= 5) {
      this.vacacionesTotalesUsuario = 12 + (años - 1) * 2;
    } else {
      const bloquesExtra = Math.floor((años - 6) / 5) + 1;
      this.vacacionesTotalesUsuario = 20 + bloquesExtra * 2;
    }
  }

  async verificarVacacionesDisponibles() {
    let resp: any = await this.server.validaSolicitudes(this.id_usuario);
    let sumaDias: number = 0;
    for (let index = 0; index < resp.length; index++) {
      const dias = Number(resp[index].contador_dias) || 0;
      sumaDias += dias;
    }
    this.vacacionesDisfrutadasUsuario = sumaDias || 0;
    this.vacacionesDisponiblesUsuario =
      this.vacacionesTotalesUsuario - this.vacacionesDisfrutadasUsuario || 0;
  }

  crearAvatarIniciales(nombre: string, apellidos: string): string {
    const iniciales = `${nombre.charAt(0)}${apellidos.charAt(0)}`.toUpperCase();
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">
        <rect width="100%" height="100%" fill="#591d6c"/>
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
              font-size="40" fill="#fff" font-family="Arial, sans-serif">${iniciales}</text>
      </svg>`; 
    // Codificar correctamente en base64 usando UTF-8
    const encoded = window.btoa(unescape(encodeURIComponent(svg)));
    return `data:image/svg+xml;base64,${encoded}`;
  }

  subirImagen(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        Swal.fire({
          title: 'Imagen muy grande. El tamaño máximo permitido es 2 MB.',
          icon: 'warning',
          color: '#fff',
          confirmButtonColor: '#A1C63A',
          background: '#041620',
          showConfirmButton: true,
          showClass: {
            popup: `animate__animated animate__shakeX`,
          },
          hideClass: {
            popup: `animate__animated animate__bounceOut`,
          },
        });
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        this.fotoUsuario = reader.result as string;
        const base64String = reader.result as string;
        this.server.guardarImagen(base64String, this.id_usuario);
      };
      reader.readAsDataURL(file);
    }
  }

  felicitarUsuario() {
    const hoy = new Date();
    const cumple = new Date(this.fechaCumpleUsuario);
    const esCumpleHoy = hoy.getDate() === cumple.getDate() && hoy.getMonth() === cumple.getMonth();

    if (esCumpleHoy) {
      Swal.fire({
        title: `🎉 ¡Feliz cumpleaños, ${this.nombreUsuario} ${this.apellidosUsuario}! 🎉`,
        text: 'Que este día esté lleno de alegría, cariño y momentos inolvidables. ✨🎂',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        confirmButtonText: '¡Gracias!',
        padding: '1.5rem',
        showConfirmButton: true,
        showClass: {
          popup: 'animate__animated animate__heartBeat',
        },
        hideClass: {
          popup: 'animate__animated animate__bounceOut',
        },
      });
    }
  }

  async registrarNoDisfrutadosAnual() {
    const ingreso = new Date(this.arrayUsuarioMenu[0]?.fecha_ingreso + 'T00:00:00');

    const calculaAños = this.tiempoLaborando.match(/(\d+)\s*años?/);
    const añosCumplidos = calculaAños ? Number(calculaAños[1]) : 0;

    if (añosCumplidos < 1) return;

    const inicioCiclo = new Date(ingreso);
    inicioCiclo.setFullYear(ingreso.getFullYear() + añosCumplidos - 1);

    const finCiclo = new Date(ingreso);
    finCiclo.setFullYear(ingreso.getFullYear() + añosCumplidos);
    finCiclo.setDate(finCiclo.getDate() - 1);

    const resultado = await this.server.noDisfrutadosAnual(
      this.id_usuario,
      inicioCiclo,
      finCiclo,
      this.vacacionesCicloAnterior,
      'Registro automático por aniversario laboral'
    );
    //console.log(resultado[0].MESSAGE);
  }

  async cargarNoDisfrutados() {
    let resp: any = await this.server.totalNoDisfrutados(this.id_usuario);
    this.vacacionesNoDisfrutadas = resp.total;
  }

  verificarFechaDispositivo() {
    const mostrarAlerta = (titulo: string, texto?: string) => {
      Swal.fire({
        title: titulo,
        text: texto || '',
        icon: 'warning',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        showConfirmButton: true,
        showClass: {
          popup: `animate__animated animate__shakeX`,
        },
        hideClass: {
          popup: `animate__animated animate__bounceOut`,
        },
      });
    };

    const hoy = new Date();
    const fechaBack = new Date(this.arrayUsuarioMenu[0]?.fecha_actual + 'T00:00:00');

    if (hoy !== fechaBack) {
      mostrarAlerta(
        'Detectamos que la fecha de tu dispositivo está desconfigurada. Verifica la configuración de tu reloj.'
      );
      return;
    }
  }
}

function intervaloDuracion({ start, end }: { start: Date; end: Date }) {
  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();
  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(end.getFullYear(), end.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}
