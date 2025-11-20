import { CommonModule, registerLocaleData } from '@angular/common';
import { Component, LOCALE_ID, OnInit, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { amservicio } from '../../services/amservicio';
import localeEs from '@angular/common/locales/es';
import Swal from 'sweetalert2';
registerLocaleData(localeEs);

@Component({
  selector: 'app-festivos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './festivos.html',
  styleUrl: './festivos.scss',
  providers: [{ provide: LOCALE_ID, useValue: 'es-MX' }],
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
    //const year = this.fechaActual.getFullYear();
    const res: any = await this.server.getFestivos().toPromise();
    this.diasFestivos = res
      .map((d: any) => ({
        nombre: d.nombre,
        fecha: new Date(`${d.fecha}T00:00:00`),
        fijo: d.fijo,
      }))
      .sort((a: { fecha: Date }, b: { fecha: Date }) => a.fecha.getTime() - b.fecha.getTime());
  }
  puedeAgregar(): boolean {
    return this.tipoUsuario === 2 || this.tipoUsuario === 3 || this.tipoUsuario === 4;
  }
  puedeEliminar(): boolean {
    return this.tipoUsuario === 2 || this.tipoUsuario === 3 || this.tipoUsuario === 4;
  }
  async agregarFestivo() {
    if (this.tipoUsuario === 1) {
      return;
    }
    const res: any = await this.server.addFestivo(this.festivo).toPromise();
    if (res?.status === 'ok') {
      this.formulario = false;
      this.ngOnInit();
    } else {
    }
  }
  async eliminarFestivo(dia: { nombre: string; fecha: Date }) {
    const fecha = dia.fecha.toISOString().split('T')[0];

    const result = await Swal.fire({
      title: '¿Estás seguro?',
      text: `Se eliminará la fecha "${dia.nombre}"`,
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

    if (result.isConfirmed) {
      const res: any = await this.server.deleteFestivo({ nombre: dia.nombre, fecha }).toPromise();

      if (res?.status === 'ok') {
        await this.cargarFestivos();
        Swal.fire({
          title: 'Eliminado',
          text: 'El festivo ha sido eliminado correctamente.',
          icon: 'success',
          color: '#fff',
          background: '#041620',
          timer: 2000,
          showConfirmButton: false,
        });
      }
    }
  }
}
