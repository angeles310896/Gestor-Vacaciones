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

@Component({
  selector: 'app-equipo',
  standalone: true,
  imports: [FormsModule, CommonModule, MomentFormatPipe, HtmlSanitizerPipe],
  templateUrl: './equipo.html',
  styleUrl: './equipo.scss'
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
    fk_id_puesto: ''
  };
  hoy = "";
  minFecha = "";
  maxFecha = "";
  usuarioActual: any = null;
  jerarquia: any[] = [];
  areasAgrupadas: any[] = [];
  usuarioSeleccionado: any = null;
  historialUsuario: any[] = [];
  solicitudesPendientes: any[] = [];
  loadingHistorial: boolean = false;


  // Modal observaciones
  observacionesForm = false;
  observacionesModalTexto: string = '';
  solicitudSeleccionada: any = null;
  accionSeleccionada: 'aprobar' | 'rechazar' = 'aprobar';

  Vortex: string ='';
  

  constructor(private server: amservicio) {}

  async ngOnInit() {
    this.hoy = new Date().toISOString().split('T')[0]; // formato YYYY-MM-DD
    this.minFecha = moment().subtract(80, 'years').format('YYYY-MM-DD');
    this.maxFecha = moment().subtract(16, 'years').format('YYYY-MM-DD');

    this.usuarioActual = this.server.getUsuarioActual();
    this.tipos = (await this.server.getTipoUsuario()) as any[] || [];
    this.areas = (await this.server.getAreas()) as any[] || [];

    if (this.usuarioActual) {
      const jerarquia = (await this.server.getJerarquia(
        Number(this.usuarioActual.id_usuario),
        this.usuarioActual.fk_id_tipo_usuario
      )) as any[] || [];

      this.jerarquia = jerarquia;
      this.areasAgrupadas = this.agruparPorArea(jerarquia);

      if (this.usuarioActual.fk_id_tipo_usuario == 2 || this.usuarioActual.fk_id_tipo_usuario == 3) {
        await this.cargarSolicitudesPendientes();
      }
    } else {
      this.areasAgrupadas = [];
    }
  }

  async cargarSolicitudesPendientes() {
    if (!this.usuarioActual) return;
    this.solicitudesPendientes = (await this.server.getSolicitudesPendientes(
      this.usuarioActual.id_usuario,
      this.usuarioActual.fk_id_tipo_usuario
    )) as any[];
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
      const rol = (this.usuarioActual.fk_id_tipo_usuario == 2) ? 'gerente' : 'director';

      await this.server.actualizarSolicitudConObservaciones(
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
        showConfirmButton: false
      });

      this.observacionesForm = false;
      await this.cargarSolicitudesPendientes();
    } catch (error) {
      console.error('Error al actualizar solicitud:', error);
      Swal.fire({
        title: 'Error',
        text: 'No se pudo actualizar la solicitud.',
        icon: 'error',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620'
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
      fk_id_puesto: ''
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
if (!u.nombre || !u.apellidos || !u.fecha_nacimiento || !u.fecha_ingreso || !u.correo || !u.fk_id_tipo_usuario) return false;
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
        hideClass: { popup: `animate__animated animate__bounceOut` }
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
    if (!this.usuario.id_usuario) this.generarContrasena();
    if (this.usuarioActual && Number(this.usuarioActual.fk_id_tipo_usuario) === 2) {
      this.usuario.fk_id_tipo_usuario = 1;
      this.usuario.fk_id_area = this.usuarioActual.fk_id_area;
      this.usuario.fk_id_puesto = this.mapAreaToPuesto(Number(this.usuario.fk_id_area));
    }

    if (!this.camposValidos()) {
      Swal.fire({
        title: 'Faltan datos por llenar',
        icon: 'warning',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        showClass: { popup: `animate__animated animate__shakeX` },
        hideClass: { popup: `animate__animated animate__bounceOut` },
      });
      return;
    }

    if (this.usuario.fk_id_tipo_usuario == 2) this.usuario.fk_id_puesto = 4;
    else if (this.usuario.fk_id_tipo_usuario == 3) {
      this.usuario.fk_id_area = 5;
      this.usuario.fk_id_puesto = 5;
    }

    let res: any;
    if (this.usuario.id_usuario) {
      res = await this.server.updateUsuario(this.usuario);
      Swal.fire({
        title: 'Se editó el usuario correctamente',
        icon: 'success',
        showConfirmButton: true,
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        showClass: { popup: `animate__animated animate__bounceIn` },
        hideClass: { popup: `animate__animated animate__bounceOut` },
      });
    } else {
      res = await this.server.addUsuario(this.usuario);
    }

    this.Formulario = false;

    if (this.usuarioActual) {
      const jerarquia = (await this.server.getJerarquia(
        Number(this.usuarioActual.id_usuario),
        this.usuarioActual.fk_id_tipo_usuario
      )) as any[] || [];
      this.jerarquia = jerarquia;
      this.areasAgrupadas = this.agruparPorArea(jerarquia);
    }
  }

async verHistorial(id_usuario: number) {
  this.Formulario = false;
  this.usuarioSeleccionado = this.jerarquia.find(u => u.id_usuario == id_usuario);
  this.historialUsuario = [];  // Limpiar historial previo
  this.loadingHistorial = true; // Activar spinner

  try {
    const res: unknown = await this.server.obtenerHistorial(id_usuario);
    this.historialUsuario = Array.isArray(res) ? res : [];
  } catch (error) {
    console.error('Error al obtener historial:', error);
    this.historialUsuario = [];
  } finally {
    this.loadingHistorial = false; // Desactivar spinner
  }
}



  editarUsuario(usuario: any) {
    this.usuario = { ...usuario };
    this.Formulario = true;
  }

  getNombrePuesto(): string {
    switch (Number(this.usuario.fk_id_puesto)) {
      case 1: return 'Programador';
      case 2: return 'Diseñador';
      case 3: return 'Técnico';
      case 4: return 'Gerente';
      case 5: return 'Director';
      default: return '';
    }
  }

  mapAreaToPuesto(areaId: number): number {
    switch (areaId) {
      case 1:
      case 2: return 1;
      case 3: return 2;
      case 4: return 3;
      default: return 1;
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
          empleados: []
        });
      }
      const grupo = porArea.get(id);
      if (Number(u.fk_id_tipo_usuario) === 2) grupo.gerente = u;
      else if (Number(u.fk_id_tipo_usuario) === 1) grupo.empleados.push(u);
    }
    porArea.forEach(v => agrupado.push(v));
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


  closeModal(): void {
    this.Vortex = '';
    this.observacionesForm = false;
  }
  @HostListener('document:keydown.escape', ['$event'])
onEscKey(event: Event) {
  // HostListener provides a general Event; cast to KeyboardEvent if keyboard-specific properties are needed.
  if (this.Vortex) this.closeModal();
  if (this.observacionesForm) this.cerrarFormularioObservaciones();
}


async FormatoVortex(obj: any) {
    const pipe = new MomentFormatPipe(); 
    let text = await (await fetch("http://localhost:4200/Vortex.html")).text();  
    const nombre = `${this.usuario.nombre} ${this.usuario.apellidos}`;  
    const puesto = `${this.usuario.puesto}`;  
    const fecha_solicitud = pipe.transform(obj.fecha_solicitud, 'LL');  
    const dias = pipe.transform(obj.dias_solicitados, 'L');
    const descripcion = obj.motivo || '';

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
    const motivoSeleccionado = motivos[obj.fk_id_tipo_solicitud] || "Otros";  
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
    if (obj.firma) {
      firmaHtml = `<img src="${obj.firma}" width="100">`;
    }
    text = text.replace("$firma$", firmaHtml);  
    
    const firmaDirectorBase64 = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/4QA6RXhpZgAATU0AKgAAAAgAA1EQAAEAAAABAQAAAFERAAQAAAABAAAAAFESAAQAAAABAAAAAAAAAAD/2wBDAAIBAQIBAQICAgICAgICAwUDAwMDAwYEBAMFBwYHBwcGBwcICQsJCAgKCAcHCg0KCgsMDAwMBwkODw0MDgsMDAz/2wBDAQICAgMDAwYDAwYMCAcIDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAz/wAARCAGlBAADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD9/KKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoorL8aeONF+G/hm61rxFrGl6Do1ioe5v9Ru47W1twSFBeSQhVBJA5I5IoA1KK+R/jL/wWB8CeD7GVfBOkav48umVxBesDpOis6kAZup18yaNsnElnBcg49CDXy341/4Ko/Gb4o+ImOk65b+FLOzDv9h8NaRDcOVIGPtFzeR3G7bg4McUGcnOeMOwXP1cor8H/iN4o1b4yeMv7U1rxd4q1rWI5muIJE8XXk0tg7EOfs4WYC15A4h8sDb04Ar2j/gnP8e/i9/w174VsfCN5468deD9Uu3t/Ftjfaleahp2l2bJIFvBLdEx2skcyg7EYPMN6bGOGQsB+vFFFFIAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACmXFxHaQSSyukcUal3dztVAOSSewFcd8d/j74b/Z08Cya94juZVRn8iysrVPOvdVuCCVgt4sgu5AZichURXkdkjR3X8w/2zP23/FH7Tmvta3Nwum+DbSXdaeHbR/Mtrlhwr38n3bxx94QgfZ42x/r2jWanYTdj6d/aK/4K86Pocgsfhja2fiG3kD58T3oc6WxViP8AQoVKyX4O0jzleK2w6ss8pDR18GfGX48+Jfiz4isdW8Va3qGvapJdLbad/aGbqZ7qUCJIrO2iTy45pMKojtIldyf4iSag+Hfw88TftDfFdfCnhXS7zxT4wu0S4nidmjs9Mt3yqXOo3WGFtb/K21QGmlCMsUbkEj9Q/wBiz/gnH4V/ZInm8QXl03jH4g3yss2vXduIo9NifG6006DLC0tsjkb3mkwvmzS7E2vRC3Pin9nj/glj8Wv2h/I1bxI0fwt8M3SiTzNUja78Q3oJVvltMqlujIxw1w5lR1Ia2xyftDwR/wAEn/gn4Ye2m1jw3eeOry3j8tm8U6lPqdnK24N5n2B2+wo4KjDR26EDIHBOfpCipuUc5ofwe8I+GNJisNN8LeHNPsYAFjtrbTYYYYwOQAqqAPwFbthptvpVv5Vrbw20Wc7IkCLn6CpqKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK8l/al/a98O/swaB/phXUvEFzF5lppcUgVipJUSzNz5cO4EbsEsQwVWIIHCftlf8FB9L+A99qHhPwx9n1bxtawI17I6GWx8PGVd0IuNpBkuJFO9LZGDlMSOYo2R2/Mr4heP9U8Z6zeXmq6jfatqV5Kbm9vLqQSTXsxwu92AVfuqFVUVURVVUVVVQGhNm18cf2k/EXxq8Z3Osa1qTahezx+RJcFdsSRk5MMEZJENvkD92OW2q0jSPlzm/s+/ATxZ+1l8WYfCHg4RrdRxi41PV7iBpNP8O2pLAXM+CvmMxVlht1YPO6v8yRRyzR8/4K+F3ir43/EPS/BfgXTYdU8ZeIt/2MXSuLHS7dCFn1G8K8rawbhxw00hSFDuclf2c/ZV/Zk0D9kr4OWHhHQWmumjZrnUdTuVX7XrN4+PMuZ2UAFjhVAHCRpHGoCIqh3sLl6jP2V/2UfBv7Hfwsh8KeDbGWKFpDd6jqF2/nahrd2wAku7qbAMkzbQOgVFVURUjREX0miipKCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACvlf8Abm/b9HwkvbrwL4FkW68aEJFqOopEtxD4a81QyKI2+Wa+dCGjhOUjVllm+UxRT2v25/232+Fk0/gTwTeR/wDCaTxqdR1JEjmTwxC67l+V/ke9kT5oo3BSND58wMYjiuPjv9jf9jC+/bq1yW7+3ahpvwi0u8mh1XxFbXUn23xnP5jNc2VhcE7jA0pkF5qO4vLIZIom8zzZ4gDxe70bxF8QfBHje48ILHDpPht7m1vPFupM11aya7dSn/QrZtwOpanLcMftE+7yoPnMzsyGIczpukSRXdhp+mDWvE2oX9zDpFgiyvLfa7esSESPzZDhpWJbMjhY0DMzBIyR9Cftv/HHQ/iF8QdN8J+D7XS9F+Fvwogk0jw3a2P+i2BmRDFdXm0ARpHBGjQQuB8qG5cMVlAr3n/gkD+xXc6Xp8Hxp8a6e1vqmq2zR+CtLuomSbRdOlHz380bfcvLxcHBG+G2EUXyPJcq1XJPb/8AgnZ+xN/wx38K7yTW57HVPiF4ulS98RX9qpNvBtDeRp9szAObW2V2VCwBd3mlKo0zIPoSiipKCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACvmP9u79tu4+Ejr4F8C3VqfHGpbUvtSZEuI/CkDruWQxHIkvJF5hhYbAP3suY1WObe/bW/bOs/gDY/8ACL6HcxTePtUsTeRJ5XnxaDZljH9vuhkAKXDJDETuuJVZVBSOZ4/iP9mv9lnUv27PiTq2ltfava/DvSdRkPjLXlmZLzXLp33z6XBcKQxnl3Yu7hDmKPECESN/owIl/Y+/ZDvf27fFNxcXV1qEXwg0jUp/7e1z7SzXXj6+EzG5sbef70luJAVu7zcS5U28R3LLJD9P/wDBRn9oKD9n74Q6P8J/h61roWva7YpaxwaWVtW8NaHGPJaSFEH7ppCEtbcLt2s7yLxbuB9B+J/EPhH9lP4GvdNb2Xh3wf4N06O3tbKygWOOCJAsUFrbwrjLsfLiiiQZd2RFBJAr8pvjB4k8a/tdftLro/h2OD/hZHxIuFsBMP8ASIPDltChElyQzDNrpsUzSYDIJruUAYe75YvQ3v8Agn/+yZbftj/Hq+tb7T7W4+EvwsuksPEHmBmg8R6pEqtFoyKAFa2t8pPdbiQ8hhgKupnFfrdXF/s6fALw5+y38EPDXw/8J20lvoPhezW0tzKQ09y2S0lxMwADzzSM8sj4BeSR2PJNdpSKQUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFY/if4haB4Jt2m1rXNH0iGMbme9vI7dVHqS5FAGxRXnsP7WnwtulzB8R/At1xu22+uW0zEewVyTVG6/bN+GdsJNviiK7aIbitnZ3N2zD/ZWKNi30XNAHqFFeXRftk/D+d5Fj1DXJPLXcSnhvU2Uj2It8N+Gansv2vPh/eM27WbyzjUFjLfaRe2cIxxjzJYVXPtnNAHpVFeby/ti/CW3Kib4nfD+3ZiAon8QWsRYn0DOM1veDPjt4H+I0rR+HvGXhXXpEGWXTtWt7oqPcI5oA6qiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAryv8Aaw/al039mHwPDcG2XWPE2tM9voejibyvtkigF5ppMN5NpCpDzTFW2LhVWSV4opNz9of9oLw/+zR8NLjxL4ga6mXzFtNP06yQSX2s3j58q0toyVDSvgn5mVEVXkkZI43dfza8U6n44/bO/aN/sPSZNPPj7xjC00l4d9zp/hPS4mwJyAVZ7a2ZtkceYzeXkhYCNfMe3EBX+GnwO8UftrfG7VPDNlrGoC41Cca1468YPbqs9gsyhE8tW3ILyWKNY7SBt6WlugkcOFiiuP1C+EXwk8O/Af4Z6L4P8I6Vb6J4b8PWq2dhZwZKxRr3LElndjlmdiWdmZmJYknG/Zv/AGcvDP7LHwrtPCfheG7NrHI91eX19Obm/wBXu5Dma7upjzJNI3JPCqAqIqIiIuf+1v8AHhv2e/gvfaxZfY5PEF8407RIboboXu5ASJJFDIzwwxrJcSqjBzFBLt+bFAHyT/wVP/aph1bX5vCdrqEWm+HfA+7UNZ1CQsqNeLEXyOitHaxMXP3x9okixte2YHsf+CQf7H998NfCuq/F7xhp1xp/jL4j2lvb6Zpl5Btn8MaDFlra1IYb45rhj9puEJBDtFGw3W4Y+AfsR/AGP9sL9p2a31S0mvvh98PpIdZ8QfbRJL/bWoSN5+n2EkhP77/oI3O5mLl7MOCk8gb9UKYvMKKKKQwooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAqnr+v2PhXRLrUtTvLbT9PsYmnubm4kEcUEajLMzHgADuauE4FfmH/AMFMP25LH47ava6H4d1WN/hv4buxc3F5n/Q/EN9E4Mc5IBMlnbSqDHjInuFVlVhFC0oB6J+0H/wV08RxeMLe0+F/h3RZNHhlUNeeJFmjm1slwoS1ijYGIODlZJsnnmIY5+tP2T/2gbb9qD4A+H/GcFt9gudQWW11Kyyzf2fqFtM9teW4LAFhHcRSoHwN6qGHDCvzD1j9hjxZ8PP2Qdc+L3jD+0vD/iLWtc8N2Hh3R5MrfaTZXet6fBLc3IIYQ3UsczgRIA8EfDOZGZY/rT/gindPd/Bz4oOXlaOTx2s8au5YIJvD+izNt5OAXkdvqxPUmgD7MooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKy/GHjbRvh5oEuq6/q2m6JpkBVZLu/uUt4ELEKoLuQASSABnknFAGpRXj/jn9sLSdEHl6Jpd7rExYqJrrOnWvytg4MimaQEZKtDDIjD+IAg14r8Rfj34p1jQ7q717xdNpujpGyXD6aV8P6aBwd32lna6Vx0ytxF67egoA+sPGfxI8PfDm3t5fEGuaRokd0/lwG+vI7fz3xnam8jc3sMmvPdV/bL8MQyxrp1h4g1SN3aPzzYmxhUr3H2kxPIp7NCsgI5GRXy38P8AR9Y8YQyzeDfCuu65JfxiSW+0zSlgi1GNm/1r6leNBDdDnJZJp3OCcHv6RpP7GfxS8SfaFv8AVvAnhaPeBHMy3fiK6mj7kgGwjhk7cidRjvQBqa9+2t4wvnjWx03w3pLDdviRJ9WZueDvY2gQ46jY/Xr68V4j+Kfjy6srmbVfFnir+z2YzI09zbaTDEMfdV7eC3fZ6Zmc+rGvW9D/AOCfGgoZhr/jb4j+I4ZohGLdNXXQ4oPUo2lx2svP+3I/4nmur8MfsQ/CHwlqEN9b/Dnwnd6tbkFdU1KwTUtSJByC13ceZOx92cmnoGp8Y6t8cvCfiZV0+88ZeFdc/eDFrf8AiT+35hJ7RzXE7Z/3Y8/pWjo2p3ejTINJ8N+KF8zlJNH+G2sLAR6rIlgkRGO4ev0MtbSGxgWKCKOGJBhURQqqPYCpKQrHwfH4B+L17JH5fw3+JEkbAnzPtui26H0ID6nvHXoUB47Vbl/Z0+KV1/q/B/iZCTnE+uaeoX8VuXP6fhX3LRQFj4ZP7NPxUkuh/wAUPqW1eQ8niqyZv/Qf8+tTN+z98T9OBaHwR4iDKdo+z6jpTMw6clrqP+dfcFFPmYz4bg+FXxSs7DzJvB/xD0+OMZZWuNNuG6Z4EGpSMfThCfrXG+LvB91qd0y+IvDOuX3k/Mx1nwNfXVucHGTJLatF+Jbpz0r9FqKLk8qPzP8AD3inwlpkklr4f8R+G9ImkO6WLw34oXR3dh6paSxFiB2xXfaT4k8e+G7GT+yfGXxJ0+NlIExv01eMYI5DX1vcnpx97HNfdWqaTa63YyWt7a295azKUkhnjEkcinggqeCD6GvLtT/YT+D9+Ga2+HfhnQbp3EhvfD9r/Yl9uHcXNn5Uw/B+aQz570n9qX4v+G0itrXxb4Z8QLG7b5Nf8NF7iVf4QZbGeBF+otjxj3rs/C3/AAUd1y2huF8SfC29nljIEJ8La/Z6gJxjlmW9Nk0Zz0VfM+vc9h4w/YF0nXp7f+yvHXxB8P2tsABaLd2mqxSgcYZ9Qt7mbB77ZR+Fef8Aib9g/wCIGmwPJp2ueAvErBhst57C70GRl77rlZbxd3TkW+OvA7PQWp6V4a/4KF/DjUlhj1ybxB4JuWQvOPEOjz21nZ47S36K9gD3GLg5r1jwP8QdB+J3h2DWPDeuaP4h0m6GYb3TLyO7t5h0yskZKn8DXxT4i+Afjn4fXM73nhXxFDb20Yc32lCPWbZic/LGsBF6+OOtoOv1Nec2/hHwtrfjySaztNItvGiqfNm09zpHiWLdwxLR+TfxMeQScMQT2NFguz9NKK+CPCvxY+IHwxvFj0zx74ljjik3Np3iCNddtz6hmmK3n4C6/KvRPCv/AAUA8ZeG4lTxN4L03xhGqFmu/CV4LO8lbI2gWF+6Io5OSt7IeOBziiw7n1nRXj/gf9vD4X+MdQh0+68RL4T1qYoi6Z4nt5NFuJZH4EcJuAsdwQeCbd5Fz0Y5GfYA24ZHIpDCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigArP8WeK9N8CeFtS1vWr610vSNHtZL29vLmQRw2sMal3kdjwFVQSSegFaFfAf/BSH9rjS/F1jrGkyTxWfgDwLcrd6nqMuXj1K/t5k8vZGP9bHDcYSNMM014sYQL5KtIAecftYfHzXv2kvjjp7abpV7eareSyaD4J8O/NG83nLvLyDAaOSWNBNcysNtraxbdu/zWk+4/2OP2QtI/ZN8C3UazRaz4y8SPHd+JtfMPlyapcKpCRxqSxhtIFYpBAGIjQkkvI8sknmv/BNz9j28+F9jdfFDxtpv2H4geMrFIYNMmPnSeFNNZ/OFm0jZJupXKy3RUhPMSKNd626yyfVVAkFfmH/AMFB/wBpD/hdvxTjuvDto2tW+lxN4f8ADcMEok/tuS7uYY/3WOM3VxDGiPkgwwhgQkrg/X3/AAUR+PEnwk+Bt3pOm6hNpuueKYZrZLu3fbPplmqj7VdJhgwkCssUTLki4ubckFd2Plf/AIJbfCOb46ftUa945uoRH4P+E/8AxKtOi8lRHeeIJ4EMxAzuUWFm8cIXbtMl7JyGgIDA+yf2G/2Y4/2TP2c9I8LzfY5vEF1JLq/iK8t8st9qly5luGDsqvJGhIhiMg3iCCFT90CvXaKKQwooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoorg/2lfj9pf7NHwf1TxXqUb3klvtttO0+Jts2rXsp2W9rGcHBeQgFz8kab5HKojsAD5p/4Kv/ALW0OheGp/hJoV1erqutW8Vx4murVmh+w6ZIzBbJZ1OUuLwo0fy5MVsLiUmNjbmTzf8A4JM/sZxfFO8tvjH4t0sx+H9PuR/wgulSwiOCcxfL/arRdkVgVtYyAqKnnqGLwyJ80+Dfhd4l/b8/aPj8Dpe3U2oeOru41rxv4ktZdjafpoKR3lxCX3fNJthsbNW3iKNUO1o4HFftNoeh2XhjRLPTdNs7XT9O0+BLa1tbaJYobaJFCpGiKAFVVAAUAAAACgR8jf8ABZ7xbe6N8DfAOk2koWLXvGcbXqeWG3w2OmajqiE8EgLc2NscjGTtU8MQdX/gj74SfQf2c/E2peYssPiDxddvCyqFG2ytrTSW6cf6zTn9K+ff+C4nxNtx8cvDOkrdeQngP4ea/wCIdR8zPlRvqEtrY6e/B6h7a9OeoCkdGIP21+w38L7r4N/shfDvw/qWmw6TrVvokF1rNpEyusWpXC/aL35l4bNzLMSw6kk96fQZ6tRRRSAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiodR1K30fT57u8uIbW1tY2lmmmcRxxIoyzMx4AABJJ4AoAmrJ8ZePNH+H2lreazqEFjDI/lQhyWkuZMFhHFGuXkkIU4RAWOOAa8z8f/tQxTRra+E0+2yXH+rv2t2ljkGTzBFlTLkLkSMViIZWVpB8p8D0zUNc+MPjfULfQbG68VeJI1e0v7uS4VltORmG7v1XyrdAWVzaQKWG5mWA8tQB698Rv2qdU1eeTT/DNq+m8lfOeNbjUJBhhmOM5ih/hYPIZWHzBoAeR4fp2v6l8SfGk1z4b0/WPG3iS2lltnutPdL+bT8kGSJ9SmdYLQchjDHKmf4YTjFezeDP2CrfXrW3k+ImsTatDlZX8OaRI9lopI2MEuGXE98FYMCJWSCQN81sK9/0HQbHwtolppul2Vppum6fCtva2lrCsMFtEoCqiIoCqqgAAAAACgD5g8F/sUeN/Fr/avEniDTfBMMu5vI0ONNU1bkAqXvLqP7OrDkMi2sgyMrLXqfw6/Yl+G/w58RRa4ugf8JB4mhIaPW/EV1LrOoQNt2sYJLln+zKwzmO3EcfPCgcV6vRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABWP45+HugfE/w/JpPiXQ9H8Q6VMQ0lnqdnHd27kHIJSQFTg8jitiigDxfxX+wx4T1Z2k0PU/FHhGRmyU0+/F1aYwAES1vFngiTCjiGOM9eea8z8S/sG+L9IUHTNZ8O+IoVkb93LFNo9yI+26QG5ikcf7MUKnP8NfWlFAH51+MfDurfDrTJY/FWg614VsfL8y6XxBbRSaYFOB893G81jnJwFklVuuFqjpKap8OI/tfg7X/ABJ4BMsbNbnQZo/7LLOPvmwlSWzkJA+8Iw3cHjNfpFXk/wAQ/wBi3wH46W8msdPuPBurXrvNLqfhmX+zLiaVyC0syIPJuGO0DNxHJwT60CseE/Dz9vz4heDJ/svijQtE8fadEo23mjTLpOssAAMNazsbWaQnkstzAvXEY4Fe3fCP9uz4a/F3WbXRo9ak8NeKLzasegeIoG0vUJnK7ikCy4S72gHL2rzIMfeNeP8AxC/YK8ZeHIppdA1TSvGlooOy2v8AGj6ltAzzLEj200jHgAQ2yAYyeprxvx34buvC2ntpvjrR7zw/a3+IpNP8T2sX2KcuDhPN3S2EznoFSZ5P9kE4pi1P0kBzRX50eD/G3ir4Nakv/CN+JfEXhVY1QLpM5bUtIKLyqizuCTFGR2tZIiRk56V7X8N/+CjuoaR5Nn8RvBt0hjRRPrvhRX1KyJC/PJJZH/TIQWxiOJbraCcvgbiWKPqyiuX+Fnxr8J/G3RpL/wAJ6/puuQQEJcLby/vrNyMhJojiSF8fwSKrD0rqKQBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRXm37Ufx8T4B/Dhru1W1uPEWqMbXR7W43GJ5tpZpZQvzCGJA0jkEEhQine6AgHkn7eP7WU3hq+X4e+EdUktdak8uTxFe2kmybS7V1LR2sUv/ACyurgYO4AvDbiSX92zQOfHf+Cb37L8f7RPiHS/in4i0+Nvh34XnjbwFYOgWHW7uDMS60YxwbWEKI7BW4OJLoKd1rInnvwR+B2qfty/tB6n4d+16o/gnRbs3/j/XGwk+q3E+2Q6Wkqbds9zGQZ/KwYLTy418rzoQn6f6No1n4c0e10/T7W2sdPsIUt7a2t4hFDbxIoVERFACqqgAAAAAAUxeZZoorwv/AIKEfGP/AIVh8A7rTLeae31Hxkz6Qk0EpjlsbYxs13ch1ZXjKQK6pIuSs0kPBzgoZ8R/t+ftBTfHT4rXb+GIYtXk1Key8NeGLcS7YtUupbkw2Ss24qqSXMzTs4xiFYy4HlEV+hH7If7ONh+yT+zd4T+H9jdNqTeH7ILfak6FJNYvpGMt3euCzEPPcSSykbjgyEA4Ar4q/wCCXPwOPxm/am174j3kcC+GfhSz6Fo1sBkza9cQK91c5DcLa2NxHbIuCN13dAgGJMfo7QJdwooooGFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFflf8A8FUv2qYfiZ8cdS0+O/gh8FfDC3vLFZnb9zLqflkalekhiuLWENaI2FdZH1FDlWGfvX9t79oNv2bv2d9Y1qxmtY/EmpMmjeHkuMNG2o3GUikZNyl4oBvuZVQ7vJtpiASK/NP9hn9nWz/aY/av8O+FZrNtW8F+FbQ6/wCJvtStPDe2sUjR2NpO+TmS7vg904kyJo7G5DbvMbLQeR9x/wDBJf8AZL1L9mz9mqHWfGFmLb4k/ELy9Y1+J0USaRFtP2PSQQoIS0hbay5IM8ly4P7yvqSiuN/aI+M1j+zt8BvGPjzUomuLPwho91qz26uEe6MMTOsKk8b5GARf9phSA/NH47L/AMNX/wDBS9tIkji1Gz8X+PIPC0EN1H8p0bw4be4voGUjBRrqPWsbwyOHUHIIA/WCvzl/4JYfCW68c/theIPF2rtNeTfC/wAOx6HNd3Cb/t2t6o63t9MH6LLGoIYAZIvecYGf0aoAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiuH+MPxfXwDbfYdPNpNrk8ayKLgkwWETMVFxMF+ZlyGCRrhpWUqCirJLGAa3xG+KOl/DLTY5b5pri8ug/2OwtgHur5lAJCKSAAMjc7lY0By7KuTXzH8YfjfeeMJLe61iP7TG04j0zR7KB7pJbhR5irBFtEl5cgrkPsxGFDBIuZGxH1DXfiN8R7rQ/D/m+KvGF7DDLqdzeusKxwDcsUt66KRa2gYOYbaJd0jeayqWE01fRvwO/Zh0f4QajJrl1M3iDxhd2/wBmuNXuI9ggiLbjb2kOSttb7sfIpLPsjMjysgagDy34Z/sla98UxHqPjyXUPDuhyOZB4dt7sf2hqSFRj+0LqM/IMkkwW7Y4XfK4LR19IeGvDOm+DNAtNK0fT7PS9LsIxDbWlpCsMFug6KiKAqgegFXqKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAps0K3ETRyKskcgKsrDIYHqCKdRQB4X4u/wCCfXgS8huG8JpefD65mHMehsq6aeDx9gkD2ybiQWeGOOVsf6wV4J8Sv2TfiR8KI0lk0SPxzpkCjzNT8LgQ3keFLPJJpk8m7AIwBbXM8jcYhBNfd9FAH5k3/h231fUpLhobyHWtJfYdS0y9msNa0p8DchliKXNuSpG6OTaCOGUjg+hfCb9tv4nfB8W9rqz2/wAUvDkKncbt47DxFbpkEbZlC2t0QvyqsqW7E8tMx6/YnxS+Afg/40JC3iTQ7W+urUbba+jZ7a/tAWDEQ3MRWaIEqMhHG4DByOK+cfij/wAE/PEuhRXE/hXWofFVq/zfZdVMdhqkAwxbyrmGMQT9EVY5oYzyxa5oEex/BX9tz4e/G/WoNFs9Un0PxVMgYaBrsBsNQkYJvdYQ37u7CDO97V5o1I+/0r1uvy98W+E4kv38GeLNHWHUL4F/7B12zCtdFOrwxSborgrjmS1aVVI4fvXUfCz9oD4ifAM7fDPiSbXNNV1MnhzxfeXGoWxAYbltr9me7tGKgKvm/aYl7RLyaqwubufo1RXg/wAGv+ChPgn4janpuieIluvh74r1IiK30/W2QWuozEhdlnfITbXLMxO2NXE5UbmhTkD3jNSUFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAHP/ABU+KOg/BT4d6v4q8TahHpehaHbm5u7h1ZyqjACoigtJI7FUSNAXd2VVBZgD+avx2+LfxA/ah+L8Oj6Haq3xA8cPLpXhuwn/AHln4TsQyma5mCsVK20ZSe5YH99cGG3QsqoK9Q/4KI/tX6X4y1DULWG/WHwd8N7lrm4vfO3W+oapAxjc7F/1q2ch2IpJ3XpACiS3Q165/wAE2v2SdS+DnhjVPH3jjS7TT/iH45CEacjecfCOkqFNtpIkyVaUEGe5kTAluZX5eOKEhiPX/wBmH9nHw/8Aso/BXR/BPh1ry4tdNV5bq/vZPNvdXu5WMlxeXD4AaaaRmdsAKN21VVFVR39FFIYV+Yn/AAUr/aI1D4jfE3xNDoVqmsL4bb/hG9As0Yf8TK/aZYDEpIBV5tT8u1K5wfscbAkPX3j+1x8aZfgN8BdZ1uxe3XXbkxaVoguF3QnULqRbe3aRcgmGOSQSy7eVhilb+GvgL/gnx8IV+O/7bOjySLJdeF/hLp3/AAkFz57eY02oSvLa6Ssm/Jk+WPUbpm++s0Vq5ILfMwPvP9iX9neT9lX9ljwZ4GurqLUNZ0mxEut38ZLLqWqTs099cgsAxEt1LM43c4YA16pRRSAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKK4/9oH406X+zn8EfFXjrWknm07wrpk2oyW8G37ResikpbwhiA00r7Y41yNzuqjk0Afnv/wVT/aAl+I/7R9z4Whlmi0b4bx/2YsfmMiXOqXdrDPdXBXO11gsri2hjfqrXl4O1fRn/BHv4JSfDn9lKPxdqFqbXV/ipd/8JKIXGXs9NaNItNgycso+yRxTtGx/dzXVwMDkV+b+j/DvUv2kPjH4X8A3T3c2vfEvW2stcu7W5EMyfamm1DWruOQcIRD9uZAMAFokUY2rX7lQwrbwrHGqxxxgKqqMKoHQAUwHV8d/8FiviRa23wx8GeA5mU23ibWh4g10FW/c6Lou3ULiXdjaM3SafCQ33luWAB6V9iV+W/xxvrr9vH/go6vhOO3mbQdY1s+FmYwO6p4a0OZptXkcZ/dreaoklkJBwyxW5OdyChAfXf8AwSo+D958Lf2MfD+qa1bz23iv4kTT+OtfjnVkmhutSYTrBIrH5Xt7c29swAAJtycAk19G0UUgCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiud+KHxCh+HHhd7xljmvJm8iygZ9onmIJAJ7KACzHBwqsQCcAgGX8YPi0vgO2WwsGt5NevIy8QmG6Gyj5HnyqGVmGQQkakNKwKgookkj+cJNJ8RfF/xTeeG/CczPrEj+Zqms6iBcR6MJBj7Vc7ComunQARW6bVUKi/JCg3UfF194o+Nvjybwp4LmVvE2sRC6vtcuofMt9Bt2/dHUZlGAzkIUtrYEeYyHJEcU0i/VPwa+DujfAvwJb6Doq3EkaM091eXcnnXmp3L48y5uJMDzJXIyTgAcKoVVVQAR/BT4K6L8CPBS6Po/2i4kmlN1qOo3jLJfaxdMFD3VxIAA8jBVHAVEVURFSNEReuoooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigDL8Y+CNF+Inh+bSfEGkaZrml3O0y2eoWqXNvLtIZdyOCpwQCMjggGvnT4z/wDBPe41PUF1HwP4i+zJHD5T6Jru66t5sdDHe/NcxOTks0v2lTwBGvWvp+igD8x/iv8ADzUvhdE+j+O9FOix6tJ9lEGpxx3OjauTkLHHcHNtKzbSVimEUxAJEfGaufDD4w+Nf2bZ47Xwnr11pum27Kr+HddE2qaNsAChIQWE9iAowot3MKk58hhX6Ra3odl4l0i50/UrO11CwvI2huLa5iWWGdGGGV0YEMpHBBGDXzJ8Zf8AgmtZXFoLj4Z6z/wir24Ozw/fq13ocwJZikYz51nuyFHlM0KAZ+zuc5q5PKbfwJ/4KSeC/iRcafo/i6Nvhz4qvSkMVtqlwkml6jO2wbLLUFxDMzOxVIn8q5YKx8hQM19FKwdQRyDyCO9fl38WvAGtfAnUDpvjrSY/DsOostmlxfFLvQdVkcHEUV2yiJyxyFiuUglbacRsME3Pg78aPG37L96I/CeqeRpKoqyeGdYMtxoYUYI+zhf3unswyAYN8Pzlmt3OGCsO5+nFFfPX7Pf/AAUY8I/Fqaw0fxVCfhz4wvZFt4dO1S6SSx1SY7RtsL4BYrnLEhYyI7ghSxgQV9Cg5pDCiiigAooooAKKKKACiiigAooooAKKKKACiiigAr5z/b6/aab4ceG/+EH8P6lNY+LPEVmZ7u8s8tc+H9MZ/Ka6QD7txK+YLYMQDLvkw628i17B8cvjLo/7P/wt1bxZrfnyWemRqI7a3Ctc6hcOwjgtYVYgNNNKyRopIBZ1BIGSPzY0nwV46/bK+PFv4RuNWm/4SDxaf7W8beJdJiXyNCtUi8pvsfmZVVRXFlZht7eY0t06TFLgs0B6N+wP+yNH8cfifpPjLUrW1tvhj8Lrz7P4a0lYVMWs6xaloftDL90W2nspjhXBY3azS5XyYy/6G1j/AA/8A6P8K/A2j+GfDunwaToOgWcWn6fZwg+XbQRIERBnJ4UAZJJPUkmtikAUUU2SRYo2ZmCqoySTgAUAfBn/AAVU+Mces/FbR/Cq3EQ0zwTYtql+WClEv72Ka3iO4Hcjw2Iv2YcDbexNzgY9r/4Jf/BFPhL+y9Z6xNb3Fvq/xGuB4qvUnL+bCk0MUdpEyvzG6WcNqrxjhZRLjrmvhGw0XWv2zPj3puk61p+3UPi14gW+8RWrExtZadJGJJ7R5Yh8rQaPbpZ7+N05XkF81+vCqEUADAHAA7U2LzCiiikMKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAK+If+Cz/AMWJYvCHhT4e2mWj1eSbxFrAADJ9ls9i28Tj7ylryaCZGUgk2Dj1x9vV+NX7fnxvX4lftDfEbxJdtHFp+k3l3o8DTqEa2stKL25Bbk7DcrfTA9cTjI+XFOO4me4/8EWPgzD4x+N/jz4lXELPbeEYV8LaWzHpe3KxXV+xUjOVgXTUVgePMuFxX6SV88/8EpvgzefA7/gn/wDDXTdVt7q11/WNNPiTWYbqPZcW99qUj300Mg67oWuDDzyFhUcYxX0NSGeN/t6fHG8+BH7NOt3miyqni3xAV0Dw2pkCN/aF1lElHqsCeZcvjpHbSHtXgH/BGb4T2Ot+G/EXxaht4zpepY8HeDZW2u50XTn8mW6D/ezd3kcjHP347W2fkkk+Xft8eOdY/bX/AGwtL+G/g7Ur2GGG8l8G6fNAny2cocSa9q2GyjfZreEWkZdQfN+0xglZyr/o18N/h7o/wj+Hmg+FfD1lHpug+GdPg0rTbRCSttbQRrFEgJyTtRVGScnFAG1RRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQA2aZbeJpJGWONAWZmOAoHUk18i/tHfGO81a9bVbGwn1XVNTkj0bwto8bFJNRmmYtDCN2DGZQv2iZztEUEIL48hifYP2m/H0ZW38HwrFcSalF9p1SFuVNmWKJEwz0nkBUggq0UVwD2rhP2Mfhw3xL8YXXxa1aMS2ASTTPBUbh8C0Jxc6qFY433jqBG23K20UZVsTyAgHqf7M/wEi+AXw+NncXX9reJNXm+369qhXab67ZQCEH8MMahYok/hjjUEs25m9EoooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigCvq2k2uvaZcWN9a297Z3cbQz288YkimRhhlZWyGUjgg8Gvlf40f8EybMwrc/C/U4/Dyxq27w7qcss+kyEsz5tpTvlsW3MBhFltwq4FsGO8fWFFAH5Z/Fr4Z618NpJdL8beGbrRV1NjbmPUEjutN1DO7CxXIzBNuCsRE+ybauTGvFavwW+PHjr9mO/MPhPVlvNFhCQt4Q8QXEsmkxImAFtJxvn05tq42hZ4ACcQA4I/SzXtAsfFWi3Wm6pZ2uo6ffRNBc2tzEssNxGwwyOjAhlIJBBGCDXyn8W/+CZv2LbdfDvXLqO2jRY20PX72a8REGP8Aj2vZPMnib73yz+fGeFQQjLU7k2PS/wBn79vjwH8edbtfD7XFz4T8a3SF4/DuuBILq62hixtZFZobtQqliYHcopUyLGTivbK/KX4g/DKbw9qc3hHxd4fazur4sRoms2iSLfCPaxlg5aG5C70PmQMxQkBvLcFB2/wL/bT+IP7Ot0tjDcXXxI8JKR/xJdb1LGr2S7huFjqM2fOwN2Le+bJJUC6iVQpPQpH6R0V5X+zh+2X4E/aht5YfD+oXFj4gs4ll1Dw9q0BstX07KoSXhb/WIC4XzoWkhZshZGxXqlIAooooAKKKKACiiigAooooAKKK+bv+Chf7RWo+CfC9r8PfB+oyWHjTxlA7XF/at/pPhvSh+7mvox0+0SOy29sGI/eyNLiRLWZaAPnb9v39pez+KPxJXVLUXereFvh1dz6NoFhZxlp/EPiG4kOnPJAh/wBZIsjyadbY25luL19xjRHr6h/4J7fsqXn7MnwSWXxSNNuviX4ucap4svbMEwpOcmKwgZiT9ls428iIDAba8pUPNIT4P/wTI/Z+h+K3imy+KN15I8FeCjNo/gaxtiBbXN1Er2d1qIx96KFFeytgcDC3coDrNA6/eNABRRRQAV88/wDBTb4mHwP+zHcaLFNd29x49vU8PGWCIyGO0aOS4v8AJBBj3WNvdRrIOVlkixgkGvoavzk/4Km/G21u/jZrTXMm/Q/hboy29wnlsrfa5lj1O6GejAQQ6Uqkd7mVem4EA6f/AIJF+AF8Z/Fr4h/EKZYjH4fWPwnZESnzPtUyxahfs6g7ceXJpkak/MpgmHGefvSvFv8Agnl8ENS/Z+/Y58EaDrwk/wCEpubNtZ8Q+ZgsNTvpGu7tMjqsc0zxqf7kaDtXtNABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQBxv7Q3xhs/2fvgV4u8bX0Utxb+F9JuNR+zxEebdvHGSkEeeDJI+1FB6s6jvX4hr8Kbz4z+K/Cnws1K4u9YuPGWr6T4S1WeGYm5vY5biN9Xu1JOd3kJqMzHtywr9Nv+CxnjtNI+APg/wrsWZ/GnjPTVmUOA8VtpxfV5JNvVlLafFEewNwuc5wflj/AIJG/CKH4nft0J4juEW4t/hnoF1qmGYhra/1FzaWcv8Atf6PFrMZzwAynGeRS2uLqfq+qhFCqMKOAB2rw39v/wDaoP7MHwQlbSLi0Xx14pZ9L8MwTDeq3BQtJdyJ3gtog0zk4U7Fj3BpUB9wklWGNndlVVGWYnAA9TX5S/Fie+/4Kkftw6bpWi3Wp2+ia9ZPa2t7FO8L+H/CVvOj3l7GjnEdzqM3kxKdm7a1sHUi0kUJDPor/gkb+zpBpHh2++KF5FJLLq1t/YHhy4neSSa40uKXdNfF5Dvc3tyhlDsW3xRW7hiHr7Sqn4c8O6f4P8PWOk6TZWum6XpdvHaWdpaxCKC1hjUIkaIoAVFUABQMAAAVcpAFFFFABRRRQAUUUUAFFFFABRRXxl+3Z/wVO/4UN48uPBPgeDRbzXtLO3V9T1dJms9Pl2Ryi3ihj2tcSeXIrOwdY4t6As7lo1APs2ivzd/Za/4K+eOLv9obRPB/xEj0LW9M8UXkVqJ9M0ObS7rQDPJJFDJIPtFwk0RnjaFgfKeMgsTJgqP0ioAKKKKACiiigAooooAKbPOlrA8kjrHHGpZ2Y4VQOSSfSnV5j+1f4nj0r4Zx6OwlP/CXXY0iTYuc25jkmugTkFd1tDMisOQ7pjmgD5n+M2pal8ctch8M2rXWm+IPi5eppkklvmO50rT5Yy88iudyxy22lxTFSQUN1Kq4xJg/begaDZeFtCstL021t7HTtNgS1tbaCMRxW8SKFREUcKqqAABwAK+a/wBivwO3jP46+PPH93HN9l8On/hCdALoyJIE8u41O6Q52uJLkwWpyDsOlEDG5wfp+gAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAMfxx8P9C+JmgtpfiLR9N1zTXdZDbX1slxGHU5VwrAgMp5DDkHkEV8m/G3/gmvf6P5174Ev5tW09QW/sfUbkfb4FAOFt7uQET4AVVjusMWYlrpVAA+yqKAPyV8deAzpPiWPS9f0rULDVNDl+22sF0sljqmluhKC5tpI2EkXzEgT28hRsHDsDXsnwR/4KP+OvgxYW+m+LLS4+Kmh26lVvIHhtfFMSAPgGNhHa37Z2LkNayhVPyXEhy33B8Vfg54b+Nnhv+yvE2lw6laqxeF9zRT2khUr5kMqESRSBWIDowYZPNfH3xy/4JueJ/C0l5f8AhS4/4TnSWIdNNuGitNZtwMfKkhZLa6BOflf7MwVRmSRuoB9e/CH43+FPj14XOseEdatdYs45PIuFQNHcWM21WMFxA4WW3mCspMUqq67hlRmuqr8jbKS88IeNZtTtZfEHh7xFo7rbS3MDT6Prdgo2OsUyyKGaIjawjnR4HAUrvU8/RHwA/wCCoOveDEttJ+JljJ4q02GPafE2jWuNUQAKN15psa4lbAYvLY7tzMAtpGvQA+6qK5f4RfGnwn8e/B0XiDwbr+m+ItJkby2ns5QxglABaGVPvRSruG6KQK6E4ZQeK6igAooooAKKKKAOT+Onxo0X9nn4Sa54y8QPN/Zmh2/mtFbqHuL2VmCQ20CEjfPNK0cUaZBeSRFHJr817Hwb4y/bH/aIuPCn2q5s/F3jwrqXj3XdMl81PCWjKJIxa2s5ChWWN2srMhMvKby8MbYmz2f/AAUS/aeb4ifF68WAzXHhH4W3QsNHtrOP7TceJPEk4a1Y26ISZJYTK1lbxgK5u5bgniJWr6q/4J+fsuXf7N3wdmvPEkNofiL44uf7b8UywSNMlvMyhYdPilYktBZwhIEI2q7JJLsRpnFAj2fwn4U0vwH4W03Q9E0+z0nRdFtIrGwsbSFYbeyt4kCRxRooCqiIqqFAAAAArQoooGFFFFAFfVtVt9C0q6vryaO3tLOJp55ZG2pEigszE9gACc1+R+jHVP2sP2j/AABpN7bT/aPiF4vg1jUre6QyJFZrK2tXUMvqqWVtaWOGGA0qDkYFffH/AAUy+IH/AAiX7LF9ocU8UV78QtRtPCcavGz+Za3MmdRI2kFTHpkd/NuzhfJzzjB+c/8AglF4Jk8Y/tYeNvF3lzRWfgvQV0NWI3R3F3qc8d3KhPZoLWysDj+7ec9sPoLqfoZRRRSGFFFFABRRRQAUVkfEDx1pfwv8B614m1y6Flovh2wn1O/uCpYQW8MbSSPhQScKpOACTivy5/ZM/aO+JnxS/a6+Gvib/hKPE0d58QNQiudR8OX+t3M2mWlrc2011JbR2z/u1MFtHhSiKS8IZslnYgH6u0UUUAFFFFABRRRQAUUUUAFFFY/j/wCIegfCnwhfeIPFGt6T4c0HTUEl3qOp3cdpa2ykhQXkkIVQSQOTySB3oA2KK+P/AIt/8FgfCvh2SWHwR4Z1XxescgQanfzf2LpU3LK3lSSI88oBXh0tzEwIKyEV56n/AAWF8dNqccjfDXQfsXR4bfU7y4kyP4RKbVEz0/hP4g0AfoFRXzj+yp/wUp8JftIeM7fwlf2N14S8XX0Mk+nW11Ks1lrgjBaZLS4XG6aJfmkt5VjmVQzhHjUyV9HUAFFFFABRRRQAUUV4f+0P/wAFA/h/+z3rd7oc1xeeJPFWnxrJdaPo6LLJYK4BU3UzssFtlSGCyyLI6nKI9AHuFFfGPw7/AOCy3h7VfEsdv4u8C+JPCuj3M4gXWLW6g1e3sSc4N3FCRPEpO0b0jlRd252jUFq+zI5FljVlZWVhkEHIIoAdRRRQAUUUUAfnF/wWX8YW2o/tB+EdPTK3XhDwpeTOWUFWbVby3SPbzwVj0m5B4ziVcHlhXT/8EK/CCt4Z+K3iw7hLfazY+HjmPG9bOzW5yD1ID6lJHjoGhbuWJ+e/+CjfimbxZ+1V8TL7z5JrW31KDSLVGkLCNbPT7fcB82APtF1cHAxznvmvbv2Fv2lrT9kX/gkd4P8AFVxaR6h4o+I2p6xqXhjSt3l/2rJe6jdz2kkj4JjtUtPKlkmIJSFOFZykTV0J8zpP+Ct37ZFvpGjXnwn0WVbpbqGJvGbW6NNMltNtNvpEaKcPcX2QrodxFuxBT/SYmHsn/BOn9kqX9mj4RXGqeILVV+InjySPVfErkpI1m20+RpyupZTFaoxQbWKNI08igeaRXzj/AMEy/wBlD/hobx+3xu8dWs2sadp9+954Ymvpdx13VDITPrLxjAZI2AitS4AHlu6Rqkdo4/RKkPzCiiikMKKKo+JvFGm+CvDt9rGs6hY6TpOmQPc3l7ezrb29pEg3NJJI5CoqgElmIAAoAvUV8lfFH/gsf8NfBOrJa+HtB8bfEKF1Li/0K2tY7FgATlJbu4g8wEDKtGHV8jaTmvY/2Xf2v/Bv7W/hy8vPDE19bX2lGIajpOowiC+08SgtEzqrMrRyBWKSRs8bbHAYsjBQD1KiiigAooooA8h/bv8A2l2/ZI/ZV8V+NrWCG81u1ii0/QbSb/V3eq3cyWtlHJ8ynyjcTRGQg5WMSN/DX5B/BP4S6p+0V8bvB/w/tdQurjxF4uv3bVNYctJNb24c3erX4kKvtkKvKkbuNpuLi33Elufsf/gt38Vftnj3wD4JjmTydBsbzxZexEci5mDabYH1IKTamcdMxA4yARzn/BE74eWdx8d/id8Q75FtbbwXodr4ZgvZJNsKm5I1C9ySdg2pHYksMHGd3AXFdBdTH/4K9fBTwj8DtU+H+l+DdLtdCh8N+DJtNigtP3fk7tX06OwYsTy4lmvpNxJZpGZ2LNzX6nV+UvhyHVv+CjP/AAUU0fUbeG8vvDsPiOy8UXcrZ+z6Doek3Cz6bGwbaN15cwRsYuWDTXJ+ZbdxX6tVIwooooAKKKKACiiigAr57/a28Uw2/wARdLWYbbXw7pUt5eO+Cvl3D9R/tCOyuOcfxjHUivoSvmv/AIKCfAHxR8WfAHia28F2t5ca94s8PT6IjxmFYbV1gvBE8zSyLiMtdFTsVmHXa2AKAZ6B+xF4Rbwd+yd4EiuNPk0vUdU0xNc1O0k3boL+/Zr27U7uc/aLiXrzXqlNjjWKNVUbVUYAHYU6gAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA4f41fs6+Efj9pSw+ItLjlu7dClpqMB8m+sckH91MPmUZAJQ5RsYZWHFfGXx0/4J0+MvhWLrUPDz3HjrQIUaTNvGkeuWqjk77ddkV0AoJJgMcrfKqQO3J/QWigD8j4o9c+G3je613TdQ8QeDfFVuPsk+taayw6hGdvyx3UMqtFchQcrDeRSKpIKhThq+nPg3/wVcuNFtIbX4peHZJIVyH8SeFbOa6twoDtvuNOy9zBwEXEDXQLMSSi9Ppz4w/s7eFPjhZn+2tOVdRWPy4NUtcQ31qOcBZccqCc+W4aMn7ymvkP4wf8E2fFngaea88Ly2/irTVYsvkqtrqtupZcboWIguNo3MWje3bgBY3bGQWx9ueAfiJoHxU8L2+ueGdb0nxFo10WWG+027jureUqxVgHQlSVYFSM5BBB5FbFfknoc/iL4deOdSvvDeta94O8aRrEuqyWLmz1IfIfLN9ZXEbR3BEbkobuCTAbKMM5r6P+BH/BUfVdBsrXTfiRpJ19I8RPr/h60ZLrA6yXOmkl8gDLG0eYsxOII1HAM+3a+ff29/2kJvhZ4Mh8J+H7ySHxZ4qQoZbYk3OkWBYRyXSAdJ3Z1hgBI/eyeZh0glA63XP21PhvYfs8+IPidpvijS/Efhjw5bNLcNpd1HNM8+B5dmELArdSO8caQvtcySouASK+Arq38Wftr/tBpoBml0zxh4+ZrnWLizn3Dwto8OIZ2gkbIDW8M32aEhCr3l7LKUCmchgerf8ABNT9meP4qePLb4i6pb2v/CIfD+6uLDwrbxEmHU9XXdb3eo9fnitR5tpBuyTIb2Ug5gcfflZPgPwNpPwx8EaP4b0Cwg0vQ/D9lDp2nWcIIjtLeFBHHGuecKqgDPPFa1IAooooAKKKKAPhj/grF4/XUfid4O8KxyLING0u61a4gaMHyZ7xvsVtOrdQwtI9ZQ4xgS+9d3/wRz8AP4c/ZCm8U3FnNY3fxO8Sal4qMcj782zSC0sXBBIw9haWbgDpv6DpXyR/wUh8aax8Tvi38Sm8O3C6hrF/er4P8LREBCLvEOlxQ5zg/wDEzurw7mI27D0Gc/p98GfhnZ/Bb4P+FPB2nsz2HhPR7TRrZm6tHbwpCpP4IKYup0tFFFIYUUUUAFFFFAHgf/BTXxjJ4V/Y18VWtrqEOn6p4jEOjWW5wss5lkXz1iG4ZkFstw464EZYqwUqfhH/AIJvaDd+Nv8AgoF8OViuJFh8OabrfiCYBP3ckUFtDpyx56A79VDDHOI27Zr2b/gsN8XFv/if4X8I296si+GdMk1m7s2hVlF5fM9rZTbyCQyW0GrIVBHFyhIPykfMP7Mv7S998Cb3xR/wjFrcJ4ivLKTSJdVvdPu1h0SzcRzy39vL5PkSgN5aeV5wcSGNihjANUthH6Hftg/8FJNB/Zu8TTeEvD+kt428dW0cU97Yrdiy0/RIpOUa9uyjrG7LhlgRZJmDIxRUdZK8d8Cf8FrrfR9cVfHvhvT49ExvuNS8O3cl7JYLkbnNsy7riONdzOYGaUAcQN822h+xr/wTXs/jmkPjr4oLfah4ZmumvtE8Py3E6f8ACQOZfNOraoS++bzj9y1cmNoyXuPPeULCz/gqf+yVo/w6l8P+NPDujWOj+Gryb+y9Yisw0EGm3rBBp90kSYjjWR0Ns5GMyT2pwfnNHkLXc/QDSdWtdf0q1vrG6t72xvYknt7iCQSRTxsAyujLkMrAggg4IOasV8A/8EYP2jm0291j4G6hNI1ro1g2v+Dt+SItPWVYL3T1wuAlpNLbSJubIi1KOJFC29ff1SUFFFFABRRWN8Q/iBo/wo8C6v4m8QXyabomhWkl7e3LIz+TFGpZiFUFmOBwqgsxwACSBQBy37TP7Smgfst/DVvEGueddT3U62OlaZbFftWsXjqzJbwhiBnajuzsQkccckjlURmH5kftSftJa58c/Fem614wS4vNQiuBDoHhvSY5tQjt7p1bZBY2yruu70oWBnCBwvmEGKIkVF+3J+0vffFP4kTeJL2y1KbWLqZdB8L6HAn2i6t4pplENpFEpINzcyiNptnLuscRLpboR9if8E4P+Ce0nwOlHxM+IllazfFTWLJbWC0EouIPCFlj/j1hYfIbmQYNxNEFV2ARBsQM9bAeU/s5/wDBJHxd49uofEHxS8QT+C7Fm86Dw3obwXeqTbtjA6hfypJGjY3KYbNBsIBF1IOB9HaB/wAEq/2efD7zS/8ACqvDOqXVwAGu9ZSTV7pcdCst00jof90ivSvj5+0N4X/Zt8Dtrnia6mVJH8mzsrSE3F9qc5BIhghXl2IBJPCIqs7siKzjy34D/wDBTHwH8bPiBZ+Fbqx8QeDdf1Rymm2uuW6Rm+bbu2ZjdxFIRyEl2FsjbuPFSB57a/8ABJi48KftC6L4k8NfEObS/Beia1Y61b6DPp9xc38DWzBvJS/N2CY3HmIfMhdtkrIzOrMG+zKKKACiiigAoorh/wBoH9oDQv2c/AT65rTSzSTSC2sLC3wbnUrggkRRgkAYAZmdiEjRXd2VFZgAeD/8FDv275vgrqcPw78HTbPGWpWS3+p6mArL4bsXZkjZVYESXlwySLDGQVVYpZX4jRJfir9lX9lHxZ+1r4qv9J8LTQ6Jomi3RbXfEd6j3a211LiWRACwe61GQOJGZ3+QOryszOkb8d8U9U8V/Gz4s3Vn4djW9+IXxI1yaKG6JMtraXU4XzbqWQgkWljbxpGpbLeVbxKqnIU/oL4V/ap+BP7BPwL8P+AfB/iH/hYGpaTB9jtdI8Myw6xretXSrumnuPJKxRSSNueSWZoogzdVGBVbbAfP37aP/BOnwH+xz8MPCviTR9T8Ta14jutbXTdQ1LXNT8+a/t2tLhvLWMBIkAljjOI0XILbtwAx9Xf8EsdbvNY/Yc8IRXchl/sefUdHtmxjFvaahc20KAdhHHEkeP8Apn26V8a+O/HvxC/4KkfHiHSdN0mPT18P+db2tlG/23TPCizKqtealcIfKe7MTZS3Q7zvVVGwTzr+kXwK+D+m/AD4P+HfBukvNPZeH7JLUXE6oJ72TrLcS7FVTLLIXkcqoBeRjgZoYHWUUUVIBRRXC/tG/tD+Hv2Yfhbd+KfET3UkUbra2NhZx+bfavdvnyrW3jyN8rkHqQqKryOyRo7qAfjD+0Fq9xqHiz4pXFszXMzeMfF01uZFyGc6zerEfoIxGvJ6KK9g/ZD+BnjD9uzx1oPhbWGhsPCvw50e00DWb/RPNh03R7WBkY6LYMZWcTTBIfNbc0irHmRvlgjPhuqaFfeLNMuNBVhc614guf7N857lkE1/f3iwEtIuWy13cLudRnBJAyRX7Wfswfs4+Hv2TvgfoPgTwylw2n6LAFlurmQy3WpXDfNNdTueWllcs7HoCcABQAKYjsvD3h7T/COgWOk6VY2mm6XpdvHaWdnawrDBawxqESONFAVUVQAFAAAAAq5RRUjCiiigCtrOs2fh3SLrUNQuraxsLGF7i5ubiURQ28SKWd3diAqqoJJJAABNfkn/AMFBv+CgFx+11qa6fo7Sab8NNJukuNOW5hdX1x1YeVqE8ZG7YWKG1tyhkLmOQgyvEkP0t/wWa+PE2neDtA+Fum6g9oPE5OreJzbyfvf7JgYBbRwDuVLuf5C3R4ba6TnPHif/AAS1+A3h/wAXeK9a+NnxAvdI03wP8M7w22iy6nfpHZzaoiZuNRmdz5flWqzLDCS2PONw5UGK3cUu4HQ/sqf8EcNS+LccfjL4vXuseG7O8gJ03wpZzL/aIR0OJ9TuW3gXGSGFvb7ViKAPLNllXmv2Cd3wN/4KOaJ4R0PVpdWs31DxF4Q1G5EqzLd2tks88JfCgLIrww7iuNrSMowpbPsP7c3/AAVe0UfDnXfD/wAK9QmmN1bGC58esWtdC02JgwlNjdf8vV1sH7t4swKzZ81njMDRf8Eo/wBivVvD3i6H4veJYNQ01G06+s/D1hfRyJeXgv5re4utTuUlJeN5GgVYkYLIsbymTmRUjQH3nRRRSAKKK8h/bI/a40X9k34bteXElrdeJtWjmTQtLkl2fa5I1BeaU/8ALO1h3I00p4UMqjdJJGjgH5p/8FXPFD+JP21/H0k11G1xozWOgW6hApjtYNOgvlU4+9ibVJ33Hn95jkKBUPwu+Kt5rH7Pt98Afh3pOsat48+JGu/8JD4qkW4SO38stDCtnEUk5WS2s4GmVwsQtzNu3FzGPEviD4muviN8RPEvinVrm81G81+ePUpdQukK/wBoLJAk6zxIx3JAYmjEanG2IIuMAY/Vf/gkX+z54f8Ahp+yL4X8dWumi38U/F3R9P8AFOtzyP5skX2i1jkhs42/hggjYKqDA3GR8bpGJoR337Dn7INr+yF8Jn0+4vI9c8Xa9OdR8R6ysRjF9ctnEcSkkx20Kny4o8naoJOXd2b2iiipGFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQBx/xi+AHgv9oDRYbDxl4c03XobVjJayTx4uLFyMF4JlxJC5HG6NlbHevmL4tf8EtLqzmubzwLrsV+khDLpniCRlki+bpFexKSFCdPOhmckfNJycfZteC/t6ftJXPwb+Hsfhzw3dSW/jjxhDNFYXEcav8A2JaoFFzqT7vl/ch1WNWB8yeSFdpXeVAPz31/w94eh8X6hf6rp+kW2seFNUm0+a7uGgZrC7gVA3l3K4jk2+aArqcq4dcLIrKvafsh/HvWv2Svilr3iSKw03xp4d8a2VhHcpBIkV5bRWvmhJbO4AMVxG/nO/lOyKXdnEilnDemf8Ezf2V9O+Jviv8A4TrUNMs38C+B5ptI8KWM6ecl9qEcrC61Biww4gk3wRtkkzG7dslYWH0Z8Uf+Cc3wv+JHiPUtetNLvPB/ibVI9k2q+H7k2rMc5LtbMHtJJD0LyQOxHfpigJvhX/wUS+FPxOurKwm8QN4Q16+8tItJ8UQnSriaZ+kMMkn7i6cHg/ZZZlz3Ne3qwdQykMrDII71+fXxU/4Jl/EvwDbSt4XvNB+IWkjzW+yvKdG1ZY8qY49s3nWd45GQWY2a5APOePIfDnhv4hfssSTLpa/EX4UQaaCWhS3ktNGsmkABZY9k+jTN3yN5B7g0WA/WSivzn+F3/BSH4weF7SFZn8M/FDT4YiokurQ6fe3chbq19YedanAyoVbJM8Hd1B9Q8Hf8Febe8to1134XeJFuWJ3N4f1nTtStlXnDbrma0lbgdFiJzwM0rAfZFQanqUGjabcXl1IsNtaxNNLIxwsaKCWJ9gATXz7of/BVD4M6w0azar4u0mR1VmOo+Ctat4YySBg3BtfIJBODtkI75xzXMftj/tyfDXx9+yt4u0fwR8RPBviHXvEFkumJp9hqsM96be4lSC5cQqS42QPK24qANoPpSA+Kf2cbDWvjd+1t8C9MvLcJqWr+KZfGmuvGhmjtfsy3OrTvznCtfXUEQZjw0wI5C1+w1flR/wAE3vid4V8Cftv654m8a+NvCfhXTNC8Bpp9kusapbWC3VxqGo+ZK0fmMoO1dPjUhc43rnGRn7t1X/goj8GdJhMjeObG6ULu/wBBtLm8JHXgRRtmqYHtVFfN93/wVQ+Ftxpr3Gi2/wAQPEUiruENt4P1GzZ+MjD3kUEfPqXwO+K85+I3/BYKTRdHhuND+GNzayZBuE8ZeJbTRvKU9Cv2MX7M2f4WVPr2pWYXPtakd1iRmZgqqMkk4AFfmF4//wCCt3xC8fa3ceHfDfibwnZ6vJJhdL8EaHJ4k8QW+3DbFJaeNieVJazxzxjqKNx+xZ+0F+2XrJuPE+kakdHuClyLr4nayZrNzwokh0O3LQRTqozte3t/4sMCxyWA+2viF/wUd+EPgS5eztfFH/CZasob/iX+ErSXXplZeqytaq8Vv9Z3jX1IANfPus/8FI/iJ+0z46/4Q34S+G57G6vJBbPPbQrqd1pSuuRPe3YDWOnhdr8ZuzIEIj3SYjrtPhn/AMEfPCdvPZ3XxI8Sap8QPsqANolvANG8NyOrBlkNnGzyyHAwVluJImBOY+w9g/aD1zS/2Qf2TPEFx4K0nS/DjadZrYaFa6fYRx2tte3DpbWrGJF2+Ws0sRbg/KrcHFAan5X/ABe0u+8PePddj1jWZPEWo299PHcX8k8k8t3LExtS0kknzyyD7PsBYsEVVCHbgn1T/gnr+yLa/tbfEfU7fxJYWmp/DnwfLGniKG5QyJreo5WaDS24w0cSlJ7lScN5lrEQyvOo8WbwpceI/Fel+E/Ctl9u1bVL1dF8N2t3NKYpJ3LLE8zjc/koBJPKw3MsUEzAEjB/ZH9nf4DaD+zJ8GNB8DeG/tj6XoMBjFxezedd30zu0s9zPJgb55pnklkbADPIxwAcB7CO0HFcv8a/hJpXx5+E3iDwdrXnLpviKyks5ZYdomtiw+SaIsCFljcLIjEHa6KccV1FFSM/C/x5c+Jv2LfjxY+NLexmuvFnwe1dNQntLRGjW+toxJBqtrCsuflubVrny2YEtm2kHKJj9xPD/iCx8WaDY6ppd5a6lpmpW8d3aXdtKssF1DIoZJEdSQyspBDAkEEEV8Lf8Fbf2Z5bHVIfihpVk1xYXEYtPESr0s5EVRBelcZKMiCGTJ4225C/fJ8//wCCb/8AwUO039lLw/J8OfijrU0fgEahjwX4jkjL2vh20kZVTSLwquYbaBifs9y5MSwEJIYRCnmU9QP01orN8I+MtH8f+HbTWNB1XTda0m/jWa2vbC5S5t7hCMhkkQlWUjoQSDXK/G/9qP4dfs26Ot9468aeHfDEcwb7PDe3iLdXrKMlIIATLPJ0wkSsxyMA5qQO8r4d/wCCtPx43+JPC3w3064bdpfk+MteRCcFUlaLSraRcYZZbtJbjIOU/svoCymtL4y/8FgdL0PWINI8G+F766vb+7NlY3Wu7rRtUbGf9AsIhJe3cgyMxtHBgZLOoBr5r/bI8N+PNH+IHirVPHUlnN4t1rRNM1t7K1uZfs9llNQgijjTcwjVWiRCoLDeGbcTIWZgegf8Ee/2bl+Lvxm1742eIIBcaf4JuLnwt4MEiHZNd426nqa7h1Bb7DGQQV8m9BBDrj7o/aP/AGh9B/Zk+GF14k1xnlbcLbT7CEj7Tqt0wJS3iB4yQrMzHCRojyOVRGYfHf7KP/BR74W/sz/sD/Czwno18vjDxboPgrSv7RtrCJrSxgvXtUe4e7vJFENuTOZWkUlplJb92zfKfGtMk+IX/BVj9pSaKxnmTS9P/wBG1fWol3aX4KtiUkNnak5SW/kwjsnznIieYiNIoQ/UC18O/A/j7/gp5+0Trl02qNpVnZyKura/HAJo9AiJSRLOySTKNKwVCqEbQUFxOrnyo5PFviX8NNS/Zx+J/i74d2+sa5NBofiJrO1v7i+luNRCtLHdWlyJpCWSWMSxMpTABTnOST+ynwG+Bnh39m74UaP4N8K2f2TSNGhEas5DT3ch5kuJ3wDJPK2XeQ8szEnrX5G/tzeJpNd/a5+LBtzI00vjJ4YmJDCB4NP0q3UqemN6MSD0bdkUJgfqd+w/8c7z9pT9kX4d+ONS+zrrWvaHbyaulvG0cMWoIvl3kaKxJCrcJKoBJ4Xqep9Urw//AIJteGl8LfsPfD2ONmaHUrCTWISzMxMd7PLdpktz92dete4VIBRRXyH+2X/wU60j4eWWp+G/h3qNnqHiS3vf7IvNZFq1/aaXd7whtLaCM79R1IuRGlrFlVk3CRgyeTIAepfta/tu+Gf2W7KPTNp8RePNTtzNpXhu0kAnlTJUXNy+CLW0Uhi87jGEcIskgEZ+BPiV4W8dftVfCsfFbxf4maO1utXtbKxk+zvFZ6+spzJa6ZA7ArpyKiSeY5Zrl4WkYfuUavc/2Z/+CampfFvxJD44+LQvo9Nv7ttUuPDuoYk1LxbMdnlT645LDykCARWCkrHGsaSPt32qen/8FXvCkh/Zo8PatZt9lsfB/izS7m5jhjGFtrhn0wnH3VSL7csrE8BIWqgPhz9k79i+3/b08feONL/tz/hG7rwRpunH7Ulk1xhr9p3URssiY2R2x3AH/lsnTFfWngb/AIIv+G/Nz438eeMPEWnyMRNoeiyf8I9pNymzaEk8gm7bDfN8tyinagKkAg+f/wDBFPWoND+PHxm0Ga7WO41Ky0fVLK1d8NLHCLi3ndFJzhGMCsQMDzYhxkZ/RKhtgc98KfhN4Z+Bnw+0vwn4O0HS/DXhvRYjDZadp9usFvbqSWbCr/EzMzMxyWZmYkkknoaKKkAoqHUtTt9G064vLy4htLO0jaaeeZxHHCiglnZjwqgAkk8ACvjf9rb/AIK36H8PtMksfhu2n65cXE0VpD4nuY3utGmuJM4ttOhgPn6xeEmMCK1AizIQZw8ZhIB79+01+1r4V/Ze0O1bWJpNQ8QatvXR9BsyrX2qOo+YgEhY4VyN88hWKPcu5ssqt8JeC/ht8SP+CtfxH1rxdca5Y+G/DWlQzaRZ67bQHUtNs2LjzbHSY2ZVuCGQC6vzsEjqscY2xlYev/Z//wCCbniz9qLxU3jz42XWq2Wm6pcwahNpN2iDVfEaq4kWG+B3Lb2IXCCzCq+13RhCAyP+gXh7w9p/hHQbPS9JsbPTNL02BLa0s7SFYbe1iQBUjjRQFVVUABQAAAAKewH4XfCowxaz8JriDdb3DeLfBtxK86tvaZtesDKWBwTuIb5SAOAcCv3dr8NvjNYx+H/jcIZpAV8O/FDThePsCp5dl4tjjlcKAAuYk3YQAKH4wBX7k05AFFFFSAUMwRSzHCjkk9qCdoya/Ov9tb9s3Xf20/Fh+DPwahl1jQ9ZeWwvdRtpCsXiNk+SaMTLnytJiJH2i5Abz8rFGsiSESgHyj/wUZ/aMj+Lvxd+Mvj7QbxdY0jSYmsNEE0gMc32G38qPBH/ACxa6muHXHaRjgFmFfS3hT/ghR4is9WZbjxZ4Bs7OO5luoJ30K51WdXkfcSiSTxCDnLAK7KGdiF55+SP2iPhHH+zVrvj3wL4hmtdat/COsQQahPbwtbpf2rQ6dqLnY0jMv7h5B/rCTs4I7fu9Y3sOpWUNxbyRzW9wiyRyIwZXUjIII4IIOciqYHz78EP+CYfws+Dni7T/FF9Z6n488ZaYuLfXvFV19vuYCJEkR0j2rAkkbImyUR+agGA/Jz9D0UVIBRRXyl+2V/wVG8K/APw/qlr4ZvdL1TVtPVxd6vePjQ9H2MFffIGBuZVO9fJtyxEiFJHhYrkA9S/a8/a60X9lDwGLqaFda8V6skiaB4finEU+qSqBud2wfJto9ymWdgVQMqgPLJFFJ8L/sa/s7eLf+Ck3xx1X4pfFCS31TwOs6Qz3KwPFZ+KHtpN0Vhp8bsWj0u3kDM7biJ5d+TIxkZL37N/7EXjb/goF4lj+IHxM1TWdM8E6peRXF61xAbXVfHdvCrCOBBhWs9LLO2ON0ys5iSFXW4l/SvQ9CsvDOi2um6bZ2un6fYwrb21tbRCKG3jUYVEVQAqgAAADAApiPxf/wCCv11H4S/aW+NuoBGSSBFmO1jmUL4et3QKOi/cKYGM4OeTk/rx+zr4IX4Z/s++BfDaxNAvh/w9p+miNm3NGIbaOPaT3xtxmvza/wCC7XgHT5/2htLuHuLiRfEnhNIL+zEQEYWC5lVJFYEHfIty6McHAiQcZr6//Yq/4KQ/Df4+eDNE8O6h400nT/iXp+nQR6vouqSLp99PMqBXuIYnI82GRhvVoywUOA21gVD6DPpiiqs2u2NtZfaZLy1jt8bvNaVQmPXOcV8/+Pv+Cq/wM8Gq0em+NIPHd9sZktvBtvJr+WHGx57YNbwsfSaWP1zjmpA+iq+Y/wBt7/gpN4f/AGaHvvCfhtrDxF8S/s6uLOXzG0/QVfG241B4gWVQDvW3T99NhVXYreavy3+09/wVu8YfHGK48DeArTUvA82vLLawppKSax4zu4cgM9pb26sIHVN25ohPsDbhLEybq7T9i3/gkBLera+IvjBDNDaJcm+g8JG8F3LqEr7mkn1m4y/2iV3IYxRuR8pEks6yNGr9QPfP+CafxE+JPxi+Fmu+LfHepLqWk69qrzeGJXsltnuLPYoaeNVAxavLvFuHBdokSRnfzQR9IUy2t47O3jhhjSKGJQiIi7VRRwAAOgHpT6QBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAHP/Fb4o6L8Fvh3q3inxDdfY9I0aAzTuF3SSHIVIo0HMksjlUSNcs7uqqCWAr80fHMHiT9uD9qUeFdNuLqx8QeOD9p1jUInQSeGtDtXCvgtuUm3W4MEKAOjX93JKVKLPjvv+CiX7UcfxN8dtY6Zc3n/CI/D+4lVZbNfPk1XV+bcvDEuWlaF3NrboMNLeTNhT5KOfoH/gmt+yNqH7NfwjuNa8YQQL8SfHAhvNcjjlW4XRIIw32TSIph/rIrVZJAXyRLPNcyjAl2hge6/Dr4e6L8JfAWj+F/Dunw6VoPh+zisLC0izst4Y1CooJJJwAOSSSeSSSTW1RRSAKCMiiigDzX4jfsd/C74r3V3da54F8O3GoXy7Z9QgthaX8oznBuYdk3X/bryn4kf8EmPhr428n+ydV8aeDfLUq/9l38N35+f732+G56dtuOtfUFFAHwrrv/AARo1L+11m0b4pWsNvHny11Tws1zKvXnfbXlsO/9wfhXh37ZX7MWvfsu+JfD9hJ4t07xJHq2l311KsVhc27WJiltYoiElurgHf8AaJSD8ozARg84/Vuvzb/4Kpa99t/aunhjkiMVh4d0m2kw3IkNxqc7hueMJ5Jxx/rc+lVF6gcD+yZ+wV4k/bH0DxRr+k+NtF8H2vh/xE+hCC+8MPqzXgjtbaZ5FcXcCpiS4eP7rf6onPOK9s0D/girrZvYzrXxomktckSx6N4SgsJCvbY009wFPuVYewr1z/gkH4SuvDP7Bnha81C1W21DxTqGreIpsKAZkvNSuZrdzjrm2aDHoAAMAAD6apXEfJukf8EcPhbBfW1xq2sePNfkhXEguNUjtVuSepcWsUP/AI7iu1+H3/BLj4AfDbVFvrP4Y6Fql9GAsV14gkn1+e3UfwxvfSTNGvPRCBXvtFIZQ8M+FdL8FaJb6bo2m2Gk6baqEhtbK3S3ghUdAqIAqj2Aq/RRQAV8n/8ABVvw54i1zwB4XvtNs7y40PwvezazeyWkZkliuFhMEDMo5MarcXDng8xoe2D9YUEZoA/Oz/gjf+zrY+OfH+vfGS6uptQstB8zwx4ZRogLdpzHE+oaghYZdixW0SRSCohul+YScfonUVjYw6ZaR29tDFb28KhY44kCIgHYAcAVLQAUUUUAQ6hYQarYzWt1DHcW1wjRSxSKGSRSMFSDwQRxg18WfGb/AII52Goa0NT+HPi+68OO0pM2mavE2oWckZGPKSQMk6DPzEs8hY8HI6fbNFAH5PeMv+CI3xI8Taik03gX4A6jNcqBd3MmtXFtMzcgksNJkLn/AGm+bk9OtetfBv8A4Ita54fgtWvvF3hX4exzFjf2vgXQUW9HBC+TfyhIlPTO6xPAIBGd1foPRTuKyPMf2df2P/AP7LmlqnhXRU/taW2S2vdev3N5rOqKuD+/u5MyON2WCZEaknaqjim/tO/sj+E/2rdAsbfXv7Q03VNHkaTTNa0uVYNQ0/ft8xFdlZWikCqHikV432ISu5EZfUKKQz4/8Ef8EavAum+I0v8AxZ4q8W+OreOSR/7Ov4rC2s5Q6AbXMFuk3DfONkqjPUEZB+q/BHgbRfhp4Vs9D8O6Tp+h6NpyeVa2NjbrBb265zhUUADkk8dSSa1aKACvww+JGpXHif8Aac8WNcSrPHdfEXX3bA6QjxBdRDr82fJtkHp6cV+1nxh+JumfBX4SeKPGOtTNb6P4T0m61i+lVSzRwW8LyyEAckhUOAOtfhJ8PfCWra9ovhfw/Hqd1a+KL+PS9Im1GPFxPHcyvDby3AzjcQZ5HJPuc55qogftd+xDo134d/Yu+EOn39t9jvrHwVo1vc25JPkSJYwq6c56MCPwrpfjL8cPCf7PvgqXxD4x1q10TS43EMbSBpJruZs7IIIUDSzzvghIYlaRzwqk8V81ftS/8FaPB/wfstU0jwF/Z/ibUtHimiutYll2+H9HeIbWVpVO66kRgVMVvlQ6NHJNC+BXhvwN/ZO+Ln/BQTxAvj7xzqmueDdFu1kt7XXtRh26/d2v7tT/AGVYyL5Wm28wTJlljDS+WrNauHWapsBpfGv9sP4mftxeOZPhz4G0XXtBhmaJrjw9pt2IdUltn3Mk2uajHuTR7NwOYYi9zKI5BH5+Wt6+jP2QP+CbXh39m7xJY+LNbvovFXjbTrJrDTZIrJbHR/DUD5DxabZKWEG5NqNKzPIyqVDIjtHXr3wB/Z08E/su/DqHwr4D8O6f4d0WKQzyR26ZlvZ2Ch7i4lbLzzvtXfLIzO5AyxrtqACsrxz4K0v4leCtW8O63aR3+j67ZzaffWzkhZ4JUKOhIIIyrEZBBHatWigD8mPjb+zr8Sv2A/jh4d8RaDrFxJfaLdmPQfEFwEWz8Q2cmxH0y/HCiWRVRXAA3NHHPBhg0cP0z8H/APgtH4N1WyS2+JfhPxb8PNWjcQS3Frp1zr2j3EvQ+TcWsRnCjqTcW8G3v2J+vPGPgzR/iH4YvdE1/StO1zRtSjMN3Y39slxbXKHqrxuCrD2Ir5z1v/gkv8MW06G28O6n488GrCCPM07XnvZmzwMyX63LgAcAAgY7cDD9QLGvf8Fgf2cdFija3+Jdl4gM4zEvh3TL7XGkOcAAWcMvJPQGvM/jx/wWx8P+ANMmm8O+D76OzWRY113xrfxeGdKcFTkxxN5t/JIpx+6a1jLcjepxnudB/wCCT3hmw1Z7jU/iX8XPEEcvElvdajYWyyDjgva2cMv5OOtek/s+fsE/CP8AZf1N9S8H+C9Pt9elL+ZrmoSy6prDh8bl+23TyXAQ7R+7DhBjhRS0FqfHVx8Lv2iP+Cjl/bahqUEnhbwvGVe2uvFmmT6bpCHIIuLXw+XW7uZY5IkdG1J4SjPvhYDKn6p/Zc/4JzfD/wDZh8UP4rX+1PG3xEng+zSeLfEsy3epQwnd+4tQqrFZw4cqUt0Teqp5hkKhq98ooGFFFFAH4/8A/BXf4I6p4W/aS+IFvt8m0+Itguu6NcQW+1dotYrO7h7K0sVzFFOxxyL6PPzc1+oX7LHx8039qT9nPwX8QtJaMWvizSYL54VlWRrKcrie2crwJIZhJE69VeNgcEEVh/tlfskaT+2D8KP7Du76fQ9c02Y3uha1bpvk0u62MmWjyBNC6O0ckLEB0Y4KuEdPzbeT9oD/AII/fEPxNNHqehW/g7XLsSvJq2mXN14M1aRmGLyGSGRZNIvnXCSxSlo5pBuHnH96GB+v1cz8X/jN4W+AXgG+8UeMtcsfD+haeoMt1dPjcxOFjjUZaSV2wqRoGd2IVVZiAfzfvf8Agut44+KOnx6b4L0/4M6b4gZhuW112/8AFU0y7eVhto7azbzAxHJZwMEFT2veFf2Fvjd+2l8WY/GPjq81Tw3atIzRa74hCf2jYW8oXdHouljctgGVVRnuSkmVUvFORuKAg/aG/bb+IX/BRjxl/wAKt+Ful3+l+G/EkTCKwZja6lrdmOHvdSlGTp2ksSAwA86dcRqJHma2X7R/Ys/Yg0D9j3wZsjuB4g8X6lCker69JbLbtcBeRBbxLkW9qhJCRBmIABd5Hy56r9m39lvwf+yt4KOj+FrKZri7Ky6pq99J9o1TXJwD+/up8AyPycAAJGDsjRECoPRKAPij/gqZ+w5efFCaT4jeF9Nk1S8TTksPE2l2kDzX2oW0DSSW11bRqf3k0Hmzo0Sr5s8MxCMXhiik8h/4J/f8FNV/Z8+GNp4D8VW+reOPCfh5vsei6/opF9faXbq7J9hv4Sysfs5GyOSMBzF5aPCrRmSX9NSM14b+0H/wTi+Dv7Suvya54g8JR6f4qeNox4i0G7m0XWORgbrm1aN5MdhKXUelAHLp/wAFg/2fZbKSaPxhrUwhO144vB+tSShv7uwWhbPtiuS+Kn/BZrwX4Y0qebwx4U8UaxGqRvFqPiCP/hFdKwzYy5vFF6oHTKWbgnA9xZl/4I1+CbjU45pPiP8AF+S1j4+xnVLDyyvdS/2PzsH/AK6Z96774Rf8Eu/gd8GtYXU7HwPb61qw2t9t8QXc+sOrrkiREuXeOJ+fvRIhp6BqfJuofG79oj/gogtxpvg3SfM8Mzs8TXawTaF4UaJt4HnXsokn1IfLJEws0eFjt3ooYNX0Z+yN/wAEuvD/AMBPHMPjrxlq/wDwsL4g28YjsbiSz+yaR4dABU/2fZl5DFIUwrTSySyYDBGiSR4z9TUUgCiiigD8WP8AgsL8YL7xV/wUC8XW8V1vtPCvh2x0ezUINu2RpppiPU+crKSeQYyOlcZ+yP8AsMeI/wDgob428R+GV1XQrPR/BlrY6jcnVrCW4SRriR/JiiMUiOhJtpmZ1kUgKo2kMcO/by+DXjDwf+1R8RbjXIdQkuNX1u8uIpprU7ZbRpZJ4RB/fi23LcrkBiwJVgQP0O/4IpfAi++Ff7PniLxDqFn9mbxxrK3Wnu24yXGnwW0NvDId3IR5EnkQD5SkisOHqriPB73/AIN9b46osdrdfBFLPeX+03XgeS4mjJ7iPz13Ec/8tAD3Bya9c+HH/BEjSXji/wCFkfEvxN4xhXKPpWkWkWhaTNEQR5bIDNcLjPDR3EZ4Ffc1FSM5L4QfAXwT+z/oEul+B/Cfh/wpY3DiWeLS7GO2+1SBQvmSlQDJJgAF3JY45NdbRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAV8z/APBQD9qCXwTph+Hnhu6uLfxJr1okupX0EnlyaPYyu8aiJgc/a7lo5YoSMCMRzzsf3Kxy+pftQ/tE2P7NfwybWJrb+0tX1CcafoumiTy/7RvHVmVGfB8uJFR5JZMHZFHI2GICt+dfw5+G+vftr/tA3HgZdYuJLq72eIfiB4ntomieKKQpGfKx/qZ7mOEWtortmK1tpJBv8pY3aA9Z/wCCa/7LrfFb4h2fxM1S1sYfAHgky2HgzToWBj1DUY3khn1IqvyiC2UG2tkPV1uJivFu4/QGqPhnwzp3gvw3p+j6PY2el6TpNtHZWVlaQrDb2kEahI4o0UBVRVAUKAAAABV6kAUUUUAFFFFABRRRQAV+Mf7ffxfbXviZ8WvEkMbRl9X1e2CSt8qNpzDRwwPZWNi7Yzj94Txk1+zhOBX4U/FG1uf2j9P0nT3Y6Xe/FK801WlC+Ytpc6/q6OzFSQSFk1AEjOCPbNVETP2U/ZI+HN58Hv2VPhn4S1Iq2o+F/Cml6TdkHIaaC0iic592U16FRRUjCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKK+PP2/v+Cmdn8F9M17wr8PtQ02XxZpI8vXfEV1F9o0fwUCM/vQDm6viP9XZRZfJVpfLUpvAM7/gs7+0RocX7Nvib4PaT4it7f4h+NrCFI7SKFrprG0e4jUy3KoR5ccgDqoc/vNsgAYK+PzjfR9Q8UeKtL0XQdJ1vxF4l8RalFY6RpOn7UuNUuUP2ny1klZIo41jhkkkklIRYo3Zg2Ajel+Pv2efEHwp+Dfh/wAWeLhcaX4m+J1zPq8Gn6hI1xr1xbxmNnvNUnLYNzIJrf8Acqp+zKEi3yHLD1v/AIIu+B5PF/7Xura400Mlt4D8GsssUkYLtdavfbYZVbsUh0i4U8fduR1zVLYOp9Ffsbf8EvrP4e32l+Mvik9r4i8ZWUiXVhpEMnnaP4ekVQEZfkT7VcJjiaRAkZC+TFEVLv8AYFFFSAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUANSFY2ZlVVLdSB1p1FFABRRRQAUUUUAFFFFABRRRQAUUUUAc78RfhB4T+MGmw2fizwv4e8UWdvKJ4oNW06G9jjkGcMFkVgGGTyPWt60tYrC1jggjjhhhQRxxxqFWNQMAADgADjAqSigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKx/iF4/0f4VeBtW8SeIL1NO0XQ7SS9vbllZ/KiRSzEKoLMcDhVBZjgAEkCtjNfnj/AMFCP2xNG+KVx5Frqwt/h/4Nk/tZtQWZltdUuYTlbwhSPMggbDW4JIluAkqK3l28jAHnv7SP7QXiv9pv4x6euj6Gv/CZeIC+g+EfD93J8+nRyNvK3LLuEbMsYur54gRDDbJEDI6KX+/P2Nv2V9N/ZB+CNn4XtbxtY1i6nfVPEGtSQiKbXdSlC+dcsuTtX5Vjjj3N5UMUUYYhAa8b/wCCXX7IeqfDXQb/AOKXjrTZtN8deOIQmn6Pdpmfwdo5KvHYsxJP2qZlWe7YYBl8uLBW2jY/XFABRRRQAUUUUAFFFFABRRRQBwf7U/xEuPhD+zF8RvFln5gu/DPhjUtVg2IGbzILWWVcAggnco4Ir8ofh54Di1n9uj4P+DbeTy/K8dadBEW5HlaNbTakUGc9f7OUc8jsQea/Sz/gotr0mifsh+IoY5PKXxBfaT4bmbHWHUtUtNPlHtmO5cZHIzkEEZr4V/YH8KR/EH/gp34burq6k8/w3H4l8UxIefOfZbacCcg4xHqTYwR/MF9BH6sUUUUhhRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUV8N/8FKf29G0611b4e+C9cvNHhtH+x+LPEmmSFb61Ztv/Er01gCTfSb1WSVMtbq4WMG4kQxAGf8A8FC/+ClENpb694T8C+Jm8NaD4bkeLxj45gdV+yNG22TTdPcq26fdiKe5UN5BfyYt92cW7v8Agnl/wTOkspvDnxC+J+l/Yf7HSO58I+BZ4kaHw5IH8xNQvMZEmok/OByIGYkmSXEian/BPD/gnPDaeHPDPxC+KmgR22uWTW9/4T8GTRqLPwJFGmLcyRr8suogHeztlLdiFhVWWSab7eJxQB+V/wDwVp+JEPxB/bHvtNt7pbqD4e6DbaK0OzH2S/vj9tuBnjdvtl0098dsZYH33/gh78MB4c/Z08XeMJI183x14puPszkfOtpp0UWlpGeT8omtLpxjg+cW/iJP51fFH40/8LM8WeOviIl5JqVr4g1PWPF9tMwUSTWas62CYPG4WcNlGo6cAcknP7RfsgfBuf8AZ5/ZV+HXge8aCTUPCvh2x06/lhGEuLuOBBcSj/fl3uSeSWJPJqugj0aiiipGFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUV80ftv/ALasfwsM3grwrdH/AISm6j2ahqMQV18PRsgYKoOQ15JGwaNCCsSlZpQVMUU4BxP/AAUA/azs/FcWpfDnw/cQ3WlwyPa+KLwOfKmdMM+mKeAyY/4+jkqEzCQWeTyuJ/4Jx/swSftFeJ7D4weKbLd4E0y4S78Eafc2+yPX7iPHl660TdLZCP8AQkZRnAugBm2ZOM/Y9/ZTvP2wvH9x/bFrGnwl8I3xs9TMi7k8TXcLlm0yLn95BHLk3srblkk3W/zv9q8v9NIolhjVEVURAFVVGAoHYUxeo6iiikMKKKKACiiigAooooAKKKKAPnf/AIKdatDZ/s2WdpMy5vvFGjSopH3zaXseokD3C2bN/wABr5B/4JIaVc61/wAFAZNUVWa30v4cakt4553S3msWQhPtldPm49u9fS3/AAVlXzfh78PSDtNn4ju7wnPIUaFqsJ/9H4zzgkHrgjw7/giJCz/tGfFwb/8AkH+D/C8Lrnd88l9r8hOf90KMe2afQD9IaKKKQBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRXmn7Wf7Sdj+yz8GrzxJNa/2vrFxIunaBoqzCGbXtSlDeRao2CVB2s7uFbyoY5ZSNsbUAeRf8FFf20k+E2h3vgHwzrEOl+KtR057rWdc34XwXpjq6m8HZrx9rLbxk4DAzPlItknl//BMf9h1vF40T4t+ONNNtodrFFP8ADrwveRZlsYOZF1q+B5a+uC3mxxvlrdGDv/pDssPnv7Fn7L11+3N8a9a8R+NPO174b+Hdba/1q9uCPL+IniVNgeJl536dYmNYzGD5bPFFbDMNvNE/6dUwCvGf+ChPxevvgh+xn4+1zSZpbfXptPGj6NNH1g1G+lSxtJDjkKlxcROxHIVWPavZq+Av+C0fxphl13wX8Predi2lxyeL9WSKUq8eRLZ6ejLjDpIzX8g5+R7BDjJU0gPlH9kv4Qw/E39qX4X+FLGCSOwXxFZ3h8qEzJb2OkbNRcyY+7E8lra25JO3ddxg5LYP7V1+cv8AwRT+EP8Ab/xV8Y/ER41itfC+nf8ACH2W1sNJdXb2+oXxdcZAWGPSAhz187PY1+jVNggooopAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRXkH7c+qaho/7OupSWd1qllZzXdpZ6rPply1re29jcTpbzTRTqCYfKEolZwMiOKQAqSGUA9eRw67lIYHuKWvhX/glb+0TN4W+JHiP4K+INRnuNyP4g8HTXL/NNaL5cV5aA45aKQx3GWYu/wBtl4xETX3VQAUUUUAFFFFABRRRQAUUUUAFFFfIv7av/BQRPC9rdeF/h/fxtqEm+3vteg2S/YDjBS0VgVlmBIBlYGKNuMSyK8SgHTftt/tuR/CW1vvCPhG6EnjBotl7fxokyeGxIgMfysGWW8cMrRQFWChlklGwok3xr8A/2fPEH7ZXxVvPDOjz6lp2gaHdyL408ViT99p8sp86Wxgl/wCW2rTeYGkc7vsqP5kjea0MTxfs3fs6+JP2wfiHdeHdFmvtI8O+H7to/FHignzJdPlb95Ja27vnztTm8wu8kgYwCQyy5keKOX9P/g/8H/DXwD+G2k+EPB+kWuh+HdEiMNpaQZIXLF3dmYlpJHdmd5HJeR3Z2ZmYksCz8Nvhxofwf8A6P4W8M6Xa6L4f0C0jsdPsbddsdtCgCqo7ngckkknJJJJNbdFFIAooooAKKKKACiiigAooooAKKKKAPif/AIK663Paa34KtFkZbdvD+v3ZUAYMqz6Rbo31C3UgH+9XKf8ABErw7BafEr40aoqL9ourLw1ZSSZO5xFBey8joMPcyY7889q3/wDgsDIW1/wqok2+X4W1p8cdf7S0EjH/AHya57/ghekx8TfHaRXY2f8AaehxhdnyicaWjSEN1OUaH5egxnHzEmugH6C0UUVIBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAATgV+Vvx5+L/AIk/4KNftS6HpvgG8ezbXIb/AEfwZe+T50GjaIJI11PxK6/xM6C38gNhSZbGP5DPcV9Yf8FR/jpN4O+FNh8PdH1KTTfEHxIE8dzcwvJHNp+iW/l/2lcI6DKOUmht1YMjo14siNmI45f/AII8/A9oPhdf/GTUlVb74oW1rD4etVtVhi0nw3ahk09YVHKrdBnvT935bmFCoMNAH1B8Dvg1oP7O/wAHvDPgXwxa/Y9B8K6dDptlHhd7JGoXe5UANI5y7tjLOzMeSa6qiigAr8Vf2v8A4x2nxL/aS+JnjbVJrpdDTUbhZGEzTCLS9L3W0XlLwMSCG5uEA/ivuMnk/p5/wUL/AGkJv2Yv2W9c1jTLyOz8Va08fh/w07Ksm3U7s+VDLsbiRYAXuXXvHbSV+Zn7DfwRj+Mf7UHwz8CJbj+y9LuI/E+qqGXdFpmjPE8KkMPnWXUGsI2BBLRi4ySSSGhM/T/9gX4EX/7OP7JHg3wzrS7fEptn1TXh5iyCPUryV7q6jV1ADRxzTPEh/wCecaDtXsVFFIYUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABWX448F6Z8SPBereHtatftuj67ZzaffW/mNH58EqFJE3KQy5ViMqQRnIINalFAH5M/tHfBfWPhv8TrjR7bVNS0Hxz8PbldU8N+IrVEF5bIwkS2v4wy7Jklj3QzRlDG7faYGUqVLfa37DX/BQjSf2nbGPwx4mjs/CvxV023D3+jeb/o+qoODe6dI3+vtyfvL/rIW+WQYKPJ3P7Wf7Kel/tReCYbdrr+xfE2jlpdF1qOISSWLtt3xuuR5kEm1VkjyNwAIKuqOv5tfEP4LXXg7xZL4d8XeH203xBpJ+2JCtxJug2n5b2yuFw3l5GUniIdOVcRuHQVuI/XyivzO+Af/AAUV+J/wLjj03VruH4seG4QiJHrNymm+IbGNdoO29x9nvcKpwJ1ilZiS857fVfw5/wCCpHwX8bQxx6v4pX4e6qyKz6d4zi/sWRCf4UmlP2a4/wB63mlX/aqbDufQ1FU9A8R6f4r0m31DS76z1Kxuo1lgubWZZoZkYZVldSQwIIIIOCDVygAoorjfih+0N4J+DEbf8JN4m0rS7jy/NSzaXzL2ZfWO3TdLJ3+4h6GgDsq5/wCKPxX8OfBTwTeeIvFesWOh6LY7RLc3L7QWYhUjRRlpJHYhUjQF3ZgqgkgH5T+L/wDwVutdNdrfwb4XuGTMif2lr5NvwAPLliskJlkVjkFbh7Rhgdc18kfFP4veKfjr8UtKXUZNa8UeMNQLf2LpMUa3epMGwjm0gVVitUClA8yiKJQA00zEFy7Ae6ftf/t+6h8bY5vDvheHUNL8LyOVnR18u51uMDJW4X70Vu2MmEHe6HbNsDPCeI/ZX/Y48U/tcai14uoXnh3wXbyKLrxJCgaW+Ixm20rcDGxVRte82tFET5cIlkEjwet/svf8EpJPEumW2rfGiCMWzOs8fgu0u/Mt2A5QalPHgXWOM20Z+zgghjcAgj7pggjtYEiiRY441CoijaqgcAAdgKPQRg/Cv4V+Hvgj8PdK8K+FNJtdF8P6LD5FpZwZ2xjJZmZmJZ3dmZ3kcl3dmZizMSegoopDCiiigAooooAKKKKACiiigAooooAKKKKAPgX/AILF3Sv468Pw7fmh8Jak+7PQNf6d2+qLWv8A8EK7Ux/CX4xTsp33HxFYlzj5guh6OuBjsCCBWV/wWDQL480VsfPJ4R1BeOuBf2B/mR+ddF/wQ7gNv8D/AIpBixY/Ei/3ZOcYsrBQMdsKq1XQD7WoooqQCiiigAooooAKKKKACiiigAooooAKKK+ff+Cm/wAcLn4K/sl6tDpN9Jp/ijx1d2/g/QpopfLnt7i+by5LmNsHDWtqLm7zjhbVj2oA+EvHfim6/wCCoX7WNnodq23w78WNWfTEms8sY/AejSO9xcM4wyfb5pGjVxtMf9q2xGXhzX612trHY2scMMccMMKhI40XaqKBgAAcAAdq+Gf+CPfwMs4vFHxA+I01mVl037N8OtAkaPMSWNhGk15Jbuedst/PJFIOm7TkGMrX3VQAUUVw/wC0l8edI/Zj+BniTx1razTWPh+181LaHHnahcOyx29rEDgGWaZ44kBIBeRQSOtAHwD/AMFfPjmvxH/ah0HwDYTSNZ/Dqy+235E58n+1L9AsatGRt8yKyLEPkkDUCBt53etf8EUPghcaJ8LvFXxS1GOSKb4iXkdlokTtny9E08yxW8gBA/4+LiS8uAykh4prc9s18L+GvBXiT9sL46af4Pvr+4k8XfFvVJ/7cv7NmB0+3ZBLq11GxD+WlvaFba3LfKss9kv3eB+2HgfwXpfw28F6P4d0Oxh03RNAsodN0+zhGI7S3hjWOKNR/dVFVR7CqfYDUoooqQCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACub+J/wj8OfGXw+umeJNLh1K2jfzYG3vDcWkm0r5kM0ZWSGTazDfGysAxGeTXSUUAfAHxc/wCCWfjLwdbSyeFb7TfiBp8aOVivmj0jXgAFIBlRPsl3Ix3DJSz2jbl3OTXzd48+F3ib4Vi7h8SaD4j0C1j+W5OqaVcJZx/wndc4e1fJ7pMwIxX7IUVXMwsfhpo3w78L6trP9uaLo/hl76JmK6p4f8mC4TGQSJ7YrKhHI4cEE/Wuw/4SDxZcxyrD47+LUUbKQEsviLrKxqBn7gju/l/Cv1l+IP7M/wAN/i1fG68VfD/wT4mumABm1bQrW9kOOnzSIx4ycfWuNuP+Cb/7O95crNN8BfgvJMp3CR/BOmMwPrnyc0cxNj8yPEnxS8SW2j+X4g8YeMG0tkMcieJfF99PZSjph47q4aJz35BIPemfDnwd4u+LVmsHgjwv4j8XQ3GREfDWmJHp8wHUG/k8mxUcngz564BIr9T/AAb+wx8E/hz4hj1fw/8AB34WaFq0J3Je6f4UsLW4Q+okSIMPzr1MDAo5h2Pzd+Dv/BJj4l/EK+jufG+tab8OtGch3ttMmTV9fkUqQyLMY1tbNgcfMq3hIzhkOGr7g/Z8/ZY8C/svaDcWXg3QYbC41Da2panPI11qmsOpYq91dylpp2XewXzGIQHaoVQFHoVFTcYUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAHwj/wAFh4MeLfCcgUfvfC+sxdOTi+0gj8ufzra/4IiPn4L/ABS3F/Nk+Id3M4Y9N+n6eePYnPT3rJ/4LDwmTxj4FPy7f+EW8RlVI+ZpBdaGy/htEmfqPTjwv9hz9vJv2Wfhf8UrPTvDdx4q1S68a2U1lbmcWkUVtc6bbR7mlCuTie1vG5X7quc4UCq6Afq9RXkH7Ef7Wdj+2J8FI/EUdqul63ptydL17TVZpF0++WOORlRyB5kTxyxSo+ASkq7grhkX1+pAKKKKACiiigAooooAKKKKACiiigAr82f+Ct/xas9U/aw0ezuCH0z4N+ELvX7omcNCL3UhJEuU6CaK0s7gBvvBNQYDAc5/Savxf/atvIf2hP2i/ippMxktY/il8X9O8BPJGuZIrWGbTdElI5wR+5mkA7ZPQ5poD9Qv2B/glffs7/scfD3wnq0fl+ILPSUvNew4cNqt0zXd+wI4Ia7nnYY4wa9eoHFFIAr81/8AgsV+0efHfxt8O/C/S7iE6Z4FkTXNdw3Nzqk8EiWNoTnCiCGV7uQsDgyWbAgg19pftpftQ2P7I/wB1XxVNHDeaxIV07QNNkfb/a2pygi3g9duQXkYZKRRyvjCGvyo+CHwG1T9s/8AaLs/AN9cX2rTeL2udc8fa7F+7a1055d9225WXZJeSEWcSpgxozOi7LcgNAfXf/BFr9m2NNK1343ahGxm8WQf8I/4TDAhYtEt5cvdKCoIN7cp5uQSrwW9mwx0H3lVPw/4fsfCWgWOlaXZWum6XplvHaWdpaxLDBawxqFSONFAVUVQAFAAAAAq5SAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigD5D/wCCv2jtN8MfAt5BaiSdtcu9MluNuTbQTaRfyn8GntrZfqVr8t4tbXw9qd21uNl1MxZ5Fkb5iFZBuX7rYWRlGQQA7Yxk1+xH/BTG0mk/ZE1i6hhkuDpmraPdyqibituup2ouHPoqwNKzHsqnPGa/Gf4haMuna5qlvH8r2t3NCzAnJ2uVBPPt71UdgP0B/wCCEHiS81HxZ8ZrC6kZ47eDw9dR/dCjzIbyM4A/69xyeSMdgK/ROvzp/wCCB3hiSPxP+0JrjbvJk1rQNEtyWyPLt9Dtro47cyahI3/AvYV+i1J7gtgooopAFFFFABRRRQAUUUUAFFFFABX4ZfBPUpfi58fvgjdRsq3HiL4wxeJmL7k2o+pXuoSA5JJZhGB1xkY6E1+5tfhZ8ddIl/Ys+PWtqYbqZ/gf8QD4gskt1HnPpKyx6nBEikhGb7BdywDOAzJgkEnDQH7p1l+N/G2k/DbwbqviHX9RtNI0PQ7SW/1C+upBHDaQRKXkkdjwFVQST7VCnxI8Pv8ADxfF39uaSvhV9PGrDV2u0Wx+xmPzRcecTs8ry/n3527ec4r8pf8Agpl/wUGsf2s9eXSfD+uLY/BfwdN9su9QlbZbeKryJ1ZbllxueytmUGIEYnnZXVW8uBnQHG/te/tf65+2P8XLfxDHZ6h/Y7XQ03wRoOwtcJHOUjjfysAtfXjgNjkwxlYxn947/pJ/wTm/Y3H7I3wUY6xHbS+P/F7Ral4nuYjvWKYJiKyjfktBbKTGp4DsZZdqmVlHhv8AwSj/AGBdS8N61H8aPiFpdxput3ds8XhPQdQiH2vRbaUESahdKc+VfXKHHlLg28BETEyNKF+9KACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAOH/aZ+Gcvxo/Zx8feD7eRYbjxV4c1DSYZD0jee2kiVvwLA/hX4YeM7r/hILi41Eq3m6tCl6VYAFXkUSOCOxDMVI7EGv6B6/FX9tv4aR/Dj9oDxppKqP9B8RX0Q2xlVjhn8rUYFXsQsF9HHkd4j3zVRA+tP+CAM0l38GPjXNI24/wDCz5bccDjytA0SIj80Nfe1fDP/AAQX0mTTPgN8XJGGEvvihf3EYznA/szS0Iz3wyNX3NUggooooAKKKKACiiigAooooAKKKKACvj3/AIKZ/sGal8eNR0/x74J02DUPFFhZ/wBmatpyyRwz6zZq/mQtE0pELT27tMFSUokkdzMpdWEbL9hUUAfjHqvgn40SeHNO+Ddv8O/jza6DpVwz22h/2JKdMglZgViGoLdSWi28ZUFB9oMUWflVe/1r+wH/AMEobf4eahpPjj4oabat4g06aO80fw0s6XVro80fMV3dOo2XF8hyy7P3EDHMe91WevueincAooopAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFfnf/wV/wDgdqml/FCx8dLaz3Hg3XdJFlql0kTtDoOo2hd4p5Sm5ljureV4jIyiON7G3DMDMAf0QoIyKAPmD/gkB4Jh8KfsR6TqENrLbp4t1bU9fjklV0e9gmu5BbXGx+UElskDKDztKk/MTX0/QBgUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFAH/9k=';
    text = text.replace("$firma_director$", firmaDirectorBase64);

    this.Vortex = text;
  }

  async PDFvortex() {
    const original = document.querySelector(".modal-box.modal-historial .hoja") as HTMLElement;  
    if (!original) return;  
    const clone = original.cloneNode(true) as HTMLElement;  
    clone.style.height = "auto";  
    clone.style.overflow = "visible";  
    clone.style.width = `${original.offsetWidth}px`;    
    clone.style.position = "absolute";  
    clone.style.left = "-9999px";  
    clone.style.top = "0";  
    clone.style.background = "#fff";  
    clone.style.margin = "0";  
    clone.style.boxShadow = "none";  
    clone.style.borderRadius = "0";  
    document.body.appendChild(clone);
    await new Promise(r => setTimeout(r, 50));      
    const canvas = await html2canvas(clone, {  
      scale: 1.8,  
      useCORS: true,  
      backgroundColor: "#FFFFFF",  
      scrollY: -window.scrollY,    
      windowWidth: clone.scrollWidth,  
      windowHeight: clone.scrollHeight  
    });  
    document.body.removeChild(clone);  
    const imgData = canvas.toDataURL("image/png");  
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
    const nombreUsuario = this.usuario?.nombre ? this.usuario.nombre.replace(/\s+/g, '') : 'Usuario';  
    const nombreArchivo = `Formato_${nombreUsuario}_${fechaFormateada}.pdf`;  
    pdf.save(nombreArchivo);    
    return;
  }
// dentro de la clase Equipo
async enviarPdfRRHH(obj: any) {
  // --- 1) Generar el HTML en this.Vortex (si no está) ---
  if (!this.Vortex) {
    await this.FormatoVortex(obj); // asegura que this.Vortex tenga el HTML con datos
  }

  // --- 2) Crear un clone de la .hoja (igual que en PDFvortex) ---
  const original = document.createElement('div');
  original.innerHTML = this.Vortex;
  original.style.width = '800px'; // ancho razonable; ajusta si tu plantilla tiene otro ancho
  original.style.background = '#fff';
  document.body.appendChild(original);

  // Espera un frame para que se renderice
  await new Promise(r => setTimeout(r, 50));

  // --- 3) Renderizar con html2canvas y obtener blob ---
  const canvas = await html2canvas(original, {
    scale: 1.8,
    useCORS: true,
    backgroundColor: "#FFFFFF",
    scrollY: -window.scrollY,
    windowWidth: original.scrollWidth,
    windowHeight: original.scrollHeight
  });

  document.body.removeChild(original);

  // Crear jsPDF y meter la imagen (igual que PDFvortex) pero sacaremos blob
  const imgData = canvas.toDataURL('image/png');
  const imgWidthPx = canvas.width;
  const imgHeightPx = canvas.height;

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
  const pdfWidthPt = pdf.internal.pageSize.getWidth();
  const pxToPtRatio = imgWidthPx / pdfWidthPt;
  const imgHeightPt = imgHeightPx / pxToPtRatio;
  const maxHeightPt = pdf.internal.pageSize.getHeight() * 0.995;
  const finalHeightPt = Math.min(imgHeightPt, maxHeightPt);
  const scaleFactor = finalHeightPt / imgHeightPt;

  pdf.addImage(imgData, 'PNG', 0, 0, pdfWidthPt, imgHeightPt * scaleFactor);

  // obtener blob del pdf
  const blob: Blob = pdf.output('blob');

  // --- 4) Preparar FormData para enviar al servidor ---
  const pipe = new (MomentFormatPipe as any)(); // si necesitas fechas, o usa tu lógica
  const fechaSolicitud = this.historialUsuario[0]?.fecha_solicitud || new Date().toISOString();
  const fechaFormateada = (new Date(fechaSolicitud)).toISOString().split('T')[0].replace(/-/g, '');
  const nombreUsuario = this.usuario?.nombre ? this.usuario.nombre.replace(/\s+/g, '') : 'Usuario';
  const filename = `Formato_${nombreUsuario}_${fechaFormateada}.pdf`;

  const formData = new FormData();
  formData.append('enviarPdf', '1');
  formData.append('id_solicitud', obj.id_solicitud ?? '');
  formData.append('pdf', blob, filename);

  // --- 5) Llamada al servicio ---
  try {
    const res: any = await this.server.enviarPdfRRHH(formData);
    // tu servidor devolverá JSON con éxito/fallo
    if (res && res[0] && res[0].RESPONSE === "1") {
      Swal.fire({
        title: 'PDF enviado a RRHH',
        icon: 'success',
        color: '#fff',
        confirmButtonColor: '#A1C63A',
        background: '#041620',
        timer: 1500,
        showConfirmButton: false
      });
    } else {
      console.error('Respuesta servidor enviarPdfRRHH:', res);
      Swal.fire({
        title: 'Error al enviar PDF',
        text: 'Revisa la consola para más detalles.',
        icon: 'error'
      });
    }
  } catch (err) {
    console.error('Error al enviar PDF:', err);
    Swal.fire({ title: 'Error', text: 'No se pudo enviar el PDF', icon: 'error' });
  }
}


}


