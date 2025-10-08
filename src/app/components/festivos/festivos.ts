import { CommonModule, registerLocaleData} from '@angular/common';
import { Component, LOCALE_ID, OnInit} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EAlogin } from "../../services/ealogin";
import localeEs from '@angular/common/locales/es';
import { AMservicio } from '../../services/amservicio';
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
  diasFestivos: { nombre: string; fecha: Date }[] = [];
  constructor(private server: AMservicio){}

  async ngOnInit() {
    const year = this.fechaActual.getFullYear();
    const res: any = await this.server.getFestivos(year).toPromise();
    this.diasFestivos = res.map((d: any) => {
      const fechaISO = d.fecha.includes('T') ? d.fecha : `${d.fecha}T00:00:00`;
      return {
        nombre: d.nombre,
        fecha: new Date(fechaISO)
      };
    }).sort((a: { nombre: string; fecha: Date }, b: { nombre: string; fecha: Date }) => 
  a.fecha.getTime() - b.fecha.getTime()
);

  }

}
