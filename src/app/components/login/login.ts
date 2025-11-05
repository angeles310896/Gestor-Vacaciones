import { Component, LOCALE_ID, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EAlogin } from '../../services/ealogin';
import { Menu} from '../menu/menu';
import { amservicio } from '../../services/amservicio';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule, Menu],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})

export class Login  implements OnInit{
  correo = "";
  password = "";
  mostrarPassword = false;
  correovalidado: any = null;
  passwordvalidado: any = null;
  ingresando = false
  listaUsuario: any[] = [];
  mostrarMenu = false  //cambiar a false para ocultar menu al iniciar;

  mostrarRecuperar = false;
  correoRecuperar = "";
  correoRecuperarValidado: any = null;
  enviandoCorreo = false;
  animacionModal = 'zoomIn';

  constructor(private server : EAlogin, private server2: amservicio ){}

  ngOnInit(): void {
    const usuarioGuardado = localStorage.getItem('usuarioActual');
    if (usuarioGuardado) {
      const usuario = JSON.parse(usuarioGuardado);
      this.listaUsuario = [usuario];
      this.mostrarMenu = true;
      this.server2.setUsuarioActual(usuario);
    } else {
      this.cerrarSesion()
    }
  }

  validaCorreo() {
    const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    this.correovalidado = regexCorreo.test(this.correo);
  }

  validaPass(){
    if(this.password.length >= 3){
      this.passwordvalidado = true;
    }else{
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

   async ingresar(){
    if (this.ingresando) return;

    this.ingresando = true;
    if (this.correovalidado && this.passwordvalidado){
      let resp: any = await this.server.validaLogin(this.correo, this.password)

      if(resp[0].RESPONSE =='2'){
        Swal.fire({
          title: 'Usuario invalido',          
          icon: 'warning',
          color: '#fff',
          confirmButtonColor: '#A1C63A',
          background: '#041620',
          showConfirmButton: true,
          showClass: {
            popup: `animate__animated animate__shakeX`
          },
          hideClass: {
            popup: `animate__animated animate__bounceOut`
          },
        });
        this.ingresando = false;
      return;
      } else {          
        this.listaUsuario = resp;
        this.mostrarMenu = true;
        //AGREGADO POR ÁNGEL
        this.server2.setUsuarioActual(resp[0]);
         localStorage.setItem('usuarioActual', JSON.stringify(resp[0]));      
         localStorage.setItem('idUsuario', resp[0].id_usuario);    
         localStorage.setItem('nombreUsuario', resp[0].nombre);  
        //FIN  
      }

    }else{
      Swal.fire({
        title: 'Ingresa un correo y contraseña validos',          
        icon: 'warning',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        showConfirmButton: true,
        showClass: {
           popup: `animate__animated animate__shakeX`
          },
          hideClass: {
            popup: `animate__animated animate__bounceOut`
          },
        });
        this.ingresando = false;
      return;
    }
  }

  cerrarSesion() {
    this.listaUsuario = [];
    this.mostrarMenu = false;
    this.correo = "";  
    this.password = "";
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
    console.log(resp);

      if (resp.status === "success") {
        Swal.fire({
          title: '¡Correo enviado!',
          text: 'La información de recuperación fue enviada al correo registrado.',
          icon: 'success',
          color: '#fff',
          confirmButtonColor: '#A1C63A',
          background: '#041620',
          showConfirmButton: true,
          showClass: {
            popup: `animate__animated animate__shakeX`
          },
          hideClass: {
            popup: `animate__animated animate__bounceOut`
          },
        });
        this.enviandoCorreo = false;
        this.cerrarModal();
        return;
      }else if (resp.status === "not_found") {
        Swal.fire({
          title: 'El correo no se encuentra registrado.',
          text: 'Verifica que el correo esté escrito correctamente o intenta con otro.',
          icon: 'error',
          color: '#fff',
          confirmButtonColor: '#A1C63A',
          background: '#041620',
          showConfirmButton: true,
          showClass: {
            popup: `animate__animated animate__shakeX`
          },
          hideClass: {
            popup: `animate__animated animate__bounceOut`
          },
        });
        this.enviandoCorreo = false;
        return;
      } else {
        Swal.fire({
          title: 'Ocurrio un eror al enviar el correo.',          
          icon: 'error',
          color: '#fff',
          confirmButtonColor: '#A1C63A',
          background: '#041620',
          showConfirmButton: true,
          showClass: {
            popup: `animate__animated animate__shakeX`
          },
          hideClass: {
            popup: `animate__animated animate__bounceOut`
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
    this.correoRecuperar = "";
    this.correoRecuperarValidado = null;
  }
}

