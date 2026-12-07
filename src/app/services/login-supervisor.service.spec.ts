import { TestBed } from '@angular/core/testing';

import { LoginSupervisorService } from './login-supervisor.service';

describe('LoginSupervisorService', () => {
  let service: LoginSupervisorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(LoginSupervisorService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
