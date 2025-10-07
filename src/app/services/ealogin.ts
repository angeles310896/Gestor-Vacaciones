import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { lastValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class EAlogin {

    serverURL = "http://localhost/";
  
    constructor(private server : HttpClient){
    }
   
    async validaLogin(usuario:string , pass : string){
       let params = new HttpParams();
        params = params
        .append('usuario', usuario)
        .append("pass",pass)

      return await lastValueFrom(this.server.get(this.serverURL+"EAconsultas.php?login",{
        params:params
      }))
    }

    async obtenerHistorial(id_usuario: any) {
      let params = new HttpParams();
      params = params.append('id_usuario', id_usuario);
      return await lastValueFrom(this.server.get(this.serverURL + "EAconsultas.php?historial", {
        params: params
      }));
    }

    async nuevaSolicitud(fecha_inicio: string, fecha_fin: string, diasSolicitados: number, motivo:string, id_usuario: number, id_tipo_soli: string) {
      let params = new HttpParams()//.append('fecha_solicitud', fecha_solicitud)
      .append('fecha_inicio', fecha_inicio)
      .append('fecha_fin', fecha_fin)
      .append('dias_solicitados', diasSolicitados)
      .append('motivo', motivo)
      //.append('estatus', "Pendiente")
      //.append('proceso', "Solicitud Enviada")
      .append('fk_id_usuario', id_usuario.toString())
      .append('fk_id_tipo_solicitud', id_tipo_soli.toString());
      return await lastValueFrom(this.server.post(this.serverURL + "EAconsultas.php?nuevaSolicitud", params));
    } 
}
