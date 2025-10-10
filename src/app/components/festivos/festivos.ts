import { CommonModule, registerLocaleData } from '@angular/common';
import { Component, LOCALE_ID, OnInit, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { amservicio } from '../../services/amservicio';
import localeEs from '@angular/common/locales/es';
registerLocaleData(localeEs);

@Component({
  selector: 'app-festivos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './festivos.html',
  styleUrl: './festivos.scss',
  providers: [{ provide: LOCALE_ID, useValue: 'es-MX' }]
})
export class Festivos implements OnInit {

  @Input() tipoUsuario: number = 0;

  fechaActual = new Date();
  diasFestivos: { nombre: string; fecha: Date; fijo: string }[] = [];
  formulario = false;
  festivo = { nombre: '', fecha: '' };

  constructor(private server: amservicio) {}

  async ngOnInit() {
    await this.cargarFestivos();
  }

  async cargarFestivos() {
    const year = this.fechaActual.getFullYear();
    const res: any = await this.server.getFestivos(year).toPromise();
    this.diasFestivos = res
      .map((d: any) => ({
        nombre: d.nombre,
        fecha: new Date(`${d.fecha}T00:00:00`),
        fijo: d.fijo
      }))
      .sort((a: { fecha: Date }, b: { fecha: Date }) => a.fecha.getTime() - b.fecha.getTime())
  }
  puedeAgregar(): boolean {
    return this.tipoUsuario === 2 || this.tipoUsuario === 3 || this.tipoUsuario === 4;
  }
  puedeEliminar(): boolean {
    return this.tipoUsuario === 2 || this.tipoUsuario === 3 || this.tipoUsuario === 4;
  }
  async agregarFestivo() {  
    if (this.tipoUsuario === 1) {    
      alert('No tienes permisos para agregar festivos.');    
      return;
    }
    const res: any = await this.server.addFestivo(this.festivo).toPromise();
    if (res?.status === 'ok') {    
      this.formulario = false;    
      this.ngOnInit();
    } else {
      alert('Error al agregar: ' + (res?.msg || 'Sin respuesta del servidor'));
    }
  }
  async eliminarFestivo(dia: { nombre: string; fecha: Date }) {
    const fecha = dia.fecha.toISOString().split('T')[0];
    const res: any = await this.server.deleteFestivo({ nombre: dia.nombre, fecha }).toPromise();    
    if (res?.status === 'ok') {      
      await this.cargarFestivos();    
    } else {      
      alert('Error al eliminar: ' + (res?.msg || 'Sin respuesta del servidor'));    
    }
  }
}
