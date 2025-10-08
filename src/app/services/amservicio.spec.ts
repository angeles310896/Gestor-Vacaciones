import { TestBed } from '@angular/core/testing';

import { AMservicio } from './amservicio';

describe('AMservicio', () => {
  let service: AMservicio;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AMservicio);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
