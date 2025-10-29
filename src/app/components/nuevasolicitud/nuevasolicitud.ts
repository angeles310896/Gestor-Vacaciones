import { Component, Input, OnInit, Output, EventEmitter } from '@angular/core';
import { FormsModule } from "@angular/forms";
import { EAlogin } from '../../services/ealogin';
import { CommonModule } from '@angular/common';
import { HtmlSanitizerPipe } from "../../pipes/html-pipe";
import { MomentFormatPipe } from '../../moment-format.pipe';
import moment from 'moment';
import "moment/locale/es";
import Swal from 'sweetalert2'


@Component({
  selector: 'app-nuevasolicitud',
  imports: [FormsModule, CommonModule, HtmlSanitizerPipe],
  templateUrl: './nuevasolicitud.html',
  styleUrl: './nuevasolicitud.scss',
})

export class Nuevasolicitud implements OnInit{

  constructor(private server: EAlogin) {}

  @Input() arrayUsuarioSoli: any[] = [];
  @Input() idUsuario = 0;
  @Input() diasDiponibles = 0;
  @Input() firmaPerfil: string | ArrayBuffer | null = null;

  idTipoSolicitud = [];
  tiposSolicitud: any[] = [];
  motivo = "";

  @Input() arrayDiasFestivos: { mes: number; nombre: string; fecha: Date }[] = [];
  contDiasSolicitados = 0;

  moment = moment;
  arrayDiasSelec: string[] = [];
  diaSelecionadoInput = ""
  diasSolicitados = "";
  arrayDiasSolicitados:any [] = [];

  hoy = "";

  firmaCargadaManual = false;
  firmaUsuario: string | ArrayBuffer | null = null;
  nombreFirma = "";
  nombreUsuSoli = "";
  apellidosUsuSoli = "";
  puestoUsuSoli = "";

  verPlantilla: string = '';

  @Output() vacacionesActualizadas = new EventEmitter<number>();

  ngOnInit(): void {
    this.cargarTiposSolicitud();
    this.firmaUsuario = this.firmaPerfil;
    this.firmaCargadaManual = false;
    this.nombreUsuSoli = this.arrayUsuarioSoli[0]?.nombre;
    this.apellidosUsuSoli = this.arrayUsuarioSoli[0]?.apellidos;
    this.puestoUsuSoli = this.arrayUsuarioSoli[0]?.puesto;
    this.hoy = new Date().toISOString().split('T')[0];
    this.verificarDiaSeleccionado();
  }

  async cargarTiposSolicitud() {
    let resp: any = await this.server.cargaTipoSoli();
    this.tiposSolicitud = resp;
  }

  async enviarSolicitud() {
        // Calcular los días solicitados
        this.contDiasSolicitados = this.arrayDiasSelec.length;
        this.diasSolicitados = this.arrayDiasSelec.join();
        //let mostrarDias: string[] = this.arrayDiasSelec.map((fecha: string) => moment(fecha).format('LL'));

        if (this.idTipoSolicitud[0] == 1) {
          Swal.fire({
            title: `¿Confirmas tu solicitud?`,
            text: `Estás solicitando ${this.contDiasSolicitados} ${this.contDiasSolicitados === 1 ? 'día' : 'días'}`,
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
              var envio: any = await this.server.nuevaSolicitud(this.motivo, this.diasSolicitados, 
              this.contDiasSolicitados, this.idUsuario, this.idTipoSolicitud[0], this.firmaUsuario);
              this.vacacionesActualizadas.emit(this.contDiasSolicitados);
              this.diaSelecionadoInput == "";
              this.arrayDiasSelec = [];
              this.motivo = "";
              this.idTipoSolicitud = [];
              if (this.firmaCargadaManual) {
                this.firmaUsuario = null;
                this.firmaCargadaManual = false;
                this.nombreFirma = "";
              }
              Swal.fire({
                title: "Solicitud registrada",
                text: `Tu solicitud de ${this.contDiasSolicitados} ${this.contDiasSolicitados === 1 ? 'día' : 'días'} ha sido enviada.`,
                icon: "success"
              });
            }
          });
        } else if (this.idTipoSolicitud[0] == 2) {
          Swal.fire({
            title: `¿Confirmas tu ausencia?`,
            text: `Estás ingresando ${this.contDiasSolicitados} ${this.contDiasSolicitados === 1 ? 'día' : 'días'}`,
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
              var envio: any = await this.server.nuevaSolicitud(this.motivo, this.diasSolicitados, 
              this.contDiasSolicitados, this.idUsuario, this.idTipoSolicitud[0], this.firmaUsuario);

              this.diaSelecionadoInput == "";
              this.arrayDiasSelec = [];
              this.motivo = "";
              this.idTipoSolicitud = [];
              if (this.firmaCargadaManual) {
                this.firmaUsuario = null;
                this.firmaCargadaManual = false;
                this.nombreFirma = "";
              }
              Swal.fire({
                title: "Ausencia registrada",
                text: `Tu ausencia de ${this.contDiasSolicitados} ${this.contDiasSolicitados === 1 ? 'día' : 'días'} ha sido enviada.`,
                
                icon: "success"
              });
            }
          });
        } else {
          Swal.fire({
            title: `¿Confirmas tu solicitud?`,
            text: `Estás solicitando ${this.contDiasSolicitados} ${this.contDiasSolicitados === 1 ? 'día' : 'días'}`,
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
              var envio: any = await this.server.nuevaSolicitud(this.motivo, this.diasSolicitados, 
              this.contDiasSolicitados, this.idUsuario, this.idTipoSolicitud[0], this.firmaUsuario);

              this.diaSelecionadoInput == "";
              this.arrayDiasSelec = [];
              this.motivo = "";
              this.idTipoSolicitud = [];
              if (this.firmaCargadaManual) {
                this.firmaUsuario = null;
                this.firmaCargadaManual = false;
                this.nombreFirma = "";
              }
              Swal.fire({
                title: "Solicitud registrada",
                text: `Tu solicitud de ${this.contDiasSolicitados} ${this.contDiasSolicitados === 1 ? 'día' : 'días'} ha sido enviada.`,
                icon: "success"
              });
            }
          });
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
        this.firmaCargadaManual = true;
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

  capitalWords(text: string): string {
    return text
      .toLowerCase()
      .replace(/(^\s*|[.!?]\s+)([a-záéíóúñ])/g, (_, sep, char) => sep + char.toUpperCase());
  }

  vistaPrevia(): void {
    this.verPlantilla = '';
  }
  

  async FormatoVortex() {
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
      } else {
        const pipe = new MomentFormatPipe(); 
        let text = await (await fetch("http://localhost:4200/plantilla.html")).text();  
        const nombre = `${this.nombreUsuSoli} ${this.apellidosUsuSoli}`;  
        const puesto = `${this.puestoUsuSoli}`;  
        const fecha_solicitud = pipe.transform(this.hoy, 'LL');  
        const dias = pipe.transform(this.arrayDiasSelec.join(), 'L');
        console.log(this.diasSolicitados)
        console.log(dias);
        const descripcion = this.motivo || '';
    
        text = text.replace("$fecha$", fecha_solicitud);
        text = text.replace(/\$nombre\$/g, nombre);
        text = text.replace("$puesto$", puesto);
        text = text.replace("$dias$", dias);
        text = text.replace("$descripcion$", descripcion);
    
        const motivos: { [key: number]: string } = {  
          1: "Vacaciones",
          2: "Ausentismo",  
          3: "Permisos Especiales",  
          4: "Emergencia",  
          5: "Otros"  
        };  
        const motivoSeleccionado = motivos[this.idTipoSolicitud[0]] || "Otros";  
        text = text.replace(  
          /<input type="radio"[^>]*> Vacaciones/,  
          `<input type="radio" disabled ${motivoSeleccionado === 'Vacaciones' ? 'checked' : ''}> Vacaciones`  
        );  
        text = text.replace(  
          /<input type="radio"[^>]*> Ausentismo/,  
          `<input type="radio" disabled ${motivoSeleccionado === 'Ausentismo' ? 'checked' : ''}> Ausentismo`  
        );  
        text = text.replace(  
          /<input type="radio"[^>]*> Permisos Especiales/,  
          `<input type="radio" disabled ${motivoSeleccionado === 'Permisos Especiales' ? 'checked' : ''}> Permisos Especiales`  
        );  
        text = text.replace(  
          /<input type="radio"[^>]*> Emergencia/,  
          `<input type="radio" disabled ${motivoSeleccionado === 'Emergencia' ? 'checked' : ''}> Emergencia`  
        );  
        text = text.replace(  
          /<input type="radio"[^>]*>Otros:/,  
          `<input type="radio" disabled ${motivoSeleccionado === 'Otros' ? 'checked' : ''}>Otros:`  
        );
        let firmaHtml = '';
        if (this.firmaUsuario ) {
          firmaHtml = `<img src="${this.firmaUsuario }" width="100">`;
        }
        text = text.replace("$firma$", firmaHtml);  
        
        const firmaDirectorBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAABAAAAAIACAYAAAAczR65AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsQAAA7EAZUrDhsAAAyeSURBVHhe7dixAYAwDMCwlP9/hg5cEUuLf/B5rwEAAABWe/4CAAAAixkAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAECAAQAAAAABBgAAAAAEGAAAAAAQYAAAAABAgAEAAAAAAQYAAAAABBgAAAAAEGAAAAAAQIABAAAAAAEGAAAAAAQYAAAAABBgAAAAAMB6Mx8rwwf8c6+fWwAAAABJRU5ErkJggg==';
        text = text.replace("$firma_director$", firmaDirectorBase64);
    
        this.verPlantilla = text;
      }
    }

}