import { Pipe, PipeTransform } from '@angular/core';
import moment from 'moment';
import 'moment/locale/es';

moment.locale('es');

@Pipe({
  name: 'momentFormat',
})
export class MomentFormatPipe implements PipeTransform {
  transform(value: string | Date | Array<string | Date>, format: string = 'L'): string {
    if (!value) return '';

    // === Caso especial: varios días ===
    if (format === 'DAYS') {
      const fechas = this.normalizarAArray(value);
      if (fechas.length === 0) return '';

      const momentos = fechas
        .map((f) => this.parseMoment(f))
        .filter((m): m is moment.Moment => !!m && m.isValid());

      if (momentos.length === 0) return '';

      momentos.sort((a, b) => a.valueOf() - b.valueOf());

      // Agrupar por mes y año
      const grupos: { key: string; items: moment.Moment[] }[] = [];
      for (const m of momentos) {
        const key = m.format('MMMM YYYY');
        const existente = grupos.find((g) => g.key === key);
        if (existente) existente.items.push(m);
        else grupos.push({ key, items: [m] });
      }

      const partes = grupos.map((g) => {
        const dias = g.items.map((i) => i.format('DD')).join(', ');
        const mes = g.items[0].format('MMMM');
        const anio = g.items[0].format('YYYY');
        return `${dias} de ${mes} de ${anio}`;
      });

      return partes.join(', ');
    }

    // === Caso normal: una o más fechas separadas por comas ===
    if (typeof value === 'string' && value.includes(',')) {
      const fechas = value.split(',').map((f) => f.trim());
      const validas = fechas.filter((f) => this.esFechaValida(f));
      const formateadas = validas.map((f) => this.formatearFecha(f, format));
      return formateadas.join(', ');
    }

    // === Caso: una sola fecha (string o Date) ===
    if (typeof value === 'string' || value instanceof Date) {
      if (this.esFechaValida(value)) {
        return this.formatearFecha(value, format);
      }
      return value.toString();
    }

    return '';
  }

  /** Convierte el valor a array de fechas */
  private normalizarAArray(value: string | Date | Array<string | Date>): (string | Date)[] {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string' && value.includes(',')) {
      return value
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
    }
    return [value];
  }

  private esFechaValida(fecha: string | Date): boolean {
    return this.formatearFecha(fecha, 'LL') !== '';
  }

  private parseMoment(fecha: string | Date): moment.Moment | null {
    if (!fecha) return null;
    let m = moment(fecha, moment.ISO_8601, true);
    if (m.isValid()) return m;
    m = moment(fecha, 'DD/MM/YYYY', true);
    if (m.isValid()) return m;
    m = moment(fecha, 'MM/DD/YYYY', true);
    if (m.isValid()) return m;
    m = moment(fecha);
    return m.isValid() ? m : null;
  }

  private formatearFecha(fecha: string | Date, format: string): string {
    const m = this.parseMoment(fecha);
    if (!m) return '';
    if (format === 'LL' || format === 'L') {
      const dd = m.format('DD');
      const mes = m.format('MMMM');
      const anio = m.format('YYYY');
      return `${dd} de ${mes} de ${anio}`;
    }
    return m.format(format);
  }
}
