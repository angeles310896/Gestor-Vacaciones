import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EAlogin } from '../../services/ealogin';
import { AMservicio } from '../../services/amservicio';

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

  constructor(private server: AMservicio) {}

  async ngOnInit() {
    this.usuarioActual = this.server.getUsuarioActual();
    this.tipos = await this.server.getTipoUsuario() as any[];
    this.areas = await this.server.getAreas() as any[];
  
    if (this.usuarioActual) {
      const jerarquia = await this.server.getJerarquia(
        this.usuarioActual.id_usuario,
        this.usuarioActual.fk_id_tipo_usuario
      ) as any[];
      this.areasAgrupadas = this.agruparPorArea(jerarquia);
    }
  }

  abrirFormulario() {
    this.Formulario = true;
  }
  camposValidos(): boolean {
    const u = this.usuario;
    if (!u.nombre || !u.apellidos || !u.fecha_ingreso || !u.correo || !u.fk_id_tipo_usuario) return false;
    if (u.fk_id_tipo_usuario == 1 && (!u.fk_id_area || !u.fk_id_puesto)) return false;
    if (u.fk_id_tipo_usuario == 2 && !u.fk_id_area) return false;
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
    if (this.usuario.fk_id_tipo_usuario == 1) {
      switch (parseInt(this.usuario.fk_id_area)) {
        case 1: case 2: this.usuario.fk_id_puesto = 1; break;
        case 3: this.usuario.fk_id_puesto = 2; break;
        case 4: this.usuario.fk_id_puesto = 3; break;
      }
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
    this.generarContrasena();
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
    const res = await this.server.addUsuario(this.usuario);
    console.log(res);
    alert("Usuario guardado con contraseña: " + this.usuario.contrasena);
    this.Formulario = false;
  }
  getNombrePuesto(): string {
    switch (this.usuario.fk_id_puesto) {
      case 1: return 'Programador';
      case 2: return 'Diseñador';
      case 3: return 'Técnico';
      default: return '';
    }
  }
  agruparPorArea(lista: any[]) {
    const agrupado: any[] = [];
    const porArea = new Map<number, any>();
    for (const u of lista) {
      if (u.fk_id_area == 5) continue;
      const id = u.fk_id_area;
      if (!porArea.has(id)) {
        porArea.set(id, {
          nombre: u.area,
          id_area: id,
          abierto: false,
          gerente: null,
          empleados: []
        });
      }
      const grupo = porArea.get(id);
      if (u.fk_id_tipo_usuario == 2) grupo.gerente = u;
      if (u.fk_id_tipo_usuario == 1) grupo.empleados.push(u);
    }
    porArea.forEach(v => agrupado.push(v));
    return agrupado;
  }
}
