import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EAlogin } from '../../services/ealogin';
import moment from 'moment';
import "moment/locale/es";
import Swal from 'sweetalert2';

@Component({
  selector: 'app-cumples',
  imports: [CommonModule],
  templateUrl: './cumples.html',
  styleUrl: './cumples.scss'
})

export class Cumples implements OnInit {

  constructor(private server: EAlogin) {}

  //@Output() notificarCumple = new EventEmitter<string>();
  @Input() usuActual: any[] = [];

  moment = moment;
  ArrayCumples: any[] = [];
  //fechaCumple: string = "";
  hoy = moment();

  ngOnInit(): void {
    this.cargarCumples()
    this.hoy;
    console.log(this.usuActual);
  }

  async cargarCumples() {
    let resp: any = await this.server.cargaCumples();
    const hoy = moment();

    this.ArrayCumples = resp.sort((a: any, b: any) => {
      const fechaA = moment(a.fecha_nacimiento);
      const fechaB = moment(b.fecha_nacimiento);
      // Crear fechas con el año actual para comparar proximidad
      const cumpleA = moment({ year: hoy.year(), month: fechaA.month(), date: fechaA.date() });
      const cumpleB = moment({ year: hoy.year(), month: fechaB.month(), date: fechaB.date() });
      return cumpleA.diff(cumpleB);
    });

    this.notificarCumple();
  }

  crearAvatarIniciales(nombre: string, apellidos: string): string {
  const iniciales = `${nombre.charAt(0)}${apellidos.charAt(0)}`.toUpperCase();
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">
      <rect width="100%" height="100%" fill="#07a59b"/>
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
            font-size="40" fill="#fff" font-family="Arial, sans-serif">${iniciales}</text>
    </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
  }

  notificarCumple() {
    const cumplesHoy = this.ArrayCumples.filter(cumple => {
    const fecha = moment(cumple.fecha_nacimiento);
    return fecha.date() === this.hoy.date() && fecha.month() === this.hoy.month();
    });

    if (cumplesHoy.length === 0) return;

    const esCumpleDelUsuario = cumplesHoy.find(c =>
      c.nombre === this.usuActual[0].nombre &&
      c.apellidos === this.usuActual[0].apellidos
    );

    if (cumplesHoy.length === 1 && esCumpleDelUsuario) {
      //Solo el usuario cumple años
      Swal.fire({
        title: `🎉 ¡Feliz cumpleaños, ${esCumpleDelUsuario.nombre} ${esCumpleDelUsuario.apellidos}! 🎉`,
        text: 'Que este día esté lleno de alegría, cariño y momentos inolvidables. ✨🎂',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        confirmButtonText: '¡Gracias!',
        padding: '1.5rem',
        showConfirmButton: true,
        showClass: {
          popup: 'animate__animated animate__heartBeat'
        },
        hideClass: {
          popup: 'animate__animated animate__bounceOut'
        }
      });
      return;
    }

    if (esCumpleDelUsuario && cumplesHoy.length > 1) {
      //El usuario y alguien más cumplen años
      const otros = cumplesHoy
        .filter(c => c.nombre !== esCumpleDelUsuario.nombre || c.apellidos !== esCumpleDelUsuario.apellidos)
        .map(c => `${c.nombre} ${c.apellidos}`)
        .join('<br>');

      Swal.fire({
        title: `🎉 ¡Feliz cumpleaños, ${esCumpleDelUsuario.nombre} ${esCumpleDelUsuario.apellidos}! 🎉`,
        html: `Hoy también celebramos a:<br><strong>${otros}</strong><br><br>¡Felicidades a todos! ✨🎂`,
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        confirmButtonText: '¡Gracias!',
        padding: '1.5rem',
        showConfirmButton: true,
        showClass: {
          popup: 'animate__animated animate__heartBeat'
        },
        hideClass: {
          popup: 'animate__animated animate__bounceOut'
        }
      });
      return;
    }

    if (!esCumpleDelUsuario && cumplesHoy.length === 1) {
      //Solo otra persona cumple años
      const cumple = cumplesHoy[0];
      Swal.fire({
        title: `🎉 ¡Hoy es el cumpleaños de ${cumple.nombre} ${cumple.apellidos}! 🎉`,
        text: 'No olvides desearle un día increíble lleno de alegría 🎂',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        confirmButtonText: '¡Entendido!',
        padding: '1.5rem',
        showConfirmButton: true,
        showClass: {
          popup: 'animate__animated animate__heartBeat'
        },
        hideClass: {
          popup: 'animate__animated animate__bounceOut'
        }
      });
      return;
    }

    if (!esCumpleDelUsuario && cumplesHoy.length > 1) {
      //Varias personas cumplen años (pero no el usuario)
      const nombres = cumplesHoy.map(c => `${c.nombre} ${c.apellidos}`).join('<br><br>');
      Swal.fire({
        title: `🎉 ¡Hoy celebramos a ${cumplesHoy.length} personas! 🎉`,
        html: `<strong>${nombres}</strong><br><br>No olvides desearles un día increíble lleno de alegría 🎂`,
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        confirmButtonText: '¡Entendido!',
        padding: '1.5rem',
        showConfirmButton: true,
        showClass: {
          popup: 'animate__animated animate__heartBeat'
        },
        hideClass: {
          popup: 'animate__animated animate__bounceOut'
        }
      });
    }
  }
}
