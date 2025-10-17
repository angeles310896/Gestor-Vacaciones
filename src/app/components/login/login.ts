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
  correovalidado: any = null;
  passwordvalidado: any = null;
  listaUsuario = [];
  mostrarMenu = false  //cambiar a false para ocultar menu al iniciar;

  constructor(private server : EAlogin, private server2: amservicio ){}

  ngOnInit(): void {
  }

  validaciones() {
    console.log(this.correo)
    if(this.correo.includes("@") && this.correo.includes(".")){
      this.correovalidado = true;
    }
    else{
      this.correovalidado = false;
    }

    if(this.password.length >= 3){
      this.passwordvalidado = true;
    }else{
      this.passwordvalidado = false;
    } 
  }

   async ingresar(){
    console.log(this.correovalidado)
    if (this.correovalidado && this.passwordvalidado){
      let resp: any = await this.server.validaLogin(this.correo, this.password)
      //MODIFICADO POR ÁNGEL
      if(resp[0].RESPONSE =='2'){
        //FIN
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
            return;
      }else{          
        this.listaUsuario = resp;
        this.mostrarMenu = true; //mostrar menu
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
            return;
    }
  }
  //AGREGADO POR ÁNGEL
  cerrarSesion() {
    this.listaUsuario = [];  
    this.mostrarMenu = false;  
    this.correo = "";  
    this.password = "";
    this.correovalidado = null;
    this.passwordvalidado = null;
  }
//
}

