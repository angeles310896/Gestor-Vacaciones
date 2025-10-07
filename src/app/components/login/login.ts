import { Component, LOCALE_ID, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EAlogin } from '../../services/ealogin';
import { Menu} from '../menu/menu';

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

  constructor(private server : EAlogin){}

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
        if(resp[0].RESPONSE){
          console.log(resp)
          alert('Usuario invalido')
        }else{
          console.log('Login exitoso:', resp)
          this.listaUsuario = resp;
          this.mostrarMenu = true; //mostrar menu
        }
    }else{
      alert("Por favor ingrese un correo y contraseña validos")
    }
  }
}
