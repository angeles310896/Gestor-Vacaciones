import { Component } from '@angular/core';

@Component({
  selector: 'app-historial',
  imports: [],
  templateUrl: './historial.html',
  styleUrl: './historial.scss'
})
export class Historial  {
  historialSolicitudes = [];
  idUsuario = "1"; // Aquí deberías asignar el ID del usuario actual

  constructor() { } 

  //async ngOnInit(): void {
    //Called after the constructor, initializing input properties, and the first call to ngOnChanges.
    //Add 'implements OnInit' to the class.
    
 // }

}
