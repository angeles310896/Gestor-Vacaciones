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
  @Input() diasDiponibles = 0;
  @Input() firma: string | ArrayBuffer | null = null;
  
  motivo = "";
  idTipoSolicitud = []; // 1 para vacaciones, 2 para permiso, 3 para incapacidad

  @Input() arrayDiasFestivos: { mes: number; nombre: string; fecha: Date }[] = [];
  contDiasSolicitados = 0;

  moment = moment;
  arrayDiasSelec: string[] = [];
  diaSelecionadoInput = ""
  diasSolicitados = "";
  arrayDiasSolicitados:any [] = [];

  hoy = "";

  firmaUsuario: string | ArrayBuffer | null = null;
  nombreFirma = "";

  @Output() vacacionesActualizadas = new EventEmitter<number>();

  ngOnInit(): void {
    this.firmaUsuario = this.firma;
    this.hoy = new Date().toISOString().split('T')[0];
    this.verificarDiaSeleccionado();
  }

  async enviarSolicitud() {
      if (this.arrayDiasSelec.length < 1) {
        Swal.fire({
          title: 'Selecciona al menos un día de vacaciones.',          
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
      }else if (this.idTipoSolicitud.length === 0) {
        Swal.fire({
          title: 'Selecciona el tipo de solicitud.',          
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
      }else if (this.firmaUsuario == null) {
        Swal.fire({
          title: 'Carga tu firma.',          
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
      }else {
        // Calcular los días solicitados
        this.contDiasSolicitados = this.arrayDiasSelec.length;
        this.diasSolicitados = this.arrayDiasSelec.join();
        let mostrarDias: string[] = this.arrayDiasSelec.map((fecha: string) => moment(fecha).format('LL'));

        if (this.idTipoSolicitud[0] == 1) {
          Swal.fire({
            title: `¿Confirmas tu solicitud?`,
            html: `<h4>Fechas seleccionadas:</h4>${mostrarDias.map(fecha => `<p>${fecha}</p>`).join('')}`,
            icon: "question",
            color: '#fff',
            showCancelButton: true,
            confirmButtonColor: '#A1C63A',
            cancelButtonColor: '#5a1f73',
            background: '#041620',
            confirmButtonText: "Sí, continuar",
            cancelButtonText: "Cancelar",
            showClass: {
            popup: `animate__animated animate__shakeX`
          },
            hideClass: {
            popup: `animate__animated animate__bounceOut`
          },
          }).then(async (result) => {
            if (result.isConfirmed) {
              // Aquí puedes colocar la lógica que sigue tras confirmar
              var envio: any = await this.server.nuevaSolicitud(this.motivo, this.diasSolicitados, 
              this.contDiasSolicitados, this.idUsuario, this.idTipoSolicitud[0], this.firmaUsuario);

              this.vacacionesActualizadas.emit(this.contDiasSolicitados);
              this.diaSelecionadoInput == "";
              this.arrayDiasSelec = [];
              this.motivo = "";
              this.idTipoSolicitud = [];
              this.firmaUsuario = null;
              this.nombreFirma = "";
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

  agregaDia(){
    this.verificarDiaSeleccionado();
    const diaSemana = new Date(this.diaSelecionadoInput).getDay();
    if (this.diaSelecionadoInput === this.hoy) {
      this.diaSelecionadoInput = "";
       Swal.fire({
        title: 'No está permitido solicitar vacaciones para el mismo día.',          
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
    }else if(this.arrayDiasSelec.includes(this.diaSelecionadoInput)){
      this.diaSelecionadoInput = "";
      Swal.fire({
        title: 'Esta fecha ya está registrada en la solicitud actual.',          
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
    }else if(this.arrayDiasSolicitados.includes(this.diaSelecionadoInput)){
      this.diaSelecionadoInput = "";
      Swal.fire({
        title: 'Esta fecha ya está registrada en una solicitud anterior.',          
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
    }else if(diaSemana === 5 || diaSemana === 6){
      this.diaSelecionadoInput = "";
      Swal.fire({
        title: 'No se permiten días no laborables (sábado o domingo) en la solicitud.',          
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
    else{
      if (this.arrayDiasSelec.length >= this.diasDiponibles) {
        this.diaSelecionadoInput = "";
        Swal.fire({
          title: 'Has alcanzado el límite de días disponibles para solicitar vacaciones',
          text: this.diasDiponibles === 0
            ? 'Actualmente no cuentas con días disponibles para solicitar.'
            : `Solo tienes ${this.diasDiponibles} día(s) disponible(s) y ya los has seleccionado.`,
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
      } else if (this.arrayDiasSelec.length == 12) {
        this.diaSelecionadoInput = "";
        Swal.fire({
          title: 'El máximo permitido es de 12 días por solicitud.',          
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
        this.arrayDiasSelec.push(this.diaSelecionadoInput);
        this.arrayDiasSelec.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
        this.diaSelecionadoInput = "";
        this.diaSelecionadoInput == "";
      }
    }
  }

  quitarDia(i:number){
    this.arrayDiasSelec.splice(i,1)
  }

  async verificarDiaSeleccionado(){
    let resp: any = await this.server.validaSolicitudes(this.idUsuario)
    let dias: string[] = [];
    for (let index = 0; index < resp.length; index++) {
      if (resp[index].dias_solicitados) {
        dias = resp[index].dias_solicitados.split(',');
        for (let j = 0; j < dias.length; j++) {
          this.arrayDiasSolicitados.push(dias[j]);
        }
      }
    }
  }

  firmaCargada(event: Event) {
    const archivo = (event.target as HTMLInputElement).files?.[0];
    if (archivo) {
      const lector = new FileReader();
      lector.onload = () => {
        this.firmaUsuario = lector.result;
      };
      lector.readAsDataURL(archivo);
      this.nombreFirma = archivo.name;
    }
  }

  bloquearEnter(event: KeyboardEvent): void {
  if (event.key === 'Enter') {
    event.preventDefault();
  }
}

}