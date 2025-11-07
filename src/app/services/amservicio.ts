import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { lastValueFrom } from 'rxjs';
import * as moment from 'moment';
import 'moment/locale/es';
import { environment } from '../environment';
moment.locale('es');

@Injectable({
  providedIn: 'root'
})
export class amservicio {
  //url = "http://localhost/";    
  url = environment.server;
  //AGREGADO POR ÁNGEL    
  private usuarioActual: any = null;    
  //    
  constructor(private server : HttpClient){}      
  
  //AGREGADO POR ÁNGEL       
  async getTipoUsuario() {  
    return await lastValueFrom(this.server.get(this.url + "AMconsultas.php?getTipoUsuario"));
  }    
  async getAreas() {  
    return await lastValueFrom(this.server.get(this.url + "AMconsultas.php?getAreas"));
  }    
  addUsuario(usuario: any) {  
    const formData = new FormData();  
    formData.append('addUsuario', '1');  
    formData.append('nombre', usuario.nombre || '');  
    formData.append('apellidos', usuario.apellidos || '');
    formData.append('fecha_nacimiento', usuario.fecha_nacimiento || '');
    formData.append('fecha_ingreso', usuario.fecha_ingreso || '');
    formData.append('correo', usuario.correo || '');  
    formData.append('contrasena', usuario.contrasena || '');  
    formData.append('fk_id_puesto', usuario.fk_id_puesto ? usuario.fk_id_puesto.toString() : '');  
    formData.append('fk_id_area', usuario.fk_id_area ? usuario.fk_id_area.toString() : '');
    formData.append('fk_id_tipo_usuario', usuario.fk_id_tipo_usuario || '');  
    return lastValueFrom(this.server.post(this.url+"AMconsultas.php", formData));  
  }

  updateUsuario(usuario: any) {  
    const formData = new FormData();  
    formData.append('updateUsuario', '1');  
    formData.append('id_usuario', usuario.id_usuario);  
    formData.append('nombre', usuario.nombre || '');  
    formData.append('apellidos', usuario.apellidos || '');
    formData.append('fecha_nacimiento', usuario.fecha_nacimiento || ''); 
    formData.append('fecha_ingreso', usuario.fecha_ingreso || '');  
    formData.append('correo', usuario.correo || '');  
    formData.append('contrasena', usuario.contrasena || '');  
    formData.append('fk_id_puesto', usuario.fk_id_puesto ? usuario.fk_id_puesto.toString() : '');  
    formData.append('fk_id_area', usuario.fk_id_area ? usuario.fk_id_area.toString() : '');  
    formData.append('fk_id_tipo_usuario', usuario.fk_id_tipo_usuario || '');
    return lastValueFrom(this.server.post(this.url + "AMconsultas.php", formData));
  }    
  async getJerarquia(id_usuario: number, tipo: number) {
    return await lastValueFrom(this.server.get(this.url + `AMconsultas.php?getJerarquia&id_usuario=${id_usuario}&tipo=${tipo}`));
  }    
  // Sesión  
  setUsuarioActual(usuario: any) {  
    this.usuarioActual = usuario;  
  }
  getUsuarioActual() {    
    return this.usuarioActual;
  }      
  getFestivos(year: number) {  
    return this.server.get(this.url + `AMconsultas.php?getFestivos&year=${year}`);      
  }    
  addFestivo(data: { nombre: string; fecha: string }) {  
    const formData = new FormData();  
    formData.append('addFestivo', '1');  
    formData.append('nombre', data.nombre);  
    formData.append('fecha', data.fecha);  
    return this.server.post(this.url + 'AMconsultas.php', formData);
  }   
  deleteFestivo(data: { nombre: string; fecha: string }) {  
    const formData = new FormData();  
    formData.append('deleteFestivo', '1');
    formData.append('nombre', data.nombre);  
    formData.append('fecha', data.fecha);  
    return this.server.post(this.url + 'AMconsultas.php', formData);  
  }    
  async getSolicitudesPendientes(id_usuario: number, tipo_usuario: number) {  
    return await lastValueFrom(    
      this.server.get(`${this.url}AMconsultas.php?getSolicitudesPendientes&id_usuario=${id_usuario}&tipo_usuario=${tipo_usuario}`)  
    );
  }
  async actualizarSolicitud(id_solicitud: number, accion: 'aprobar' | 'rechazar', rol: 'gerente' | 'director') {
    const formData = new FormData();
    formData.append('actualizarSolicitud', '1');
    formData.append('id_solicitud', id_solicitud.toString());
    formData.append('accion', accion);
    formData.append('rol', rol);
    return await lastValueFrom(this.server.post(this.url + 'AMconsultas.php', formData));
  }    
  async obtenerHistorial(id_usuario: any) {      
    let params = new HttpParams();      
    params = params.append('id_usuario', id_usuario);      
    return await lastValueFrom(this.server.get(this.url + "AMconsultas.php?historial", { params: params }));
  }  
  async actualizarSolicitudConObservaciones(  
    id_solicitud: number,  
    accion: 'aprobar' | 'rechazar',  
    rol: 'gerente' | 'director',  
    observaciones: string
  ) {  
    const formData = new FormData();  
    formData.append('actualizarSolicitud', '1');  
    formData.append('id_solicitud', id_solicitud.toString());  
    formData.append('accion', accion);  
    formData.append('rol', rol);  
    formData.append('observaciones', observaciones);  
    return await lastValueFrom(this.server.post(this.url + 'AMconsultas.php', formData));
  }
  getUsuarioLocalStorage() {
  const data = localStorage.getItem('usuarioActual');
  return data ? JSON.parse(data) : null;
}
async eliminarSolicitud(formData: FormData) {
  return await lastValueFrom(this.server.post(this.url + 'AMconsultas.php', formData));
}
async enviarPdfRRHH(formData: FormData) {

  return await lastValueFrom(this.server.post(this.url + 'AMconsultas.php', formData));
}
async estadousuario(id_usuario: number, nuevo_estado: 'Activo' | 'Inactivo') {
  const formData = new FormData();
  formData.append('estadousuario', '1');
  formData.append('id_usuario', id_usuario.toString());
  formData.append('nuevo_estado', nuevo_estado);
  return await lastValueFrom(this.server.post(this.url + 'AMconsultas.php', formData));
}



}
