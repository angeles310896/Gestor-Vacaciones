import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { lastValueFrom } from 'rxjs';
import Swal from 'sweetalert2';

@Injectable({
  providedIn: 'root'
})
export class EAlogin {

    url = "http://localhost/";
    id_usuario: any;

    //AGREGADO POR ÁNGEL
    private usuarioActual: any = null;//

    constructor(private server : HttpClient){}   

    async validaLogin(usuario:string , pass : string){
       let params = new HttpParams();
        params = params
        .append('usuario', usuario)
        .append("pass",pass)
      return await lastValueFrom(this.server.get(this.url+"EAconsultas.php?login",{params:params}))
    }

    async validaSolicitudes(id_usuario: number){
       let params = new HttpParams();
        params = params
        .append('id_usuario', id_usuario)
      return await lastValueFrom(this.server.get(this.url+"EAconsultas.php?solicitudesUsuario",{params:params}))
    }
    
    //AGREGADO POR ÁNGEL
    getFestivos(year: number) {
      return this.server.get(this.url + `EAconsultas.php?getFestivos&year=${year}`);
    }
    getTipoUsuario(){
      return lastValueFrom(this.server.get(this.url+"EAconsultas.php"));
    }
    getAreas() {
      return lastValueFrom(this.server.get(this.url+"EAconsultas.php?getAreas"));
    }
    addUsuario(usuario: any) {
      const formData = new FormData();
      formData.append('addUsuario', '1');
      formData.append('nombre', usuario.nombre || '');
      formData.append('apellidos', usuario.apellidos || '');
      formData.append('fecha_ingreso', usuario.fecha_ingreso || '');
      formData.append('correo', usuario.correo || '');
      formData.append('contrasena', usuario.contrasena || '');
      formData.append('fk_id_puesto', usuario.fk_id_puesto ? usuario.fk_id_puesto.toString() : '');
      formData.append('fk_id_area', usuario.fk_id_area ? usuario.fk_id_area.toString() : '');
      formData.append('fk_id_tipo_usuario', usuario.fk_id_tipo_usuario || '');
      return lastValueFrom(this.server.post(this.url+"EAconsultas.php", formData));
    }
    getJerarquia(id_usuario: number, tipo: number) {
      return lastValueFrom(this.server.get(this.url + `EAconsultas.php?getJerarquia&id_usuario=${id_usuario}&tipo=${tipo}`));
    }

  // Sesión
  setUsuarioActual(usuario: any) {
    this.usuarioActual = usuario;
  }

  getUsuarioActual() {
    return this.usuarioActual;
  }
    //
    async obtenerHistorial(id_usuario: any) {
      let params = new HttpParams();
      params = params.append('id_usuario', id_usuario);
      return await lastValueFrom(this.server.get(this.url + "EAconsultas.php?historial", {
        params: params
      }));
    }

    async nuevaSolicitud(motivo:string, diasSolicitados: string, contadorDias: number, id_usuario: number, id_tipo_soli: string, firma: string | ArrayBuffer | null) {
      let params = new HttpParams()
      .append('motivo', motivo)
      .append('dias_solicitados', diasSolicitados)
      .append('contador_dias', contadorDias)
      .append('fk_id_usuario', id_usuario.toString())
      .append('fk_id_tipo_solicitud', id_tipo_soli.toString())
      .append('firma', firma?.toString() || '');
      return await lastValueFrom(this.server.post(this.url + "EAconsultas.php?nuevaSolicitud", params));
    }

    async validaDiaSolicitud(id_usuario: number){
       let params = new HttpParams();
        params = params
        .append('id_usuario', id_usuario)
      return await lastValueFrom(this.server.get(this.url+"EAconsultas.php?solicitudesUsuario",{params:params}))
    }

    async guardarImagen(base64: string, id_usuario: number) {
      let params = new HttpParams().append('guardarFoto', '1')
      .append('foto', base64)
      .append('id_usuario', id_usuario.toString());
      return await lastValueFrom(this.server.post(this.url + 'EAconsultas.php', params));
    }

    async guardarPerfil(nombre: string, apellidos: string, correo: string, pass: string, firma: string | ArrayBuffer | null, id_usuario: number) {
      let params = new HttpParams()
      .append("nombre", nombre)
      .append("apellidos", apellidos)
      .append("correo",  correo)
      .append("contrasena", pass)
      .append("firma", firma?.toString() || '')
      .append('id_usuario', id_usuario);
      return await lastValueFrom(this.server.post(this.url+"EAconsultas.php?editarPerfil", params))
    }

    async cargaCumples(){
       let params = new HttpParams();
        params = params
      return await lastValueFrom(this.server.get(this.url+"EAconsultas.php?cumples",{params:params}))
    }
}
