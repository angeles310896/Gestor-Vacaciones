import { Pipe, PipeTransform } from '@angular/core';
import moment from 'moment';
import 'moment/locale/es';

moment.locale('es');

@Pipe({
  name: 'momentFormat'
})
export class MomentFormatPipe implements PipeTransform {

  transform(value: string | Date, format: string = 'LL'): string {
    if (!value) return '';
    if (typeof value === 'string' && value.includes(',')) {
      const fechas = value.split(',')
                          .map(f => f.trim())
                          .filter(f => this.esFechaValida(f));
      const formateadas = fechas.map(f => this.formatearFecha(f, format));
      return formateadas.join(', ');
    }
    if (this.esFechaValida(value)) {
      return this.formatearFecha(value, format);
    }
    return value.toString();
  }
  private esFechaValida(fecha: string | Date): boolean {
    return this.formatearFecha(fecha, 'LL') !== '';
  }
  private formatearFecha(fecha: string | Date, format: string): string {
    let m;
    m = moment(fecha, moment.ISO_8601, true);
    if (m.isValid()) return m.format(format);
    m = moment(fecha, 'DD/MM/YYYY', true);
    if (m.isValid()) return m.format(format);
    m = moment(fecha, 'MM/DD/YYYY', true);
    if (m.isValid()) return m.format(format);

    return '';
  }
}
