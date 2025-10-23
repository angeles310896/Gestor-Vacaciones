import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { amservicio } from '../../services/amservicio';
import Swal from 'sweetalert2';
import { MomentFormatPipe } from '../../moment-format.pipe';
import moment from 'moment';

@Component({
  selector: 'app-equipo',
  standalone: true,
  imports: [FormsModule, CommonModule, MomentFormatPipe],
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

  // Modal observaciones
  observacionesForm = false;
  observacionesModalTexto: string = '';
  solicitudSeleccionada: any = null;
  accionSeleccionada: 'aprobar' | 'rechazar' = 'aprobar';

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
  const res: unknown = await this.server.obtenerHistorial(id_usuario);
  this.historialUsuario = Array.isArray(res) ? res : [];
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
    return texto.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  }
}
