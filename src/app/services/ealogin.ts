import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { lastValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class EAlogin {

    url = "http://localhost/";
    //id_usuario: any;

    constructor(private server : HttpClient){}   

    async validaLogin(usuario:string , pass : string){
       let params = new HttpParams();
        params = params
        .append('usuario', usuario)
        .append("pass",pass)
      return await lastValueFrom(this.server.get(this.url+"EAconsultas.php?login",{params:params}))
    }

    async enviaPassword(correoEnvio: string) {
      const resultado = await lastValueFrom(this.server.get(this.url + "enviarCorreo.php", { params: { correo: correoEnvio } }));
      return resultado;
    }

    async validaSolicitudes(id_usuario: number){
       let params = new HttpParams();
        params = params
        .append('id_usuario', id_usuario)
      return await lastValueFrom(this.server.get(this.url+"EAconsultas.php?solicitudesUsuario",{params:params}))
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

    async cargaTipoSoli(){
       let params = new HttpParams();
        params = params
      return await lastValueFrom(this.server.get(this.url+"EAconsultas.php?tipoSolicitud",{params:params}))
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

  async verificaDiasNoDisfrutados(id_usuario: number, inicio_ciclo: string, fin_ciclo: string): Promise<{ existe: boolean }[]> {
    let params = new HttpParams()
      .append('id_usuario', id_usuario.toString())
      .append('inicio_ciclo', inicio_ciclo)
      .append('fin_ciclo', fin_ciclo);
    return await lastValueFrom(this.server.get<{ existe: boolean }[]>(this.url + "EAconsultas.php?verificaDiasNoDisfrutados", { params }));
  }

  async insertarDiasNoDisfrutados(
    id_usuario: number,
    inicio_ciclo: string,
    fin_ciclo: string,
    dias_totales: number,
    dias_disfrutados: number,
    observaciones: string
  ): Promise<{ RESPONSE: string; MESSAGE: string }[]> {
    let params = new HttpParams()
      .append('id_usuario', id_usuario.toString())
      .append('inicio_ciclo', inicio_ciclo)
      .append('fin_ciclo', fin_ciclo)
      .append('dias_totales', dias_totales.toString())
      .append('dias_disfrutados', dias_disfrutados.toString())
      .append('observaciones', observaciones);
    return await lastValueFrom(this.server.post<{ RESPONSE: string; MESSAGE: string }[]>(this.url + "EAconsultas.php?insertarDiasNoDisfrutados", params));
  }
}
