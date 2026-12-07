import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ValidarAccesoComponent } from './validar-acceso.component';

describe('ValidarAccesoComponent', () => {
  let component: ValidarAccesoComponent;
  let fixture: ComponentFixture<ValidarAccesoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ValidarAccesoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ValidarAccesoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
