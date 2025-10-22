import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Cumples } from './cumples';

describe('Cumples', () => {
  let component: Cumples;
  let fixture: ComponentFixture<Cumples>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Cumples]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Cumples);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
