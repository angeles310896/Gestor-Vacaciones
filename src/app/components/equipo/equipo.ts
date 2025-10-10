import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { amservicio } from '../../services/amservicio';

@Component({
  selector: 'app-equipo',
  standalone: true,
  imports: [FormsModule, CommonModule],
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
    fecha_ingreso: '',
    correo: '',
    contrasena: '',
    fk_id_tipo_usuario: '',
    fk_id_area: '',
    fk_id_puesto: ''
  };
  usuarioActual: any = null;
  jerarquia: any[] = [];
  areasAgrupadas: any[] = [];
usuarioSeleccionado: any = null;
historialUsuario: any[] = [];
  constructor(private server: amservicio) {}

  async ngOnInit() {
    this.usuarioActual = this.server.getUsuarioActual();
    this.tipos = await this.server.getTipoUsuario() as any[] || [];
    this.areas = await this.server.getAreas() as any[] || [];

    if (this.usuarioActual) {
      try {
        const jerarquia = await this.server.getJerarquia(
          Number(this.usuarioActual.id_usuario),
          this.usuarioActual.fk_id_tipo_usuario
        ) as any[] || [];
        this.jerarquia = jerarquia;
        this.areasAgrupadas = this.agruparPorArea(jerarquia);
      } catch (err) {
        console.error('Error al cargar jerarquía', err);
        this.areasAgrupadas = [];
      }
    } else {
      this.areasAgrupadas = [];
    }
  }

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
    if (!u.nombre || !u.apellidos || !u.fecha_ingreso || !u.correo || !u.fk_id_tipo_usuario) return false;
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
      alert("Contraseña copiada al portapapeles");
    }).catch(() => {
      alert("No se pudo copiar la contraseña");
    });
  }

  generarContrasena() {
    const n = (this.usuario.nombre || '').trim().toUpperCase();
    const a = (this.usuario.apellidos || '').trim().toUpperCase();
    const letraNombre = n.charAt(0) || 'X';
    const letraApellido = a.charAt(0) || 'X';
    const iniciales = `${letraNombre}${letraApellido}`;
    const randomNum = Math.floor(100 + Math.random() * 900);
    this.usuario.contrasena = `PLAD@${iniciales}${randomNum}`;
  }

  async guardar() {
  
    if (!this.usuario.id_usuario) this.generarContrasena();

    if (this.usuarioActual && Number(this.usuarioActual.fk_id_tipo_usuario) === 2) {
      this.usuario.fk_id_tipo_usuario = 1;
      this.usuario.fk_id_area = this.usuarioActual.fk_id_area;
      this.usuario.fk_id_puesto = this.mapAreaToPuesto(Number(this.usuario.fk_id_area));
    }

    if (!this.camposValidos()) {
      alert("Faltan campos obligatorios. Verifica antes de guardar.");
      return;
    }

    if (this.usuario.fk_id_tipo_usuario == 2) {
      this.usuario.fk_id_puesto = 4;
    } else if (this.usuario.fk_id_tipo_usuario == 3) {
      this.usuario.fk_id_area = 5;
      this.usuario.fk_id_puesto = 5;
    }

    try {
      let res: any;
      if (this.usuario.id_usuario) {
        
        res = await this.server.updateUsuario(this.usuario);
        alert("Usuario actualizado correctamente");
      } else {
        
        res = await this.server.addUsuario(this.usuario);
        alert("Usuario guardado con contraseña: " + this.usuario.contrasena);
      }

      this.Formulario = false;

      if (this.usuarioActual) {
        const jerarquia = await this.server.getJerarquia(
          Number(this.usuarioActual.id_usuario),
          this.usuarioActual.fk_id_tipo_usuario
        ) as any[] || [];
        this.jerarquia = jerarquia;
        this.areasAgrupadas = this.agruparPorArea(jerarquia);
      }
    } catch (err) {
      console.error("Error al guardar usuario:", err);
      alert("Error al conectar con el servidor.");
    }
  }

  async verHistorial(id_usuario: number, usuario?: any) {
  this.usuarioSeleccionado = usuario || null;
  try {
    this.historialUsuario = await this.server.obtenerHistorial(id_usuario) as any[];
  } catch (err) {
    console.error("Error al obtener historial:", err);
    alert("No se pudo cargar el historial.");
    this.historialUsuario = [];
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
      if (Number(u.fk_id_tipo_usuario) === 2) {
        grupo.gerente = u;
      } else if (Number(u.fk_id_tipo_usuario) === 1) {
        grupo.empleados.push(u);
      }
    }
    porArea.forEach(v => agrupado.push(v));
    return agrupado;
  }
}
