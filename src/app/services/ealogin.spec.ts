import { TestBed } from '@angular/core/testing';

import { EAlogin } from './ealogin';

describe('EAlogin', () => {
  let service: EAlogin;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(EAlogin);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
