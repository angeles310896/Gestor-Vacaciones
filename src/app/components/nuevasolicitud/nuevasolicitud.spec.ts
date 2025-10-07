import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Nuevasolicitud } from './nuevasolicitud';

describe('Nuevasolicitud', () => {
  let component: Nuevasolicitud;
  let fixture: ComponentFixture<Nuevasolicitud>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Nuevasolicitud]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Nuevasolicitud);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
