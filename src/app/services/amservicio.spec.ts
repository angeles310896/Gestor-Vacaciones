import { TestBed } from '@angular/core/testing';

import { amservicio } from './amservicio';

describe('AMservicio', () => {
  let service: amservicio;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(amservicio);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
