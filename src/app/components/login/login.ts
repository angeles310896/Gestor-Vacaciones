import { Component, LOCALE_ID, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EAlogin } from '../../services/ealogin';
import { Menu } from '../menu/menu';
import { amservicio } from '../../services/amservicio';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule, Menu],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements OnInit {
  correo = '';
  password = '';
  mostrarPassword = false;
  correovalidado: any = null;
  passwordvalidado: any = null;
  ingresando = false;
  arrayUsuarioLogin: any[] = [];
  mostrarMenu = false;

  mostrarRecuperar = false;
  correoRecuperar = '';
  correoRecuperarValidado: any = null;
  enviandoCorreo = false;
  animacionModal = 'zoomIn';

  constructor(private server: EAlogin, private server2: amservicio) {}

  ngOnInit(): void {
    const usuarioGuardado = localStorage.getItem('usuarioActual');
    if (usuarioGuardado) {
      const usuario = JSON.parse(usuarioGuardado);
      this.arrayUsuarioLogin = [usuario];
      this.mostrarMenu = true;
      this.server2.setUsuarioActual(usuario);
    } else {
      this.cerrarSesion();
    }
  }

  validaCorreo() {
    const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    this.correovalidado = regexCorreo.test(this.correo);
  }

  validaPass() {
    if (this.password.length >= 8) {
      this.passwordvalidado = true;
    } else {
      this.passwordvalidado = false;
    }
  }

  verPassword() {
    this.mostrarPassword = !this.mostrarPassword;
  }

  validaCorreoRecuperar() {
    const regexCorreoRecuperar = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    this.correoRecuperarValidado = regexCorreoRecuperar.test(this.correoRecuperar);
  }

  async ingresar() {
    if (this.ingresando) return;

    this.ingresando = true;
    if (this.correovalidado && this.passwordvalidado) {
      let resp: any = await this.server.validaLogin(this.correo, this.password);

      if (resp[0].RESPONSE == '2') {
        Swal.fire({
          title: 'No pudimos validar tu acceso.',
          text: 'Verifica tu correo y contraseña, o utiliza la opción de recuperar contraseña.',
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
        this.ingresando = false;
        return;
      } else {
        this.arrayUsuarioLogin = resp;
        this.mostrarMenu = true;
        //AGREGADO POR ÁNGEL
        this.server2.setUsuarioActual(resp[0]);
        localStorage.setItem('usuarioActual', JSON.stringify(resp[0]));
        localStorage.setItem('idUsuario', resp[0].id_usuario);
        localStorage.setItem('nombreUsuario', resp[0].nombre);
        //FIN
      }
    } else {
      Swal.fire({
        title: 'El acceso requiere un correo y contraseña válidos.',
        text: 'Verifica la información e inténtalo nuevamente.',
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
      this.ingresando = false;
      return;
    }
  }

  cerrarSesion() {
    this.arrayUsuarioLogin = [];
    this.mostrarMenu = false;
    this.correo = '';
    this.password = '';
    this.correovalidado = null;
    this.passwordvalidado = null;
    this.ingresando = false;
    localStorage.clear();
  }

  async enviarCorreoRecuperacion(event: Event) {
    event.preventDefault();

    if (this.correoRecuperarValidado === false || !this.correoRecuperar) return;

    this.enviandoCorreo = true;

    let resp: any = await this.server.enviaPassword(this.correoRecuperar);

    if (resp.status === 'success') {
      Swal.fire({
        title: '¡Correo enviado con éxito!',
        text: 'Hemos enviado la información de recuperación al correo registrado. Revisa tu bandeja de entrada o spam.',
        icon: 'success',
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
      this.enviandoCorreo = false;
      this.cerrarModal();
      return;
    } else if (resp.status === 'not_found') {
      Swal.fire({
        title: 'Correo no registrado',
        text: 'Verifica que el correo esté escrito correctamente o intenta con otro.',
        icon: 'error',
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
      this.enviandoCorreo = false;
      return;
    } else {
      Swal.fire({
        title: 'Error al enviar el correo',
        text: 'Hubo un problema al procesar tu solicitud. Inténtalo nuevamente más tarde.',
        icon: 'error',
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
      this.enviandoCorreo = false;
      return;
    }
  }

  cerrarModal() {
    this.animacionModal = 'zoomOut';
    setTimeout(() => {
      this.mostrarRecuperar = false;
      this.animacionModal = 'zoomIn'; // restaurar para próxima vez
    }, 500); // duración de la animación
    this.correoRecuperar = '';
    this.correoRecuperarValidado = null;
  }
}
