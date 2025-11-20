import { Component, Output, EventEmitter, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { EAlogin } from '../../services/ealogin';
import Swal from 'sweetalert2';
import moment from 'moment';
import 'moment/locale/es';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './perfil.html',
  styleUrl: './perfil.scss',
})
export class Perfil implements OnInit {
  constructor(private server: EAlogin) {}

  firma: string | ArrayBuffer | null = null;
  nombreFirma: string = '';
  @Input() arrayPerfil: any[] = [];
  idUsuario = 0;
  nombre = '';
  apellidos = '';
  nacimiento = '';
  correo = '';
  password = '';
  mostrarPassword = false;
  efectoGenerar = false;
  efectoCopiar = false;

  ngOnInit(): void {
    this.idUsuario = this.arrayPerfil[0].id_usuario;
    this.nombre = this.arrayPerfil[0].nombre;
    this.apellidos = this.arrayPerfil[0].apellidos;
    this.nacimiento = moment(this.arrayPerfil[0]?.fecha_nacimiento).format('LL');
    this.correo = this.arrayPerfil[0].correo;
    this.password = this.arrayPerfil[0].pass;
    this.firma = this.arrayPerfil[0].firma;
  }

  @Output() perfilActualizado = new EventEmitter<any>();

  @Output() cerrar = new EventEmitter<void>();

  cerrarModal() {
    this.cerrar.emit();
  }

  verPassword() {
    this.mostrarPassword = !this.mostrarPassword;
  }

  generarPassword() {
    const longitud = 12;
    //const userHash = btoa(this.idUsuario.toString()).slice(0, 4);
    const caracteres =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+[]{}|;:,.<>?';
    let nuevaPassword = '';

    for (let i = 0; i < longitud; i++) {
      const randomIndex = Math.floor(Math.random() * caracteres.length);
      nuevaPassword += caracteres[randomIndex];
    }
    //nuevaPassword = userHash + '-' + nuevaPassword;
    this.password = nuevaPassword;

    this.efectoGenerar = true;
    setTimeout(() => (this.efectoGenerar = false), 300);
  }

  copiarPassword() {
    navigator.clipboard.writeText(this.password).then(() => {
      this.efectoCopiar = true;
      setTimeout(() => (this.efectoCopiar = false), 300);
    });
  }

  esCorreoValido(correo: string): boolean {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(correo.trim());
  }

  soloLetras(event: KeyboardEvent) {
    const regex = /^[a-zA-ZÁÉÍÓÚÑñ\s]$/;
    if (!regex.test(event.key)) {
      event.preventDefault();
    }
  }

  capitalWords(text: string): string {
    return text
      .toLowerCase()
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  async editarPerfil() {
    if (
      this.nombre.trim() === '' ||
      !this.tieneDosApellidos(this.apellidos) ||
      this.correo.trim() === '' ||
      this.password.trim().length < 8
    ) {
      Swal.fire({
        title: 'Todos los campos son obligatorios',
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
    } else {
      Swal.fire({
        title: '¿Deseas guardar los cambios en tu perfil?',
        icon: 'question',
        color: '#fff',
        showCancelButton: true,
        confirmButtonColor: '#A1C63A',
        cancelButtonColor: '#5a1f73',
        background: '#041620',
        confirmButtonText: 'Sí, guardar',
        cancelButtonText: 'Cancelar',
        showClass: {
          popup: `animate__animated animate__shakeX`,
        },
        hideClass: {
          popup: `animate__animated animate__bounceOut`,
        },
      }).then(async (result) => {
        if (result.isConfirmed) {
          const update: any = await this.server.guardarPerfil(
            this.nombre,
            this.apellidos,
            this.correo,
            this.password,
            this.firma,
            this.idUsuario
          );
          if (update && update[0]?.RESPONSE === '1') {
            Swal.fire({
              title: 'Perfil actualizado correctamente',
              icon: 'success',
              timer: 1500,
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
            this.perfilActualizado.emit({
              idusuario: this.idUsuario,
              nombre: this.nombre,
              apellidos: this.apellidos,
              correo: this.correo,
              password: this.password,
              firma: this.firma,
            });
            this.cerrarModal();
            //window.location.reload();
          } else {
            Swal.fire({
              title: 'Error al actualizar el perfil',
              icon: 'error',
              text: 'Intenta nuevamente más tarde.',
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
          }
        }
      });
    }
  }

  eliminarFirma() {
    this.firma = null;
    this.nombreFirma = '';
  }

  firmaCargada(event: Event) {
    const archivo = (event.target as HTMLInputElement).files?.[0];
    if (archivo) {
      const lector = new FileReader();
      lector.onload = () => {
        this.firma = lector.result;
      };
      lector.readAsDataURL(archivo);
      this.nombreFirma = archivo.name;
    }
  }

  tieneDosApellidos(apellidos: string): boolean {
    const partes = apellidos.trim().split(/\s+/);
    return partes.length >= 2;
  }
}
