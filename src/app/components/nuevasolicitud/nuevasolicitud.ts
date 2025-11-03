import { Component, Input, OnInit, Output, EventEmitter } from '@angular/core';
import { FormsModule } from "@angular/forms";
import { EAlogin } from '../../services/ealogin';
import { CommonModule } from '@angular/common';
import { HtmlSanitizerPipe } from "../../pipes/html-pipe";
import { MomentFormatPipe } from '../../moment-format.pipe';
import moment from 'moment';
import "moment/locale/es";
import Swal from 'sweetalert2'
import jsPDF  from 'jspdf';

import * as pdfjsLib from 'pdfjs-dist';
//pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/pdf.worker.min.js';
pdfjsLib.GlobalWorkerOptions.workerSrc = "../../node_modules/pdfjs-dist/build/pdf.worker.mjs";
import 'pdfjs-dist/build/pdf.worker';
//pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.js`;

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
  diaSelecionadoInput: any = '';
  diasSolicitados = "";
  arrayDiasSolicitados:any [] = [];

  hoy = "";

  firmaCargadaManual = false;
  firmaUsuario: string | ArrayBuffer | null = null;
  nombreFirma = "";
  nombreUsuSoli = "";
  apellidosUsuSoli = "";
  puestoUsuSoli = "";

  comprobanteArchivo: File | null = null;
  comprobanteContenido: string | ArrayBuffer | null = null;
  nombreComprobante = "";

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
      var envio: any = await this.server.nuevaSolicitud(this.motivo, this.diasSolicitados, this.contDiasSolicitados, 
        this.idUsuario, this.idTipoSolicitud[0], this.firmaUsuario);
      this.vacacionesActualizadas.emit(this.contDiasSolicitados);
      this.cerrarVistaPrevia();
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
        icon: "success",
        color: '#fff',
        showConfirmButton: true,
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        showClass: {
          popup: `animate__animated animate__shakeX`
        },
        hideClass: {
          popup: `animate__animated animate__bounceOut`
        }
     });
    } else if (this.idTipoSolicitud[0] == 2) {
      Swal.fire({
        title: `¿Confirmas tu solicitud de Ausencia?`,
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
          this.cerrarVistaPrevia();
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
            title: "Solicitud de Ausencia registrada",
            text: `Tu ausencia de ${this.contDiasSolicitados} ${this.contDiasSolicitados === 1 ? 'día' : 'días'} ha sido enviada.`,
            icon: "success",
            color: '#fff',
            showConfirmButton: true,
            confirmButtonColor: '#A1C63A',
            background: '#041620',
            showClass: {
              popup: `animate__animated animate__shakeX`
            },
            hideClass: {
              popup: `animate__animated animate__bounceOut`
            }
          });
        }
      });
    } else {
      var envio: any = await this.server.nuevaSolicitud(this.motivo, this.diasSolicitados, 
        this.contDiasSolicitados, this.idUsuario, this.idTipoSolicitud[0], this.firmaUsuario);
      this.cerrarVistaPrevia();
      this.diaSelecionadoInput == "";
      this.arrayDiasSelec = [];
      this.motivo = "";
      this.idTipoSolicitud = [];
      if (this.firmaCargadaManual) {
        this.firmaUsuario = null;
        this.firmaCargadaManual = false;
        this.nombreFirma = "";
      }
      const tipo = this.idTipoSolicitud[0] == 3 ? 'Permiso Especial' : 'Emergencia';
      Swal.fire({
        title: `Solicitud de ${tipo} registrada`,
        text: `Tu solicitud de ${this.contDiasSolicitados} ${this.contDiasSolicitados === 1 ? 'día' : 'días'} ha sido enviada.`,
        icon: "success",
        showConfirmButton: true,
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        showClass: {
          popup: `animate__animated animate__shakeX`
        },
        hideClass: {
          popup: `animate__animated animate__bounceOut`
        }
      });
    }
  }

  agregaDia(){
    this.verificarDiaSeleccionado();
    const diaSemana = new Date(this.diaSelecionadoInput).getDay();
    if (this.diaSelecionadoInput === this.hoy) {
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
      this.diaSelecionadoInput = null;
      setTimeout(() => {
        const input = document.getElementById('dias') as HTMLInputElement;
        if (input) input.value = '';
      }, 0);
      return;
    } else if(this.arrayDiasSelec.includes(this.diaSelecionadoInput)){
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
      this.diaSelecionadoInput = null;
      setTimeout(() => {
        const input = document.getElementById('dias') as HTMLInputElement;
        if (input) input.value = '';
      }, 0);
      return;
    }else if(this.arrayDiasSolicitados.includes(this.diaSelecionadoInput)){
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
      this.diaSelecionadoInput = null;
      setTimeout(() => {
        const input = document.getElementById('dias') as HTMLInputElement;
        if (input) input.value = '';
      }, 0);
      return;
    } else if(diaSemana === 5 || diaSemana === 6){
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
      this.diaSelecionadoInput = null;
      setTimeout(() => {
        const input = document.getElementById('dias') as HTMLInputElement;
        if (input) input.value = '';
      }, 0);
      return;
    }
    else{
      if (this.arrayDiasSelec.length >= this.diasDiponibles) {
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
        this.diaSelecionadoInput = null;
        setTimeout(() => {
          const input = document.getElementById('dias') as HTMLInputElement;
          if (input) input.value = '';
        }, 0);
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
            popup: `animate__animated animate__bounceOut`,
          },
        });
        this.diaSelecionadoInput = null;
        setTimeout(() => {
          const input = document.getElementById('dias') as HTMLInputElement;
          if (input) input.value = '';
        }, 0);
        return;
      } else {
        this.arrayDiasSelec.push(this.diaSelecionadoInput);
        this.arrayDiasSelec.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
        this.diaSelecionadoInput = null;
        setTimeout(() => {
          const input = document.getElementById('dias') as HTMLInputElement;
          if (input) input.value = '';
        }, 0);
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

  async cargarComprobante(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.comprobanteArchivo = input.files[0];
      this.nombreComprobante = this.comprobanteArchivo.name;

      if (this.comprobanteArchivo.type.includes('pdf')) {
        this.comprobanteContenido = await this.convertirPdfAImagen(this.comprobanteArchivo);
      } else {
        this.comprobanteContenido = await this.convertirImagenABase64(this.comprobanteArchivo);
      }
    }
  }

  convertirImagenABase64(file: File): Promise<string | ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result!);
      reader.onerror = error => reject(error);
      reader.readAsDataURL(file);
    });
  }

  async convertirPdfAImagen(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const page = await pdf.getPage(1); // solo la primera página

    const viewport = page.getViewport({ scale: 2 }); // escala para mejor calidad
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    await page.render({ canvasContext: context, viewport, canvas: canvas }).promise;
    return canvas.toDataURL('image/png'); // base64 listo para usar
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

  cerrarVistaPrevia(): void {
    this.verPlantilla = '';
  }
  
  async FormatoVortex() {
    if (this.arrayDiasSelec.length < 1) {
        Swal.fire({
          title: 'Selecciona al menos un día en tu solicitud.',          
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
      } else if ((this.idTipoSolicitud[0] == 3 || this.idTipoSolicitud[0] == 4) && this.motivo == "") {
        const tipo = this.idTipoSolicitud[0] == 3 ? 'Permiso Especial' : 'Emergencia';
        Swal.fire({
          title: 'Motivo requerido',
          text: `Para solicitudes tipo ${tipo}, el motivo es obligatorio.`,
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
      } else if (this.firmaUsuario == null) {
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
        let text = await (await fetch("http://localhost:4200/Vortex.html")).text();  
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

        let segundaHoja = '';

        if (this.comprobanteContenido && this.comprobanteArchivo) {
          const tipo = this.comprobanteArchivo.type;

          segundaHoja += `<div style="width:816px; height:1056px; page-break-before: always; border:1px solid #ccc; display:flex; 
          flex-direction:column; justify-content:flex-start; align-items:center; padding:40px 20px;">`;

          if (tipo.includes('image') || tipo.includes('pdf')) {
            segundaHoja += `<img src="${this.comprobanteContenido}" style="max-width:95%; max-height:95%; margin-top:2%;">`;
          }
          segundaHoja += `</div>`;
          text += segundaHoja;
        }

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