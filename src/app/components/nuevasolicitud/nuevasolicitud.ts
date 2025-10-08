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

  arrayDiasSelec: any = [];
  diaSelecionadoInput = ''
  diasSolicitados = '';


  async enviarSolicitud() {
    if (!this.rangoFechas) {
      alert("Por favor complete todos los campos");
      return;
    }else if (this.idTipoSolicitud.length == 0) {
      alert("Por favor seleccione un tipo de solicitud");
    }else{
      // Calcular los días solicitados
      this.contDiasSolicitados = this.arrayDiasSelec.length;
      console.log(this.contDiasSolicitados)
      if (this.idTipoSolicitud[0] == 1 && this.contDiasSolicitados > 12) {
        alert("No puede solicitar mas de 12 dias de vacaciones consecutivos");
        this.contDiasSolicitados = 0;
        return;
      } else if (this.idTipoSolicitud[0] == 2 && this.contDiasSolicitados > 3) {
        alert("No puede solicitar mas de 3 dias de permiso");
        this.contDiasSolicitados = 0;
        console.log(this.contDiasSolicitados);
        return;
      }
      else{
        this.diasSolicitados = this.arrayDiasSelec.join();
        console.log( this.diasSolicitados)
        confirm("Estas solicitando: " + this.contDiasSolicitados + " dias");
        var envio: any = await this.server.nuevaSolicitud(this.motivo, this.diasSolicitados, this.contDiasSolicitados, this.idUsuario, this.idTipoSolicitud[0]);
        this.arrayDiasSelec = [];
        this.motivo = "";
        this.idTipoSolicitud = [];
        alert("Solicitud enviada con exito");
      }
    } 
  }

  agregaDia(){
    const hoy = new Date().toISOString().split('T')[0];
    const diaSemana = new Date(this.diaSelecionadoInput).getDay();
    if (this.diaSelecionadoInput <= hoy) {
      console.log("La fecha no puede ser menor o igual al dia de hoy");
    }else if(this.arrayDiasSelec.includes(this.diaSelecionadoInput)){
      console.log("La fecha ya ha sido seleccionada previamente");
    }else if(diaSemana === 5 || diaSemana === 6){
      console.log("No se pueden agregar sábados ni domingos");
    }
    else{
      console.log(diaSemana)
      console.log(this.diaSelecionadoInput)
      this.arrayDiasSelec.push(this.diaSelecionadoInput);
      this.diaSelecionadoInput = '';
      console.log("Fechas seleccionadas: ", this.arrayDiasSelec)
    }
  }

  quitarDia(i:number){
    console.log(i)
    this.arrayDiasSelec.splice(i,1)
    console.log(this.arrayDiasSelec.join())
  }
}
