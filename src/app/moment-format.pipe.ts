import { Pipe, PipeTransform } from '@angular/core';
import moment from 'moment';
import 'moment/locale/es';

moment.locale('es');

@Pipe({
  name: 'momentFormat'
})
export class MomentFormatPipe implements PipeTransform {
  transform(value: string | Date, format: string = 'L'): string {
    if (!value) return '';


    if (typeof value === 'string' && value.includes(',')) {
      const fechas = value.split(',').map(f => f.trim()).filter(f => this.esFechaValida(f));
      const formateadas = fechas.map(f => moment(f).format(format));
      return formateadas.join(', ');
    }


    if (this.esFechaValida(value)) {
      return moment(value).format(format);
    }

    return value.toString();
  }

  private esFechaValida(fecha: string | Date): boolean {
    return moment(fecha, moment.ISO_8601, true).isValid();
  }
}
