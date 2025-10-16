import { Component, Input, OnInit, Output, EventEmitter } from '@angular/core';
import { FormsModule } from "@angular/forms";
import { EAlogin } from '../../services/ealogin';
import { CommonModule } from '@angular/common';
import moment from 'moment';
import "moment/locale/es";
import Swal from 'sweetalert2'


@Component({
  selector: 'app-nuevasolicitud',
  imports: [FormsModule, CommonModule],
  templateUrl: './nuevasolicitud.html',
  styleUrl: './nuevasolicitud.scss',
})

export class Nuevasolicitud implements OnInit{

  constructor(private server: EAlogin) {}

  @Input() idUsuario = 0;
  @Input() diasDiponibles = 0; // Recibir el ID del usuario logueado desde el componente padre
  motivo = "";
  idTipoSolicitud = []; // 1 para vacaciones, 2 para permiso, 3 para incapacidad

  @Input() arrayDiasFestivos: { mes: number; nombre: string; fecha: Date }[] = [];
  contDiasSolicitados = 0;

  moment = moment;
  arrayDiasSelec: string[] = [];
  diaSelecionadoInput = ""
  diasSolicitados = "";

  hoy = "";

  firmaUsuario: string | ArrayBuffer | null = null;

  @Output() vacacionesActualizadas = new EventEmitter<number>();

  ngOnInit(): void {
    console.log(this.idUsuario)
    console.log(this.diasDiponibles)
    this.hoy = new Date().toISOString().split('T')[0];
  }

  async enviarSolicitud() {
    if (this.diasDiponibles === 0) {
      Swal.fire({
              title: 'No tienes dias disponibles para solicitar vacaciones',          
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
    }else if (this.arrayDiasSelec.length >= this.diasDiponibles) {
      Swal.fire({
        title: 'No puedes solicitar más días de los disponibles',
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
      if (this.arrayDiasSelec.length < 1) {
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: "Por favor selecciona al menos un día de vacaciones",
      });
    } else if (this.idTipoSolicitud.length == 0) {
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: "Por favor selecciona un tipo de solicitud",
      });
    } else if (this.firmaUsuario == null) {
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: "Por favor carga tu firma",
      });
    } else {
      // Calcular los días solicitados
      this.contDiasSolicitados = this.arrayDiasSelec.length;
      console.log(this.contDiasSolicitados);
      this.diasSolicitados = this.arrayDiasSelec.join();
      console.log(this.diasSolicitados);

      if (this.idTipoSolicitud[0] == 2 && this.contDiasSolicitados > 3) {
        alert("No puede solicitar más de 3 días de permiso");
        this.contDiasSolicitados = 0;
        console.log(this.contDiasSolicitados);
        return;
      }else if (this.idTipoSolicitud[0] == 1) {
        Swal.fire({
          title: "¿Confirmar solicitud?",
          text: "Estás solicitando: " + this.contDiasSolicitados + " días",
          icon: "question",
          showCancelButton: true,
          confirmButtonColor: "#3085d6",
          cancelButtonColor: "#d33",
          confirmButtonText: "Sí, continuar",
          cancelButtonText: "Cancelar"
        }).then(async (result) => {
          if (result.isConfirmed) {
            // Aquí puedes colocar la lógica que sigue tras confirmar
            var envio: any = await this.server.nuevaSolicitud(
              this.motivo,
              this.diasSolicitados,
              this.contDiasSolicitados,
              this.idUsuario,
              this.idTipoSolicitud[0]
            );

            this.vacacionesActualizadas.emit(this.contDiasSolicitados);

            //console.log(this.idUsuario);
            //console.log(envio);
            //console.log(this.server);

            this.diaSelecionadoInput = "";
            this.arrayDiasSelec = [];
            this.motivo = "";
            this.idTipoSolicitud = [];

            Swal.fire({
              title: "Solicitud registrada",
              text: "Tu solicitud de " + this.contDiasSolicitados + " días ha sido enviada.",
              icon: "success"
            });
          }
        });
      }
    }
    }
  }

  agregaDia(){
    const diaSemana = new Date(this.diaSelecionadoInput).getDay();

    if (this.diaSelecionadoInput === this.hoy) {
      console.log("La fecha no puede ser igual al dia de hoy");
      this.diaSelecionadoInput = ""
    }else if(this.arrayDiasSelec.includes(this.diaSelecionadoInput)){
      console.log("La fecha ya ha sido seleccionada previamente");
      this.diaSelecionadoInput = ""
    }else if(diaSemana === 5 || diaSemana === 6){
      console.log("No se pueden agregar sábados ni domingos");
      this.diaSelecionadoInput = "";
    }
    else{
      if (this.arrayDiasSelec.length == 12) {
        console.log("No puedes solicitar mas de 12 dias de vacaciones")
        this.diaSelecionadoInput = "";
      }else{
        this.arrayDiasSelec.push(this.diaSelecionadoInput);
        this.arrayDiasSelec.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
        this.diaSelecionadoInput = "";
        console.log("Fechas seleccionadas: ", this.arrayDiasSelec)
        this.diaSelecionadoInput = "";
      }
    }
  }

  quitarDia(i:number){
    console.log(i)
    this.arrayDiasSelec.splice(i,1)
    console.log(this.arrayDiasSelec.join())
  }

  firmaCargada(event: Event) {
    const archivo = (event.target as HTMLInputElement).files?.[0];
    if (archivo) {
      const lector = new FileReader();
      lector.onload = () => {
        this.firmaUsuario = lector.result;
      };
      lector.readAsDataURL(archivo);
      console.log('Firma:', archivo.name);
    }
  }
}

