import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { amservicio } from '../../services/amservicio';
import Swal from 'sweetalert2';
import { MomentFormatPipe } from '../../moment-format.pipe';
import moment from 'moment';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { HtmlSanitizerPipe } from '../../pipes/html-pipe';
import DataTable from 'datatables.net';

@Component({
  selector: 'app-equipo',
  standalone: true,
  imports: [FormsModule, CommonModule, MomentFormatPipe, HtmlSanitizerPipe],
  templateUrl: './equipo.html',
  styleUrl: './equipo.scss',
})
export class Equipo implements OnInit {
  Formulario = false;
  tipos: any[] = [];
  areas: any[] = [];
  usuario: any = {
    nombre: '',
    apellidos: '',
    fecha_nacimiento: '',
    fecha_ingreso: '',
    correo: '',
    contrasena: '',
    fk_id_tipo_usuario: '',
    fk_id_area: '',
    fk_id_puesto: '',
  };
  hoy = '';
  minFecha = '';
  maxFecha = '';
  usuarioActual: any = null;
  jerarquia: any[] = [];
  areasAgrupadas: any[] = [];
  usuarioSeleccionado: any = null;
  historialUsuario: any[] = [];
  solicitudesPendientes: any[] = [];
  loadingHistorial: boolean = false;
  mensajeHistorial: string = '';
  mensajePendientes: string = '';
  dataTableHistorial: any = null;
  dataTablePendientes: any = null;
  observacionesForm = false;
  observacionesModalTexto: string = '';
  solicitudSeleccionada: any = null;
  accionSeleccionada: 'aprobar' | 'rechazar' = 'aprobar';
  Vortex: string = '';
  VortexForm = false;

  constructor(private server: amservicio) {}
  async ngOnInit() {
    this.hoy = new Date().toISOString().split('T')[0]; // formato YYYY-MM-DD
    this.minFecha = moment().subtract(80, 'years').format('YYYY-MM-DD');
    this.maxFecha = moment().subtract(16, 'years').format('YYYY-MM-DD');
    this.usuarioActual = this.server.getUsuarioActual();
    this.tipos = ((await this.server.getTipoUsuario()) as any[]) || [];
    this.areas = ((await this.server.getAreas()) as any[]) || [];
    if (this.usuarioActual) {
      const jerarquia =
        ((await this.server.getJerarquia(
          Number(this.usuarioActual.id_usuario),
          this.usuarioActual.fk_id_tipo_usuario
        )) as any[]) || [];
      this.jerarquia = jerarquia;
      this.areasAgrupadas = this.agruparPorArea(jerarquia);
      if (
        this.usuarioActual.fk_id_tipo_usuario == 2 ||
        this.usuarioActual.fk_id_tipo_usuario == 3
      ) {
        await this.cargarSolicitudesPendientes();
      }
    } else {
      this.areasAgrupadas = [];
    }
  }
  async cargarSolicitudesPendientes() {
    if (!this.usuarioActual) return;

    const wrapper = document.querySelector('#tablaPendientes_wrapper');
    if (wrapper) wrapper.remove();
    if (this.dataTablePendientes) {
      try {
        this.dataTablePendientes.destroy(true);
      } catch (e) {}
      this.dataTablePendientes = null;
    }

    // Reset mensajes / estado
    this.mensajePendientes = '';
    this.solicitudesPendientes = [];
    try {
      const resp: any = await this.server.getSolicitudesPendientes(
        this.usuarioActual.id_usuario,
        this.usuarioActual.fk_id_tipo_usuario
      );

      this.solicitudesPendientes = Array.isArray(resp) ? resp.filter((s) => s.id_solicitud) : [];

      if (this.solicitudesPendientes.length === 0) {
        this.mensajePendientes = 'No hay solicitudes pendientes para revisar';
        return;
      }

      // si hay registros, limpiar mensaje
      this.mensajePendientes = '';

      setTimeout(() => {
        const tabla = document.querySelector('#tablaPendientes') as HTMLTableElement;
        if (tabla) {
          // guarda la instancia para luego destruirla
          this.dataTablePendientes = new DataTable(tabla, {
            searching: true,
            paging: true,
            info: true,
            destroy: true,
          });
        }
      }, 0);
    } catch (error) {
      console.error('Error al cargar pendientes:', error);
      this.mensajePendientes = 'Error al cargar solicitudes pendientes.';
    }
  }

  // ================= Modal Observaciones =================
  abrirFormularioObservaciones(solicitud: any, accion: 'aprobar' | 'rechazar') {
    this.solicitudSeleccionada = solicitud;
    this.accionSeleccionada = accion;
    this.observacionesModalTexto = solicitud.observaciones || '';
    this.observacionesForm = true;
  }
  cerrarFormularioObservaciones() {
    this.observacionesForm = false;
  }
  async enviarObservaciones() {
    if (!this.solicitudSeleccionada) return;
    try {
      const id_solicitud = this.solicitudSeleccionada.id_solicitud;
      const rol = this.usuarioActual.fk_id_tipo_usuario == 2 ? 'gerente' : 'director';
      const res: any = await this.server.actualizarSolicitudConObservaciones(
        id_solicitud,
        this.accionSeleccionada,
        rol,
        this.observacionesModalTexto
      );
      Swal.fire({
        title: 'Observaciones enviadas',
        icon: 'success',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        timer: 1500,
        showConfirmButton: false,
      });
      this.observacionesForm = false;
      await this.cargarSolicitudesPendientes();
      if (res && typeof res === 'object') {
        this.solicitudSeleccionada = { ...(this.solicitudSeleccionada || {}), ...res };
      } else {
        this.solicitudSeleccionada = this.solicitudSeleccionada || {};
        this.solicitudSeleccionada.estatus =
          this.accionSeleccionada === 'aprobar' ? 'Aprobada' : 'Rechazada';
      }
      if (
        this.accionSeleccionada === 'aprobar' &&
        Number(this.usuarioActual.fk_id_tipo_usuario) === 3
      ) {
        Swal.fire({
          title: 'Enviando PDF a RRHH...',
          text: 'Por favor espera un momento',
          allowOutsideClick: false,
          allowEscapeKey: false,
          didOpen: () => Swal.showLoading(),
          background: '#041620',
          color: '#fff',
          customClass: {
            loader: 'mi-spinner',
          },
        });

        try {
          const enviado = await this.PDF(this.solicitudSeleccionada);
          Swal.close();
          if (enviado) {
            Swal.fire({
              title: 'PDF enviado correctamente',
              icon: 'success',
              color: '#fff',
              confirmButtonColor: '#A1C63A',
              background: '#041620',
              timer: 1500,
              showConfirmButton: false,
            });
          } else {
            Swal.fire({
              title: 'Error',
              text: 'No se pudo generar o enviar el PDF',
              icon: 'error',
              color: '#fff',
              confirmButtonColor: '#A1C63A',
              background: '#041620',
            });
          }
        } catch (error) {
          Swal.close();
          Swal.fire({
            title: 'Error',
            text: 'Ocurrió un problema al enviar el PDF.',
            icon: 'error',
            color: '#fff',
            confirmButtonColor: '#A1C63A',
            background: '#041620',
          });
        }
      }
    } catch (error) {
      console.error('Error al actualizar solicitud:', error);
      Swal.fire({
        title: 'Error',
        text: 'No se pudo actualizar la solicitud.',
        icon: 'error',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
      });
    }
  }
  // ================= Gestión de usuario =================
  abrirFormulario() {
    this.usuario = {
      nombre: '',
      apellidos: '',
      fecha_ingreso: '',
      correo: '',
      contrasena: '',
      fk_id_tipo_usuario: '',
      fk_id_area: '',
      fk_id_puesto: '',
    };
    if (this.usuarioActual && Number(this.usuarioActual.fk_id_tipo_usuario) === 2) {
      this.usuario.fk_id_tipo_usuario = 1;
      this.usuario.fk_id_area = this.usuarioActual.fk_id_area;
      this.usuario.fk_id_puesto = this.mapAreaToPuesto(Number(this.usuario.fk_id_area));
    }
    this.Formulario = true;
  }
  camposValidos(): boolean {
    const u = this.usuario;
    if (
      !u.nombre ||
      !u.apellidos ||
      !u.fecha_nacimiento ||
      !u.fecha_ingreso ||
      !u.correo ||
      !u.fk_id_tipo_usuario
    )
      return false;
    if (Number(u.fk_id_tipo_usuario) == 1 && (!u.fk_id_area || !u.fk_id_puesto)) return false;
    if (Number(u.fk_id_tipo_usuario) == 2 && !u.fk_id_area) return false;
    return true;
  }
  onTipoChange() {
    if (this.usuario.fk_id_tipo_usuario == 1) {
      this.usuario.fk_id_area = '';
      this.usuario.fk_id_puesto = '';
    } else if (this.usuario.fk_id_tipo_usuario == 2) {
      this.usuario.fk_id_area = '';
      this.usuario.fk_id_puesto = null;
    } else if (this.usuario.fk_id_tipo_usuario == 3) {
      this.usuario.fk_id_area = null;
      this.usuario.fk_id_puesto = null;
    }
  }
  onAreaChange() {
    if (Number(this.usuario.fk_id_tipo_usuario) == 1) {
      this.usuario.fk_id_puesto = this.mapAreaToPuesto(Number(this.usuario.fk_id_area));
    }
  }
  copiarContrasena() {
    navigator.clipboard.writeText(this.usuario.contrasena).then(() => {
      Swal.fire({
        title: 'Contraseña copiada',
        icon: 'success',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        showClass: { popup: `animate__animated animate__bounceIn` },
        hideClass: { popup: `animate__animated animate__bounceOut` },
      });
    });
  }
  generarContrasena() {
    if (!this.usuario.id_usuario) {
      const n = (this.usuario.nombre || '').trim().toUpperCase();
      const a = (this.usuario.apellidos || '').trim().toUpperCase();
      const iniciales = `${n.charAt(0) || 'X'}${a.charAt(0) || 'X'}`;
      const randomNum = Math.floor(100 + Math.random() * 900);
      this.usuario.contrasena = `PLAD@${iniciales}${randomNum}`;
    }
  }
  async guardar() {
    if (!this.camposValidos() || !this.tieneDosApellidos(this.usuario.apellidos)) {
      Swal.fire({
        title: 'Faltan datos por llenar',
        icon: 'warning',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
      });
      return;
    }

    let res: any;
    if (this.usuario.id_usuario) {
      res = await this.server.updateUsuario(this.usuario);
    } else {
      res = await this.server.addUsuario(this.usuario);
    }

    if (res.status === 'error') {
      Swal.fire({
        title: 'Error',
        text: res.msg,
        icon: 'error',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
      });
      return;
    }

    Swal.fire({
      title: this.usuario.id_usuario
        ? 'Usuario editado correctamente'
        : 'Usuario agregado correctamente',
      icon: 'success',
      color: '#fff',
      confirmButtonColor: '#A1C63A',
      background: '#041620',
    });
    this.Formulario = false;
    const jerarquia =
      ((await this.server.getJerarquia(
        Number(this.usuarioActual.id_usuario),
        this.usuarioActual.fk_id_tipo_usuario
      )) as any[]) || [];
    this.jerarquia = jerarquia;
    this.areasAgrupadas = this.agruparPorArea(jerarquia);
  }

  async verHistorial(id_usuario: number) {
    this.loadingHistorial = true;
    this.usuarioSeleccionado = this.jerarquia.find((u) => u.id_usuario === id_usuario);
    this.historialUsuario = [];

    // Limpia wrapper / DataTable previo
    const wrapper = document.querySelector('#tablaHistorial_wrapper');
    if (wrapper) wrapper.remove();
    if (this.dataTableHistorial) {
      try {
        this.dataTableHistorial.destroy(true);
      } catch (e) {}
      this.dataTableHistorial = null;
    }

    // reset mensajes
    this.mensajeHistorial = '';

    try {
      const resp: any = await this.server.obtenerHistorial(id_usuario);

      this.historialUsuario = Array.isArray(resp) ? resp.filter((s) => s.id_solicitud) : [];

      if (this.historialUsuario.length === 0) {
        this.mensajeHistorial = 'No tienes solicitudes registradas.';
        this.loadingHistorial = false;
        return;
      }

      // limpia mensaje si hay registros
      this.mensajeHistorial = '';

      setTimeout(() => {
        const tabla = document.querySelector('#tablaHistorial') as HTMLTableElement;
        if (tabla) {
          this.dataTableHistorial = new DataTable(tabla, {
            searching: true,
            paging: true,
            info: true,
            destroy: true,
          });
        }
      }, 0);
    } catch (error) {
      console.error('Error al cargar historial:', error);
      this.mensajeHistorial = 'Error al cargar el historial.';
    } finally {
      this.loadingHistorial = false;
    }
  }

  editarUsuario(usuario: any) {
    this.usuario = { ...usuario };
    this.Formulario = true;
  }
  async eliminarUsuario(usuario: any) {
    const confirm = await Swal.fire({
      title: '¿Estás seguro de eliminar?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#A1C63A',
      background: '#041620',
      showClass: { popup: `animate__animated animate__shakeX` },
      color: '#fff',
    });
    if (confirm.isConfirmed) {
      try {
        await this.server.estadousuario(usuario.id_usuario, 'Inactivo');
        Swal.fire({
          title: 'Usuario eliminado',
          icon: 'success',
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

          timer: 1500,
          showConfirmButton: false,
        });
        const jerarquia =
          ((await this.server.getJerarquia(
            Number(this.usuarioActual.id_usuario),
            this.usuarioActual.fk_id_tipo_usuario
          )) as any[]) || [];
        this.jerarquia = jerarquia;
        this.areasAgrupadas = this.agruparPorArea(jerarquia);
      } catch (error) {
        console.error('Error al eliminar usuario:', error);
        Swal.fire({
          title: 'Error',
          text: 'No se pudo eliminar el usuario.',
          icon: 'error',
          color: '#fff',
          confirmButtonColor: '#A1C63A',
          background: '#041620',
          showClass: { popup: `animate__animated animate__shakeX` },
        });
      }
    }
  }
  getNombrePuesto(): string {
    switch (Number(this.usuario.fk_id_puesto)) {
      case 1:
        return 'Programador';
      case 2:
        return 'Diseñador';
      case 3:
        return 'Técnico';
      case 4:
        return 'Gerente';
      case 5:
        return 'Director';
      default:
        return '';
    }
  }
  mapAreaToPuesto(areaId: number): number {
    switch (areaId) {
      case 1:
      case 2:
        return 1;
      case 3:
        return 2;
      case 4:
        return 3;
      default:
        return 1;
    }
  }
  agruparPorArea(lista: any[]) {
    const agrupado: any[] = [];
    const porArea = new Map<number, any>();
    for (const u of lista) {
      const id = Number(u.fk_id_area || 0);
      if (id === 5) continue;
      if (!porArea.has(id)) {
        porArea.set(id, {
          nombre: u.area || 'Sin área',
          id_area: id,
          abierto: false,
          gerente: null,
          empleados: [],
        });
      }
      const grupo = porArea.get(id);
      if (Number(u.fk_id_tipo_usuario) === 2) grupo.gerente = u;
      else if (Number(u.fk_id_tipo_usuario) === 1) grupo.empleados.push(u);
    }
    porArea.forEach((v) => agrupado.push(v));
    return agrupado;
  }
  volverAPendientes() {
    this.usuarioSeleccionado = null;
    this.historialUsuario = [];
    this.Formulario = false;
  }
  capitalWord(texto: string): string {
    if (!texto) return '';
    return texto
      .toLowerCase()
      .replace(/(^|\s)([a-záéíóúñü])/gu, (_, sep, char) => sep + char.toUpperCase());
  }
  soloLetras(event: KeyboardEvent) {
    const regex = /^[a-zA-ZÁÉÍÓÚÑñ\s]$/;
    if (!regex.test(event.key)) {
      event.preventDefault();
    }
  }

  capitalWords(text: string): string {
    return text
      .toLowerCase()
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  tieneDosApellidos(apellidos: string): boolean {
    const partes = apellidos.trim().split(/\s+/);
    return partes.length >= 2;
  }

  closeModal(): void {
    this.Vortex = '';
    this.observacionesForm = false;
  }
  @HostListener('document:keydown.escape', ['$event'])
  onEscKey(event: Event) {
    if (this.Vortex) this.closeModal();
    if (this.observacionesForm) this.cerrarFormularioObservaciones();
  }
  async FormatoVortex(obj: any, mostrarModal: boolean = true): Promise<string> {
    const pipe = new MomentFormatPipe();
    let text = await (await fetch('http://localhost:4200/Vortex.html')).text();
    const nombre = `${obj.nombre || ''} ${obj.apellidos || ''}`.trim();
    const puesto = `${obj.puesto || ''}`;
    const fecha_solicitud = pipe.transform(obj.fecha_solicitud, 'LL');
    const dias = pipe.transform(obj.dias_solicitados, 'DAYS');
    const descripcion = obj.motivo || '';
    text = text.replace('$fecha$', fecha_solicitud);
    text = text.replace(/\$nombre\$/g, nombre);
    text = text.replace('$puesto$', puesto);
    text = text.replace('$dias$', dias);
    text = text.replace('$descripcion$', descripcion);
    const motivos: { [key: number]: string } = {
      1: 'Vacaciones',
      2: 'Ausentismo',
      3: 'Permisos Especiales',
      4: 'Emergencia',
      5: 'Otros',
    };
    const motivoSeleccionado = motivos[obj.fk_id_tipo_solicitud] || 'Otros';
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
    if (obj.firma) {
      firmaHtml = `<img src="${obj.firma}" width="100">`;
    }
    text = text.replace('$firma$', firmaHtml);
    const firmablanca = 'data:image/png;base64,iVBORw0KGgoAAA5ErkJggg==';
    const firmaReal =
      'data:image/png;base64,iVBORw0KGgoAAAAN4j+US7qE+V+9v8PXQLZUk5v3msAAAAASUVORK5CYII=';
    const estatus = (obj.estatus || '').toString();
    const usarFirmaReal = estatus.includes('Aprobada');
    const firmaDirectorImg = usarFirmaReal ? firmaReal : firmablanca;
    text = text.replace(
      '$firma_director$',
      `<img src="${firmaDirectorImg}" width="100" alt="Firma director">`
    );
    if (mostrarModal) {
      this.Vortex = text;
    } else {
      this.Vortex = '';
    }
    return text;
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
    const fechaSolicitud = this.historialUsuario[0]?.fecha_solicitud || new Date().toISOString();
    const pipe = new MomentFormatPipe();
    const fechaFormateada = pipe.transform(fechaSolicitud, 'YYYY-MM-DD');
    const nombreUsuario = this.usuario?.nombre
      ? this.usuario.nombre.replace(/\s+/g, '')
      : 'Usuario';
    const nombreArchivo = `Formato_${nombreUsuario}_${fechaFormateada}.pdf`;
    pdf.save(nombreArchivo);
    return;
  }
  private async PDF(obj: any): Promise<boolean> {
    try {
      const html = await this.FormatoVortex(obj, false);
      const wrapper = document.createElement('div');
      wrapper.style.position = 'absolute';
      wrapper.style.left = '-9999px';
      wrapper.style.top = '0';
      wrapper.style.width = '792px';
      wrapper.innerHTML = html;
      document.body.appendChild(wrapper);
      await new Promise((r) => setTimeout(r, 80));
      const canvas = await html2canvas(wrapper, {
        scale: 1.8,
        useCORS: true,
        backgroundColor: '#FFFFFF',
        scrollY: -window.scrollY,
        windowWidth: wrapper.scrollWidth,
        windowHeight: wrapper.scrollHeight,
      });
      document.body.removeChild(wrapper);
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
      const dataUriString = pdf.output('datauristring');
      const base64 = dataUriString.split(',')[1];
      const pipe = new MomentFormatPipe();
      const fechaSolicitud = obj.fecha_solicitud || new Date().toISOString();
      const fechaFormateada = pipe.transform(fechaSolicitud, 'YYYY-MM-DD');
      const nombreUsuario =
        (obj.nombre ? obj.nombre.replace(/\s+/g, '') : 'Usuario') +
        (obj.apellidos ? obj.apellidos.replace(/\s+/g, '') : '');
      const nombreArchivo = `Formato_${nombreUsuario}_${fechaFormateada}.pdf`;
      const fd = new FormData();
      fd.append('enviarPdf', '1');
      fd.append('id_solicitud', (obj.id_solicitud || '').toString());
      fd.append('pdfBase64', base64);
      fd.append('pdfName', nombreArchivo);
      await this.server.enviarPdfRRHH(fd);
      return true;
    } catch (error) {
      console.error('Error generar/enviar PDF:', error);
      return false;
    }
  }

  vaerificPlan(empresa: String) {
    switch (empresa) {
      case 'plandi': ///Validamos por empresa
        // ´por año
        //2028
        //Selec t * from tabladePlantillas cuado año sea igual a 2028 y empresa = plandi
        // 0
        //if no hay plantillas 2020

        break;

      default:
        break;
    }
  }
}
