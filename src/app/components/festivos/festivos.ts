import { CommonModule, registerLocaleData } from '@angular/common';
import { Component, LOCALE_ID, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EAlogin } from '../../services/ealogin';
import localeEs from '@angular/common/locales/es';
import { amservicio } from '../../services/amservicio';
registerLocaleData(localeEs);

@Component({
  selector: 'app-festivos',
  imports: [CommonModule, FormsModule],
  templateUrl: './festivos.html',
  styleUrl: './festivos.scss',
  providers: [{ provide: LOCALE_ID, useValue: 'es-MX' }]
})
export class Festivos implements OnInit {
  fechaActual = new Date();
  diasFestivos: { nombre: string; fecha: Date; fijo: string }[] = [];
  formulario = false;
  festivo = { nombre: '', fecha: '' };

  constructor(private server: amservicio) {}


  async ngOnInit() {
    const year = this.fechaActual.getFullYear();
    const res: any = await this.server.getFestivos(year).toPromise();
    this.diasFestivos = res.map((d: any) => ({
      nombre: d.nombre,
      fecha: new Date(`${d.fecha}T00:00:00`),
      fijo: d.fijo
    })).sort((a: { fecha: Date }, b: { fecha: Date }) => a.fecha.getTime() - b.fecha.getTime())


  }

  async agregarFestivo() {
    const res: any = await this.server.addFestivo(this.festivo).toPromise();
    if (res?.status === 'ok') {
      this.formulario = false;
      this.ngOnInit();
    } else {
      alert('Error al agregar: ' + (res?.msg || 'Sin respuesta del servidor'));
    }
  }

  async eliminarFestivo(dia: { nombre: string; fecha: Date }) {
    const dd = dia.fecha.getDate().toString().padStart(2, '0');
    const mm = (dia.fecha.getMonth() + 1).toString().padStart(2, '0');
    const fecha = `${dd}/${mm}`;
    const res: any = await this.server.deleteFestivo({ nombre: dia.nombre, fecha }).toPromise();
    if (res?.status === 'ok') {
      this.ngOnInit();
    } else {
      alert('Error al eliminar: ' + (res?.msg || 'Sin respuesta del servidor'));
    }
  }
}