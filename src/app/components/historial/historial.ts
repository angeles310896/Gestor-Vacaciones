import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, HostListener } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { amservicio } from '../../services/amservicio';
import { HtmlSanitizerPipe } from '../../pipes/html-pipe';
import { MomentFormatPipe } from '../../moment-format.pipe';
import moment from 'moment';
import 'moment/locale/es';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { saveAs } from 'file-saver';
import Swal from 'sweetalert2';
import DataTable from 'datatables.net';
moment.locale('es');
@Component({
  selector: 'app-historial',
  imports: [CommonModule, FormsModule, HtmlSanitizerPipe, MomentFormatPipe],
  templateUrl: './historial.html',
  styleUrl: './historial.scss',
})
export class Historial implements OnInit {
  @Input() usuario: any;
  historialUsuario: any[] = [];
  mensajeHistorial: string = '';
  Vortex: string = '';
  dataTable: any = null;

  eventoPadre: any = null;

  @Input('vacasCed') vacasCed = {};

  constructor(private server: amservicio) {}

  ngOnInit(): void {
    console.log(this.vacasCed);
    if (this.usuario && this.usuario.id_usuario) {
      this.cargarHistorial(this.usuario.id_usuario);
    }
  }
  async cargarHistorial(idUsuario: number) {
    try {
      const resp: any = await this.server.obtenerHistorial(idUsuario);
      this.historialUsuario = Array.isArray(resp)
        ? resp
            .filter((s) => s.id_solicitud)
            .map((solicitud) => ({
              ...solicitud,
              dias_solicitados: solicitud.dias_solicitados || '',
            }))
        : [];
      if (this.historialUsuario.length === 0) {
        this.mensajeHistorial = 'No tienes solicitudes registradas.';
        const tablaWrapper = document.querySelector('#tablaHistorial_wrapper');
        if (tablaWrapper) tablaWrapper.remove();
        if (this.dataTable) {
          this.dataTable.destroy(true);
          this.dataTable = null;
        }
        return;
      }
      this.mensajeHistorial = '';
      setTimeout(() => {
        const tabla = document.querySelector('#tablaHistorial') as HTMLTableElement;
        if (tabla && !this.dataTable) {
          this.dataTable = new DataTable(tabla, {
            searching: true,
            paging: true,
            info: true,
            destroy: true,
            order: [[0, 'desc']],
          });
        }
      }, 0);
    } catch (error) {
      console.error(error);
      this.mensajeHistorial = 'Error al cargar el historial.';
    }
  }
  closeModal(): void {
    this.Vortex = '';
  }
  @HostListener('document:keydown.escape', ['$event'])
  onEscKey(event: Event) {
    if ((event as KeyboardEvent).key === 'Escape') {
      this.Vortex = '';
    }
  }
  Plantilla(empresa: string, h: any): string {
    const razon = empresa.toLowerCase().trim() as 'vortex' | 'ced';
    const fecha = h.fecha_solicitud_raw || h.fecha_solicitud || '';
    const year = fecha ? moment(fecha, ['DD/MM/YYYY', 'YYYY-MM-DD']).year() : 0;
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
  Formato(h: any) {
    const rutaPlantilla = this.Plantilla(this.usuario.empresa, h);
    fetch(rutaPlantilla)
      .then((resp) => resp.text())
      .then((html) => {
        const pipe = new MomentFormatPipe();
        const nombreCompleto = `${h.nombre || ''} ${h.apellidos || ''}`.trim();
        const puesto = h.puesto || '';
        const fechaFormateada = pipe.transform(h.fecha_solicitud, 'LL');
        const diasFormateados = pipe.transform(h.dias_solicitados, 'DAYS');
        html = html.replace(/\$nombre\$/g, nombreCompleto);
        html = html.replace(/\$apellidos\$/g, h.apellidos || '');
        html = html.replace(/\$puesto\$/g, puesto);
        html = html.replace(/\$fecha\$/g, fechaFormateada);
        html = html.replace(/\$dias\$/g, diasFormateados);
        html = html.replace(/\$descripcion\$/g, h.motivo || '');
        const firmaEmpleado = h.firma ? `<img src="${h.firma}" width="90">` : '';
        html = html.replace(/\$firma\$/g, firmaEmpleado);
        const firmaReal = 'data:image/png;base64,iVBORw0';
        let firmaDirectorHtml = '';
        const autorizado =
          (h.proceso || '').toString().includes('Aprobada') ||
          (h.proceso || '').toString().includes('Autorizada');
        if (autorizado) {
          firmaDirectorHtml = `<img src="${firmaReal}" width="90">`;
        }
        html = html.replace(/\$firma_director\$/g, firmaDirectorHtml);
        const diasCorrespondientes = h.dias_correspondientes || 0;
        const diasTomados = h.dias_tomados || 0;
        const diasDisfrutar = h.contador_dias || h.dias_solicitados || 0;
        const diasPendientes = h.dias_pendientes || 0;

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

        const motivoSel = motivos[h.fk_id_tipo_solicitud] || 'Otros';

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
          `<input type="radio" disabled ${motivoSel === 'Otros' ? 'checked' : ''}>Otros:`
        );

        this.Vortex = html;
      });
  }

  async PDFvortex() {
    const original = document.querySelector('.modal-box.modal-historial .hoja') as HTMLElement;
    if (!original) return;

    const clone = original.cloneNode(true) as HTMLElement;
    clone.style.height = 'auto';
    clone.style.overflow = 'visible';
    clone.style.width = `${original.offsetWidth}px`;
    clone.style.position = 'absolute';
    clone.style.left = '-9999px';
    clone.style.top = '0';
    clone.style.background = '#fff';
    clone.style.margin = '0';
    clone.style.boxShadow = 'none';
    clone.style.borderRadius = '0';
    document.body.appendChild(clone);

    await new Promise((r) => setTimeout(r, 50));

    const canvas = await html2canvas(clone, {
      scale: 1.8,
      useCORS: true,
      backgroundColor: '#FFFFFF',
      scrollY: -window.scrollY,
      windowWidth: clone.scrollWidth,
      windowHeight: clone.scrollHeight,
    });

    document.body.removeChild(clone);

    const imgData = canvas.toDataURL('image/png');
    const imgWidthPx = canvas.width;
    const imgHeightPx = canvas.height;

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
    const pdfWidthPt = pdf.internal.pageSize.getWidth();
    const pdfHeightPt = pdf.internal.pageSize.getHeight();
    const pxToPtRatio = imgWidthPx / pdfWidthPt;
    const maxHeightPt = pdfHeightPt * 0.995;
    const imgHeightPt = imgHeightPx / pxToPtRatio;
    const finalHeightPt = Math.min(imgHeightPt, maxHeightPt);
    const scaleFactor = finalHeightPt / imgHeightPt;

    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidthPt, imgHeightPt * scaleFactor);
    const solicitud = this.historialUsuario[0];
    const pipe = new MomentFormatPipe();

    const fechaSolicitud = solicitud?.fecha_solicitud || new Date().toISOString();
    const fechaFormateada = pipe.transform(fechaSolicitud, 'YYYY-MM-DD');

    const nombreUsuario =
      (solicitud?.nombre || 'Usuario').replace(/\s+/g, '') +
      (solicitud?.apellidos || '').replace(/\s+/g, '');

    const motivos: { [key: number]: string } = {
      1: 'Vacaciones',
      2: 'Ausentismo',
      3: 'PermisosEspeciales',
      4: 'Emergencia',
      5: 'Otros',
    };
    const tipoSolicitud = motivos[solicitud?.fk_id_tipo_solicitud || 0] || 'Solicitud';

    const nombreArchivo = `${nombreUsuario}_${tipoSolicitud}_${fechaFormateada}.pdf`;

    pdf.save(nombreArchivo);
  }

  async eliminarSolicitud(solicitud: any) {
    if (!solicitud.id_solicitud) return;
    const proceso = solicitud.proceso || '';
    if (!proceso.includes('Enviada')) {
      await Swal.fire({
        title: 'No permitido',
        text: 'No puedes eliminar esta solicitud porque ya fue pre-aprobada o autorizada.',
        icon: 'warning',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
      });
      return;
    }

    const resultado = await Swal.fire({
      title: 'Confirmar eliminación',
      text: '¿Seguro que deseas eliminar esta solicitud?',
      icon: 'warning',
      showCancelButton: true,
      color: '#fff',
      confirmButtonColor: '#A1C63A',
      background: '#041620',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      showClass: {
        popup: `animate__animated animate__shakeX`,
      },
      hideClass: {
        popup: `animate__animated animate__bounceOut`,
      },
    });
    if (!resultado.isConfirmed) return;

    try {
      const formData = new FormData();
      formData.append('eliminarSolicitud', '1');
      formData.append('id_solicitud', solicitud.id_solicitud);
      formData.append('id_usuario', this.usuario.id_usuario);

      const resp: any = await this.server.eliminarSolicitud(formData);

      if (resp[0]?.RESPONSE === '1') {
        await Swal.fire({
          title: 'Éxito',
          text: resp[0].MESSAGE,
          icon: 'success',
          color: '#fff',
          confirmButtonColor: '#A1C63A',
          background: '#041620',
          timer: 1500,
          showConfirmButton: false,
        });
        this.cargarHistorial(this.usuario.id_usuario);
      } else {
        await Swal.fire({
          title: 'Error',
          text: resp[0]?.MESSAGE || 'Error al eliminar la solicitud',
          icon: 'error',
          color: '#fff',
          confirmButtonColor: '#A1C63A',
          background: '#041620',
        });
      }
    } catch (error) {
      console.error(error);
      await Swal.fire({
        title: 'Error',
        text: 'Error al eliminar la solicitud',
        icon: 'error',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
      });
    }
  }
}
