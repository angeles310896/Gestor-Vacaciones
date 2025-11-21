import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EAlogin } from '../../services/ealogin';
import moment from 'moment';
import { Calendar } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';

type EventType = 'cumple' | 'feriado' | 'empresa' | 'otro';

interface CalendarEvent {
  id: string;
  title: string;
  start: string; // ISO date
  end?: string;
  type: EventType;
  imageUrl?: string;
  description?: string;
}

interface CalendarDay {
  date: Date;
  month: number;
  isToday: boolean;
}

@Component({
  selector: 'app-calendario',
  imports: [CommonModule],
  templateUrl: './calendario.html',
  styleUrl: './calendario.scss',
})
export class Calendario implements OnInit {
  monthNames = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ];
  weekdayNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  currentDate = new Date();
  currentMonth = this.currentDate.getMonth();
  currentYear = this.currentDate.getFullYear();

  calendarDays: CalendarDay[] = [];
  events: CalendarEvent[] = [];

  constructor(private server: EAlogin) {}

  ngOnInit() {
    this.generateCalendar();
    this.loadCumples();
  }

  generateCalendar() {
    this.calendarDays = [];
    const firstDay = new Date(this.currentYear, this.currentMonth, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // lunes=0
    const startDate = new Date(this.currentYear, this.currentMonth, 1 - startWeekday);

    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      this.calendarDays.push({
        date: d,
        month: d.getMonth(),
        isToday: this.isToday(d),
      });
    }
  }

  isToday(d: Date): boolean {
    const today = new Date();
    return (
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear()
    );
  }

  prevMonth() {
    this.currentMonth--;
    if (this.currentMonth < 0) {
      this.currentMonth = 11;
      this.currentYear--;
    }
    this.generateCalendar();
  }

  nextMonth() {
    this.currentMonth++;
    if (this.currentMonth > 11) {
      this.currentMonth = 0;
      this.currentYear++;
    }
    this.generateCalendar();
  }

  prevYear() {
    this.currentYear--;
    this.generateCalendar();
  }

  nextYear() {
    this.currentYear++;
    this.generateCalendar();
  }

  getEventsForDay(date: Date): CalendarEvent[] {
    const iso = this.toISODate(date);
    return this.events.filter((ev) => {
      const start = new Date(ev.start);
      const end = ev.end ? new Date(ev.end) : start;
      return iso >= this.toISODate(start) && iso <= this.toISODate(end);
    });
  }

  toISODate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  labelForType(type: EventType): string {
    switch (type) {
      case 'cumple':
        return 'Cumpleaños';
      case 'feriado':
        return 'Feriado';
      case 'empresa':
        return 'Empresa';
      default:
        return 'Otro';
    }
  }

  iconForType(type: EventType): string {
    switch (type) {
      case 'cumple':
        return 'assets/icons/cake.png';
      case 'feriado':
        return 'assets/icons/flag.png';
      case 'empresa':
        return 'assets/icons/brief.png';
      default:
        return 'assets/icons/star.png';
    }
  }

  openEvent(ev: CalendarEvent) {
    alert(`${ev.title}\n${ev.description || ''}\n${ev.start}`);
  }

  async loadCumples() {
    const resp: any = await this.server.cargaCumples();
    const hoy = moment(); // referencia al año actual

    const nuevosEventos = resp.flatMap(
      (c: {
        cumple_actual: moment.MomentInput;
        id: any;
        nombre: string;
        apellidos: string;
        foto: any;
      }) => {
        const fechaBase = moment.utc(c.cumple_actual);

        // Cumpleaños en el año actual
        const eventoActual: CalendarEvent = {
          id: `${c.id || c.nombre}-actual`,
          title: `Cumpleaños de ${c.nombre} ${c.apellidos}`,
          start: fechaBase.year(hoy.year()).format('YYYY-MM-DD') + 'T00:00:00',
          type: 'cumple',
          imageUrl: c.foto || this.crearAvatarIniciales(c.nombre, c.apellidos),
          description: fechaBase.year(hoy.year()).format('dddd, D [de] MMMM YYYY'),
        };

        // Cumpleaños en el próximo año
        const eventoProximo: CalendarEvent = {
          id: `${c.id || c.nombre}-proximo`,
          title: `Cumpleaños de ${c.nombre} ${c.apellidos}`,
          start: fechaBase.year(hoy.year() + 1).format('YYYY-MM-DD') + 'T00:00:00',
          type: 'cumple',
          imageUrl: c.foto || this.crearAvatarIniciales(c.nombre, c.apellidos),
          description: fechaBase.year(hoy.year() + 1).format('dddd, D [de] MMMM YYYY'),
        };

        return [eventoActual, eventoProximo];
      }
    );

    this.events = [...this.events, ...nuevosEventos];
    this.generateCalendar();
  }

  crearAvatarIniciales(nombre: string, apellidos: string): string {
    const iniciales = `${nombre.charAt(0)}${apellidos.charAt(0)}`.toUpperCase();
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">
        <rect width="100%" height="100%" fill="#591d6c"/>
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle"
              font-size="40" fill="#fff">${iniciales}</text>
      </svg>`;
    const encoded = window.btoa(unescape(encodeURIComponent(svg)));
    return `data:image/svg+xml;base64,${encoded}`;
  }

  loadEvents() {
    // Aquí conectarías tu API real. Por ahora, mock:
    this.events = [
      {
        id: '1',
        title: 'Cumpleaños de Ana',
        start: '2025-11-20',
        type: 'cumple',
        imageUrl: 'https://picsum.photos/seed/ana/64',
        description: 'Celebración en la oficina',
      },
      {
        id: '2',
        title: 'Navidad',
        start: '2025-12-25',
        type: 'feriado',
        imageUrl: 'https://picsum.photos/seed/navidad/64',
        description: 'Feriado oficial',
      },
    ];
  }
}
