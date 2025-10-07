import { CommonModule ,registerLocaleData} from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { Component, Output,EventEmitter, Input, OnInit, LOCALE_ID} from '@angular/core';
import { FormsModule } from '@angular/forms';

registerLocaleData(localeEs);

@Component({
  selector: 'app-festivos',
  imports: [CommonModule, FormsModule],
  templateUrl: './festivos.html',
  styleUrl: './festivos.scss',
  providers: [{ provide: LOCALE_ID, useValue: 'es-MX' }]
})

export class Festivos implements OnInit{
  fechaActual = new Date();
  diasFestivos: { mes: number; nombre: string; fecha: Date }[] = [];

  ngOnInit(): void {
    this.diasFestivos = obtenerDiasFestivos(this.fechaActual.getFullYear())
     .sort((a, b) => a.fecha.getTime() - b.fecha.getTime());
  }
}

function obtenerDiasFestivos(year: number): { mes: number; nombre: string; fecha: Date }[] {
  const dias: { mes: number; nombre: string; fecha: Date }[] = [];
  dias.push({ mes: 0, nombre: 'Año Nuevo', fecha: new Date(year, 0, 1) });
  dias.push({ mes: 4, nombre: 'Día del Trabajo', fecha: new Date(year, 4, 1) });
  dias.push({ mes: 8, nombre: 'Independencia de México', fecha: new Date(year, 8, 16) });
  dias.push({ mes: 11, nombre: 'Navidad', fecha: new Date(year, 11, 25) });
  dias.push({ mes: 1, nombre: 'Constitución (primer lunes de febrero)', fecha: primerLunes(year, 1) });
  dias.push({ mes: 2, nombre: 'Natalicio de Benito Juárez (tercer lunes de marzo)', fecha: tercerLunes(year, 2) });
  dias.push({ mes: 10, nombre: 'Revolución Mexicana (tercer lunes de noviembre)', fecha: tercerLunes(year, 10) });
  if ((year - 2024) % 6 === 0) {
    dias.push({ mes: 9, nombre: 'Transmisión del Poder Ejecutivo', fecha: new Date(year, 9, 1) });
  }
  return dias;
}

function primerLunes(year: number, mes: number): Date {
  const d = new Date(year, mes, 1);
  const day = d.getDay();
  const offset = day === 1 ? 0 : (8 - day) % 7;
  return new Date(year, mes, 1 + offset);
}

function tercerLunes(year: number, mes: number): Date {
  const d = new Date(year, mes, 1);
  const day = d.getDay();
  const offset = day === 1 ? 14 : ((8 - day) % 7) + 14;
  return new Date(year, mes, 1 + offset);
}
