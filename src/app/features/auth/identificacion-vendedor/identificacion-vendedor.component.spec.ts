import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IdentificacionVendedorComponent } from './identificacion-vendedor.component';

describe('IdentificacionVendedorComponent', () => {
  let component: IdentificacionVendedorComponent;
  let fixture: ComponentFixture<IdentificacionVendedorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IdentificacionVendedorComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(IdentificacionVendedorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
