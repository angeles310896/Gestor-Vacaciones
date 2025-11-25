import { Component, Input, OnInit, Output, EventEmitter } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { DateAdapter } from '@angular/material/core';
import { DatePipe } from '@angular/common';
import { EAlogin } from '../../services/ealogin';
import { CommonModule } from '@angular/common';
import { HtmlSanitizerPipe } from '../../pipes/html-pipe';
import { MomentFormatPipe } from '../../moment-format.pipe';
import moment from 'moment';
import 'moment/locale/es';
import Swal from 'sweetalert2';

import * as pdfjsLib from 'pdfjs-dist';
pdfjsLib.GlobalWorkerOptions.workerSrc = '../../node_modules/pdfjs-dist/build/pdf.worker.mjs';
import 'pdfjs-dist/build/pdf.worker';
import { environment } from '../../environment';

@Component({
  selector: 'app-nuevasolicitud',
  imports: [
    FormsModule,
    MatCardModule,
    MatDatepickerModule,
    MatNativeDateModule,
    CommonModule,
    HtmlSanitizerPipe,
  ],
  templateUrl: './nuevasolicitud.html',
  styleUrl: './nuevasolicitud.scss',
  providers: [DatePipe],
})
export class Nuevasolicitud implements OnInit {
  constructor(
    private server: EAlogin,
    private datePipe: DatePipe,
    private dateAdapter: DateAdapter<any>
  ) {}

  @Input() arrayUsuarioSoli: any[] = [];
  @Input() idUsuario = 0;
  @Input() diasDiponibles = 0;
  @Input() firmaPerfil: string | ArrayBuffer | null = null;

  //idTipoSolicitud = [];
  idTipoSolicitud = 0;
  tiposSolicitud: any[] = [];
  motivo = '';

  contDiasSolicitados = 0;

  moment = moment;
  arrayDiasSelec: any[] = [];
  pipe = new MomentFormatPipe();

  diasSolicitados = '';
  arrayDiasSolicitados: any[] = [];

  fechaActual!: Date;
  minFechaVaca!: Date;
  minFecha!: Date;
  maxFecha!: Date;
  arrayDiasFestivos: any[] = [];

  firmaCargadaManual = false;
  firmaUsuario: string | ArrayBuffer | null = null;
  nombreFirma = '';
  nombreUsuSoli = '';
  apellidosUsuSoli = '';
  puestoUsuSoli = '';
  tiempoLaborandoSoli = 0;

  comprobanteArchivo: File | null = null;
  comprobanteContenido: string | ArrayBuffer | null = null;
  nombreComprobante = '';

  verPlantilla: string = '';

  Vortex: string = '';

  @Output() vacacionesActualizadas = new EventEmitter<number>();

  async ngOnInit() {
    this.dateAdapter.setLocale('es-mx');
    const fechaBack = new Date(this.arrayUsuarioSoli[0]?.fecha_actual + 'T00:00:00');
    this.fechaActual = fechaBack;
    this.minFechaVaca = new Date(fechaBack);
    this.minFecha = new Date(fechaBack);
    this.maxFecha = new Date(fechaBack);

    this.minFechaVaca.setDate(this.minFechaVaca.getDate() + 1);
    this.minFecha.setDate(this.minFecha.getDate() - 7);
    this.maxFecha.setFullYear(this.maxFecha.getFullYear() + 1);
    this.cargarTiposSolicitud();
    this.cargarFestivos();
    this.firmaUsuario = this.firmaPerfil;
    this.firmaCargadaManual = false;
    this.nombreUsuSoli = this.arrayUsuarioSoli[0]?.nombre;
    this.apellidosUsuSoli = this.arrayUsuarioSoli[0]?.apellidos;
    this.puestoUsuSoli = this.arrayUsuarioSoli[0]?.puesto;
    this.tiempoLaborandoSoli = parseInt(
      this.arrayUsuarioSoli[0]?.tiempo_laborado.match(/(\d+)\s*años/)?.[1] || '0'
    );
    this.verificarDiaSeleccionado();
    console.log(this.arrayUsuarioSoli);
    console.log(this.arrayUsuarioSoli);
  }

  async cargarTiposSolicitud() {
    let resp: any = await this.server.cargaTipoSoli();
    this.tiposSolicitud = resp;
  }

  get fechaMinima(): Date {
    return this.idTipoSolicitud == 1 ? this.minFechaVaca : this.minFecha;
  }

  agregaDia(fecha: Date) {
    this.verificarDiaSeleccionado();

    const diaSemana = fecha.getDay();
    const fechaFormateada = this.datePipe.transform(fecha, 'yyyy-MM-dd');
    //const hoy = new Date();
    //hoy.setHours(0, 0, 0, 0);

    const mostrarAlerta = (titulo: string, texto?: string) => {
      Swal.fire({
        title: titulo,
        text: texto || '',
        icon: 'warning',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        showConfirmButton: true,
        showClass: {
          popup: `animate__animated animate__shakeX`,
        },
        hideClass: {
          popup: `animate__animated animate__bounceOut`,
        },
      });
    };

    if (this.idTipoSolicitud == 0) {
      mostrarAlerta('Debes seleccionar el tipo de solicitud para continuar');
      return;
    }

    /* if (hoy.getTime() !== this.fechaActual.getTime()) {
      mostrarAlerta(
        'Detectamos que la fecha de tu dispositivo está desconfigurada. Ajusta tu reloj para continuar.'
      );
      return;
    } */

    if (fecha <= this.fechaActual && this.idTipoSolicitud == 1) {
      mostrarAlerta('No puedes seleccionar una fecha anterior o igual al día de hoy.');
      return;
    }

    if (fecha < this.minFecha && this.idTipoSolicitud != 1) {
      mostrarAlerta('No puedes seleccionar una fecha anterior a hace 7 días.');
      return;
    }

    if (this.arrayDiasSelec.includes(fechaFormateada)) {
      mostrarAlerta('Esta fecha ya está registrada en la solicitud actual.');
      return;
    }

    if (this.arrayDiasSolicitados.includes(fechaFormateada)) {
      mostrarAlerta('Esta fecha ya está registrada en una solicitud anterior.');
      return;
    }

    if (this.arrayDiasFestivos.includes(fechaFormateada)) {
      mostrarAlerta(
        'Este día es un feriado oficial.',
        'No es posible seleccionarlo para una solicitud.'
      );
      return;
    }

    if (diaSemana === 0) {
      mostrarAlerta('No se permite el día domingo en la solicitud.');
      return;
    }

    if (diaSemana === 6) {
      mostrarAlerta('No se permite el día sábado en la solicitud.');
      return;
    }

    if (this.idTipoSolicitud == 1 && this.tiempoLaborandoSoli == 0) {
      mostrarAlerta(
        '¡Recién salido del horno!.',
        'Todavía no tienes días disponibles. Pero ánimo, cada jornada te acerca a tu primer merecido descanso.'
      );
    } else if (this.idTipoSolicitud == 1 && this.arrayDiasSelec.length >= this.diasDiponibles) {
      mostrarAlerta(
        'Has alcanzado el límite de días disponibles para solicitar vacaciones',
        `Solo tienes ${this.diasDiponibles} día(s) disponible(s) y ya los has seleccionado.`
      );
      return;
    }

    if (this.arrayDiasSelec.length === 12) {
      mostrarAlerta('El máximo permitido es de 12 días por solicitud.');
      return;
    }

    this.arrayDiasSelec.push(fechaFormateada);
    this.arrayDiasSelec.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

    const dias = this.arrayDiasSelec.join(', ');
    console.log(dias);
    const diasAgrupados = this.pipe.transform(dias, 'DAYS');

    if (this.idTipoSolicitud == 1) {
      const reincorporaciones = this.calcularReincorporaciones();

      if (reincorporaciones.length == 1) {
        this.motivo = `Por este medio solicito vacaciones en la fecha: ${diasAgrupados}. Reincorporándome nuevamente el día ${reincorporaciones}.`;
      } else {
        this.motivo = `Por este medio solicito vacaciones en las fechas: ${diasAgrupados}. Reincorporándome nuevamente los dias: ${reincorporaciones.join(
          ', '
        )}.`;
      }
    } else if (this.idTipoSolicitud == 2) {
      if (this.arrayDiasSelec.length == 1) {
        this.motivo = `Por este medio informo que tuve una ausencia el día ${diasAgrupados}, siendo consciente y aceptando que dicho día será descontado conforme a las políticas establecidas.`;
      } else {
        this.motivo = `Por este medio informo que tuve ausencias los días ${diasAgrupados}, siendo consciente y aceptando que dichos días será descontados conforme a las políticas establecidas.`;
      }
    } else {
      this.motivo = '';
    }
  }

  quitarDia(i: number) {
    this.arrayDiasSelec.splice(i, 1);

    const dias = this.arrayDiasSelec.join(', ');
    const diasAgrupados = this.pipe.transform(dias, 'DAYS');

    if (this.idTipoSolicitud == 1 && this.arrayDiasSelec.length > 0) {
      const reincorporaciones = this.calcularReincorporaciones();

      if (reincorporaciones.length == 1) {
        this.motivo = `Por este medio solicito vacaciones en la fecha: ${diasAgrupados}. Reincorporándome nuevamente el día ${reincorporaciones}.`;
      } else {
        this.motivo = `Por este medio solicito vacaciones en las fechas: ${diasAgrupados}. Reincorporándome nuevamente los dias: ${reincorporaciones.join(
          ', '
        )}.`;
      }
    } else if (this.idTipoSolicitud == 2 && this.arrayDiasSelec.length > 0) {
      if (this.arrayDiasSelec.length == 1) {
        this.motivo = `Por este medio informo que tuve una ausencia el día ${diasAgrupados}, siendo consciente y aceptando que dicho día será descontado conforme a las políticas establecidas.`;
      } else {
        this.motivo = `Por este medio informo que tuve ausencias los días ${diasAgrupados}, siendo consciente y aceptando que dichos días será descontados conforme a las políticas establecidas.`;
      }
    } else {
      this.motivo = '';
    }
  }

  onTipoSolicitudChange(nuevoTipo: number) {
    const dias = this.arrayDiasSelec.join(', ');
    const diasAgrupados = this.pipe.transform(dias, 'DAYS');

    if (nuevoTipo == 1 && this.arrayDiasSelec.length > 0) {
      const reincorporaciones = this.calcularReincorporaciones();
      if (reincorporaciones.length == 1) {
        this.motivo = `Por este medio solicito vacaciones en la fecha: ${diasAgrupados}. Reincorporándome nuevamente el día ${reincorporaciones}.`;
      } else {
        this.motivo = `Por este medio solicito vacaciones en las fechas: ${diasAgrupados}. 
        Reincorporándome nuevamente los dias: ${reincorporaciones.join(', ')}.`;
      }
    } else if (nuevoTipo == 2 && this.arrayDiasSelec.length > 0) {
      if (this.arrayDiasSelec.length == 1) {
        this.motivo = `Por este medio informo que tuve una ausencia el día ${diasAgrupados}, siendo consciente y aceptando que dicho día será descontado conforme a las políticas establecidas.`;
      } else {
        this.motivo = `Por este medio informo que tuve ausencias los días ${diasAgrupados}, siendo consciente y aceptando que dichos días será descontados conforme a las políticas establecidas.`;
      }
    } else {
      this.motivo = '';
    }
  }

  calcularReincorporaciones(): string[] {
    if (this.arrayDiasSelec.length === 0) return [];

    const fechasOrdenadas = this.arrayDiasSelec
      .map((f) => new Date(f + 'T00:00:00'))
      .sort((a, b) => a.getTime() - b.getTime());

    const bloques: Date[][] = [];
    let bloqueActual: Date[] = [fechasOrdenadas[0]];

    for (let i = 1; i < fechasOrdenadas.length; i++) {
      const anterior = fechasOrdenadas[i - 1];
      const actual = fechasOrdenadas[i];
      const diffDias = (actual.getTime() - anterior.getTime()) / (1000 * 60 * 60 * 24);

      if (diffDias === 1) {
        // consecutivo → mismo bloque
        bloqueActual.push(actual);
      } else {
        let esBloqueContinuo = true;
        for (let d = 1; d < diffDias; d++) {
          const intermedio = new Date(anterior);
          intermedio.setDate(intermedio.getDate() + d);
          const intermedioStr = moment(intermedio).format('YYYY-MM-DD');

          const esFeriado = this.arrayDiasFestivos.includes(intermedioStr);
          const esFinDeSemana = intermedio.getDay() === 0 || intermedio.getDay() === 6;

          // 🚨 CORTE: si el intermedio es día hábil y no está seleccionado
          if (!esFeriado && !esFinDeSemana && !this.arrayDiasSelec.includes(intermedioStr)) {
            esBloqueContinuo = false;
            break;
          }
        }

        if (esBloqueContinuo) {
          bloqueActual.push(actual);
        } else {
          bloques.push(bloqueActual);
          bloqueActual = [actual];
        }
      }
    }
    bloques.push(bloqueActual);

    // calcular reincorporación por bloque
    const reincorporaciones = bloques.map((bloque) => {
      let siguiente = new Date(bloque[bloque.length - 1]);
      siguiente.setDate(siguiente.getDate() + 1);

      while (
        siguiente.getDay() === 0 || // domingo
        siguiente.getDay() === 6 || // sábado
        this.arrayDiasFestivos.includes(moment(siguiente).format('YYYY-MM-DD'))
      ) {
        siguiente.setDate(siguiente.getDate() + 1);
      }

      return moment(siguiente).format('LL');
    });

    return reincorporaciones;
  }

  async enviarSolicitud() {
    // Calcular los días solicitados
    this.contDiasSolicitados = this.arrayDiasSelec.length;
    this.diasSolicitados = this.arrayDiasSelec.join();

    const mostrarAlerta = ({
      titulo,
      texto = '',
      icono = 'warning',
      textoConfirmacion = 'Aceptar',
      colorConfirmacion = '#A1C63A',
    }: {
      titulo: string;
      texto?: string;
      icono?: 'success' | 'warning' | 'error' | 'info';
      textoConfirmacion?: string;
      colorConfirmacion?: string;
    }) => {
      Swal.fire({
        title: titulo,
        text: texto,
        icon: icono,
        color: '#fff',
        background: '#041620',
        confirmButtonColor: colorConfirmacion,
        confirmButtonText: textoConfirmacion,
        showConfirmButton: true,
        showClass: { popup: 'animate__animated animate__shakeX' },
        hideClass: { popup: 'animate__animated animate__bounceOut' },
      });
    };

    const resetFormulario = () => {
      this.cerrarVistaPrevia();
      this.arrayDiasSelec = [];
      this.motivo = '';
      this.idTipoSolicitud = 0;
      if (this.firmaCargadaManual) {
        this.firmaUsuario = null;
        this.firmaCargadaManual = false;
        this.nombreFirma = '';
      }
    };

    if (this.idTipoSolicitud == 1) {
      var envio: any = await this.server.nuevaSolicitud(
        this.motivo,
        this.diasSolicitados,
        this.contDiasSolicitados,
        this.idUsuario,
        this.idTipoSolicitud,
        this.firmaUsuario
      );
      this.vacacionesActualizadas.emit(this.contDiasSolicitados);

      resetFormulario();

      mostrarAlerta({
        titulo: 'Solicitud registrada".',
        texto: `Tu solicitud de ${this.contDiasSolicitados} ${
          this.contDiasSolicitados === 1 ? 'día' : 'días'
        } ha sido enviada.`,
        icono: 'success',
      });
    } else if (this.idTipoSolicitud == 2) {
      var envio: any = await this.server.nuevaSolicitud(
        this.motivo,
        this.diasSolicitados,
        this.contDiasSolicitados,
        this.idUsuario,
        this.idTipoSolicitud,
        this.firmaUsuario
      );

      resetFormulario();

      mostrarAlerta({
        titulo: 'Ausencia registrada".',
        texto: `Tu ausencia de ${this.contDiasSolicitados} ${
          this.contDiasSolicitados === 1 ? 'día' : 'días'
        } ha sido enviada.`,
        icono: 'success',
      });
    } else {
      var envio: any = await this.server.nuevaSolicitud(
        this.motivo,
        this.diasSolicitados,
        this.contDiasSolicitados,
        this.idUsuario,
        this.idTipoSolicitud,
        this.firmaUsuario
      );

      resetFormulario();

      const tipoSoli = this.idTipoSolicitud == 3 ? 'Permiso Especial' : 'Emergencia';

      mostrarAlerta({
        titulo: `Solicitud de ${tipoSoli} registrada`,
        texto: `Tu solicitud de ${this.contDiasSolicitados} ${
          this.contDiasSolicitados === 1 ? 'día' : 'días'
        } ha sido enviada.`,
        icono: 'success',
      });
    }
  }

  async cargarFestivos() {
    const añoActual = this.fechaActual.getFullYear();
    const añoSiguiente = añoActual + 1;

    const respuestas = await Promise.all([
      this.server.getFestivos(añoActual).toPromise(),
      this.server.getFestivos(añoSiguiente).toPromise(),
    ]);

    const [resActual, resSiguiente] = respuestas as [any[], any[]];

    const todosFestivos = [...resActual, ...resSiguiente]
      .filter((d: any) => d.fijo === '0' || d.fijo === '1')
      .map((d: any) => ({
        nombre: d.nombre,
        fecha: new Date(`${d.fecha}T00:00:00`),
        fijo: d.fijo,
      }))
      .sort((a: { fecha: Date }, b: { fecha: Date }) => a.fecha.getTime() - b.fecha.getTime());

    this.arrayDiasFestivos = todosFestivos.map((f: { fecha: Date }) =>
      moment(f.fecha).format('YYYY-MM-DD')
    );
  }

  async verificarDiaSeleccionado() {
    let resp: any = await this.server.validaDiaSolicitud(this.idUsuario);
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
      reader.onerror = (error) => reject(error);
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

  Plantilla(empresa: string) {
    const razon = empresa.toLowerCase().trim() as 'vortex' | 'ced';
    console.log(razon); //vortex
    const fecha = this.datePipe.transform(this.fechaActual, 'yyyy-MM-dd') || '';
    console.log(fecha); //2025-11-21
    const year = fecha ? moment(fecha, ['DD/MM/YYYY', 'YYYY-MM-DD']).year() : 0;
    console.log(year); //2025
    const rutas = {
      vortex: 'assets/formatos/vortex.html',
      ced: 'assets/formatos/ced.html',
      vortex2025: 'assets/formatos/v2ortex.html',
    };
    if (razon === 'vortex' && year === 2025) {
      return rutas.vortex2025;
    }
    return rutas[razon];
  }

  Formato() {
    const mostrarAlerta = (titulo: string, texto?: string) => {
      Swal.fire({
        title: titulo,
        text: texto || '',
        icon: 'warning',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        showConfirmButton: true,
        showClass: {
          popup: `animate__animated animate__shakeX`,
        },
        hideClass: {
          popup: `animate__animated animate__bounceOut`,
        },
      });
    };

    const hoyFormateado = this.datePipe.transform(this.fechaActual, 'yyyy-MM-dd');
    const minFechaFormateada = this.datePipe.transform(this.minFecha, 'yyyy-MM-dd');

    const fechasInvalidas = this.arrayDiasSelec.filter((dia) => {
      if (this.idTipoSolicitud == 1) {
        // Vacaciones: no permitir hoy ni fechas anteriores
        return dia <= hoyFormateado!;
      } else {
        // Otros tipos: no permitir fechas anteriores a minFecha
        return dia < minFechaFormateada!;
      }
    });

    if (fechasInvalidas.length > 0) {
      const fechasMoment = fechasInvalidas.map((fecha) => moment(fecha).format('LL'));
      mostrarAlerta(
        'Fechas inválidas en la solicitud.',
        `Las siguientes fechas no son válidas para este tipo de solicitud: ${fechasMoment.join(
          ', '
        )}. Eliminalas para continuar`
      );
      return;
    }

    if (this.idTipoSolicitud == 1 && this.tiempoLaborandoSoli == 0) {
      mostrarAlerta(
        '¡No te quieras pasar de listo!.',
        'Elige otro tipo de solicitud para continuar.'
      );
      return;
    }

    if (this.idTipoSolicitud == 0) {
      mostrarAlerta('Selecciona el tipo de solicitud.');
      return;
    }

    if (this.arrayDiasSelec.length < 1) {
      mostrarAlerta('Selecciona al menos un día en tu solicitud.');
      return;
    }

    if ((this.idTipoSolicitud == 3 || this.idTipoSolicitud == 4) && this.motivo == '') {
      const tipo = this.idTipoSolicitud == 3 ? 'Permiso Especial' : 'Emergencia';
      mostrarAlerta(
        'Descripción requerida.',
        `Para solicitudes tipo ${tipo}, la descripción es obligatoria.`
      );
      return;
    }

    if (this.firmaUsuario == null) {
      mostrarAlerta('Carga tu firma.');
      return;
    }

    const rutaPlantilla = this.Plantilla(this.arrayUsuarioSoli[0]?.empresa);
    fetch(rutaPlantilla)
      .then((resp) => resp.text())
      .then((html) => {
        const pipe = new MomentFormatPipe();
        const nombreCompleto = `${this.nombreUsuSoli || ''} ${this.apellidosUsuSoli || ''}`.trim();
        const fechaFormateada = pipe.transform(this.fechaActual, 'LL');
        const dias = this.arrayDiasSelec.join(', ');

        const diasFormateados = pipe.transform(dias, 'DAYS');
        html = html.replace(/\$nombre\$/g, nombreCompleto);
        //html = html.replace(/\$apellidos\$/g, h.apellidos || '');
        html = html.replace(/\$puesto\$/g, this.puestoUsuSoli);
        html = html.replace(/\$fecha\$/g, fechaFormateada);
        html = html.replace(/\$dias\$/g, diasFormateados);
        html = html.replace(/\$descripcion\$/g, this.motivo || '');
        const firmaEmpleado = this.firmaUsuario
          ? `<img src="${this.firmaUsuario}" width="90">`
          : '';
        html = html.replace(/\$firma\$/g, firmaEmpleado);
        const firmaReal = 'data:image/png;base64,iVBORw0';
        let firmaDirectorHtml = '';
        const autorizado =
          (this.arrayUsuarioSoli[0]?.proceso || '').toString().includes('Aprobada') ||
          (this.arrayUsuarioSoli[0]?.proceso || '').toString().includes('Autorizada');
        if (autorizado) {
          firmaDirectorHtml = `<img src="${firmaReal}" width="90">`;
        }
        html = html.replace(/\$firma_director\$/g, firmaDirectorHtml);
        //const diasCorrespondientes = h.dias_correspondientes || 0;
        //const diasTomados = h.dias_tomados || 0;
        //const diasDisfrutar = h.contador_dias || h.dias_solicitados || 0;
        //const diasPendientes = h.dias_pendientes || 0;

        const diasCorrespondientes = 0;
        const diasTomados = 0;
        const diasDisfrutar = 0;
        const diasPendientes = 0;

        html = html.replace(/\$dias_correspondientes\$/g, diasCorrespondientes.toString());
        html = html.replace(/\$dias_tomados\$/g, diasTomados.toString());
        html = html.replace(/\$dias_disfrutar\$/g, diasDisfrutar.toString());
        html = html.replace(/\$dias_pendientes\$/g, diasPendientes.toString());

        const motivos: any = {
          1: 'Vacaciones',
          2: 'Ausentismo',
          3: 'Permisos Especiales',
          4: 'Emergencia',
          5: 'Otros',
        };

        const motivoSel = motivos[this.idTipoSolicitud] || 'Otros';
        console.log();
        console.log(motivoSel);

        html = html.replace(
          /<input type="radio"[^>]*> Vacaciones/,
          `<input type="radio" disabled ${motivoSel === 'Vacaciones' ? 'checked' : ''}> Vacaciones`
        );

        html = html.replace(
          /<input type="radio"[^>]*> Ausentismo/,
          `<input type="radio" disabled ${motivoSel === 'Ausentismo' ? 'checked' : ''}> Ausentismo`
        );

        html = html.replace(
          /<input type="radio"[^>]*> Permisos Especiales/,
          `<input type="radio" disabled ${
            motivoSel === 'Permisos Especiales' ? 'checked' : ''
          }> Permisos Especiales`
        );

        html = html.replace(
          /<input type="radio"[^>]*> Emergencia/,
          `<input type="radio" disabled ${motivoSel === 'Emergencia' ? 'checked' : ''}> Emergencia`
        );

        html = html.replace(
          /<input type="radio"[^>]*>Otros:/,
          `<input type="radio" disabled ${motivoSel === 'Otros' ? 'checked' : ''}> Otros:`
        );

        this.verPlantilla = html;
        //this.Vortex = html;
      });
  }

  /* async FormatoVortex() {
    const mostrarAlerta = (titulo: string, texto?: string) => {
      Swal.fire({
        title: titulo,
        text: texto || '',
        icon: 'warning',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        showConfirmButton: true,
        showClass: {
          popup: `animate__animated animate__shakeX`,
        },
        hideClass: {
          popup: `animate__animated animate__bounceOut`,
        },
      });
    };

    const hoyFormateado = this.datePipe.transform(this.fechaActual, 'yyyy-MM-dd');
    const minFechaFormateada = this.datePipe.transform(this.minFecha, 'yyyy-MM-dd');

    const fechasInvalidas = this.arrayDiasSelec.filter((dia) => {
      if (this.idTipoSolicitud == 1) {
        // Vacaciones: no permitir hoy ni fechas anteriores
        return dia <= hoyFormateado!;
      } else {
        // Otros tipos: no permitir fechas anteriores a minFecha
        return dia < minFechaFormateada!;
      }
    });

    if (fechasInvalidas.length > 0) {
      const fechasMoment = fechasInvalidas.map((fecha) => moment(fecha).format('LL'));
      mostrarAlerta(
        'Fechas inválidas en la solicitud.',
        `Las siguientes fechas no son válidas para este tipo de solicitud: ${fechasMoment.join(
          ', '
        )}. Eliminalas para continuar`
      );
      return;
    }

    if (this.idTipoSolicitud == 1 && this.tiempoLaborandoSoli == 0) {
      mostrarAlerta(
        '¡No te quieras pasar de listo!.',
        'Elige otro tipo de solicitud para continuar.'
      );
      return;
    }

    if (this.idTipoSolicitud == 0) {
      mostrarAlerta('Selecciona el tipo de solicitud.');
      return;
    }

    if (this.arrayDiasSelec.length < 1) {
      mostrarAlerta('Selecciona al menos un día en tu solicitud.');
      return;
    }

    if ((this.idTipoSolicitud == 3 || this.idTipoSolicitud == 4) && this.motivo == '') {
      const tipo = this.idTipoSolicitud == 3 ? 'Permiso Especial' : 'Emergencia';
      mostrarAlerta(
        'Descripción requerida.',
        `Para solicitudes tipo ${tipo}, la descripción es obligatoria.`
      );
      return;
    }

    if (this.firmaUsuario == null) {
      mostrarAlerta('Carga tu firma.');
      return;
    }

    let text = await (await fetch(`${environment.server}Vortex.html`)).text();
    const nombre = `${this.nombreUsuSoli} ${this.apellidosUsuSoli}`;
    const puesto = `${this.puestoUsuSoli}`;
    const fecha_solicitud = this.pipe.transform(this.fechaActual, 'LL');
    const dias = this.arrayDiasSelec.join(', ');
    const diasAgrupados = this.pipe.transform(dias, 'DAYS');
    const descripcion = this.motivo || '';

    text = text.replace('$fecha$', fecha_solicitud);
    text = text.replace(/\$nombre\$/g, nombre);
    text = text.replace('$puesto$', puesto);
    text = text.replace('$dias$', diasAgrupados);
    text = text.replace('$descripcion$', descripcion);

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
      1: 'Vacaciones',
      2: 'Ausentismo',
      3: 'Permisos Especiales',
      4: 'Emergencia',
      5: 'Otros',
    };

    const motivoSeleccionado = motivos[this.idTipoSolicitud] || 'Otros';
    text = text.replace(
      /<input type="radio"[^>]*> Vacaciones/,
      `<input type="radio" disabled ${
        motivoSeleccionado === 'Vacaciones' ? 'checked' : ''
      }> Vacaciones`
    );
    text = text.replace(
      /<input type="radio"[^>]*> Ausentismo/,
      `<input type="radio" disabled ${
        motivoSeleccionado === 'Ausentismo' ? 'checked' : ''
      }> Ausentismo`
    );
    text = text.replace(
      /<input type="radio"[^>]*> Permisos Especiales/,
      `<input type="radio" disabled ${
        motivoSeleccionado === 'Permisos Especiales' ? 'checked' : ''
      }> Permisos Especiales`
    );
    text = text.replace(
      /<input type="radio"[^>]*> Emergencia/,
      `<input type="radio" disabled ${
        motivoSeleccionado === 'Emergencia' ? 'checked' : ''
      }> Emergencia`
    );
    text = text.replace(
      /<input type="radio"[^>]*>Otros:/,
      `<input type="radio" disabled ${motivoSeleccionado === 'Otros' ? 'checked' : ''}>Otros:`
    );

    let firmaHtml = '';
    if (this.firmaUsuario) {
      firmaHtml = `<img src="${this.firmaUsuario}" width="100">`;
    }
    text = text.replace('$firma$', firmaHtml);

    const firmaDirectorBase64 = '';
    text = text.replace('$firma_director$', firmaDirectorBase64);
    this.verPlantilla = text;
  } */
}
