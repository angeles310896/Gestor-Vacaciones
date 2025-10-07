import { Component, Input, ViewChild } from '@angular/core';
import { FormsModule } from "@angular/forms";
import { EAlogin } from '../../services/ealogin';
import { CommonModule } from '@angular/common';


@Component({
  selector: 'app-nuevasolicitud',
  imports: [FormsModule, CommonModule],
  templateUrl: './nuevasolicitud.html',
  styleUrl: './nuevasolicitud.scss',
})

export class Nuevasolicitud{

  constructor(private server: EAlogin) {}

  @Input() idUsuario = 0; // Recibir el ID del usuario logueado desde el componente padre
  rangoFechas: { start: Date | null; end: Date | null }[] = [{ start: null, end: null }];
  fechaInicio = ""
  fechaFin = ""
  motivo = "";
  //idUsuario = 1; // Cambiar por el usuario logueado
  idTipoSolicitud = []; // 1 para vacaciones, 2 para permiso, 3 para incapacidad
  @Input() arrayDiasFestivos: { mes: number; nombre: string; fecha: Date }[] = [];
  contDiasSolicitados = 0;

  diasSele: any = [];
  diaSelecionadoInpu = ''


  async enviarSolicitud() {
    if (!this.rangoFechas) {
      alert("Por favor complete todos los campos");
      return;
    } else if (this.rangoFechas > this.rangoFechas) {
      alert("La fecha de inicio no puede ser mayor a la fecha fin");
      this.rangoFechas = [];
    }else if (this.fechaInicio <= new Date().toISOString().split('T')[0]) {
      alert("La fecha no puede ser menor o igual al dia de hoy");
    }else if (this.idTipoSolicitud.length == 0) {
      alert("Por favor seleccione un tipo de solicitud");
    }else{
      // Calcular los días solicitados
      this.contDiasSolicitados = (new Date(this.fechaFin).getTime() - new Date(this.fechaInicio).getTime()) / (1000 * 3600 * 24) + 1;
      // Restar los sabados y domingos
      const inicio = new Date(this.fechaInicio);
      const fin = new Date(this.fechaFin);
      let contador = 0;
      for (let fecha = inicio; fecha <= fin; fecha.setDate(fecha.getDate() + 1)) {
        const dia = fecha.getDay(); // 0 = domingo, 6 = sábado
        console.log("dia de la semana: ", dia, " fecha: ", fecha);
        if (dia == 0 || dia == 6) {
          contador++;
        }
      }
      this.contDiasSolicitados = this.contDiasSolicitados - contador;
      console.log("dias solicitados: ",this.contDiasSolicitados);

      if (this.idTipoSolicitud[0] == 1 && this.contDiasSolicitados > 12) {
        alert("No puede solicitar mas de 12 dias de vacaciones consecutivos");
        this.fechaInicio = "";
        this.fechaFin =  "";
        this.contDiasSolicitados = 0;
        return;
      } else if ((this.idTipoSolicitud[0] == 2 || this.idTipoSolicitud[0] == 3) && this.contDiasSolicitados > 3) {
        alert("No puede solicitar mas de 3 dias de permiso o incapacidad");
        //this.fechaInicio = "";
        //his.fechaFin =  "";
        this.contDiasSolicitados = 0;
        console.log(this.contDiasSolicitados);
        return;
      }
      else{
        confirm("Estas solicitando: " + this.contDiasSolicitados + " dias");
        var envio: any = await this.server.nuevaSolicitud(this.fechaInicio, this.fechaFin, this.contDiasSolicitados, this.motivo, this.idUsuario, this.idTipoSolicitud[0]);
        this.fechaInicio = "";
        this.fechaFin =  "";
        this.motivo = "";
        this.idTipoSolicitud = [];
        alert("Solicitud enviada con exito");
      }
    } 
  }

  agregaDia(){
    if (this.diaSelecionadoInpu) {
      console.log(this.diaSelecionadoInpu)
      this.diasSele.push(this.diaSelecionadoInpu);
      this.diaSelecionadoInpu = '';
      console.log(this.diasSele)
    }
  }

  quitarDia(i:number){
    console.log(i)

    this.diasSele.splice(i,1)

    console.log(this.diasSele.join())
  }



}
