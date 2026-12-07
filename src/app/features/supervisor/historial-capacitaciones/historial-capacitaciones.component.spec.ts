import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HistorialCapacitacionesComponent } from './historial-capacitaciones.component';

describe('HistorialCapacitacionesComponent', () => {
  let component: HistorialCapacitacionesComponent;
  let fixture: ComponentFixture<HistorialCapacitacionesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HistorialCapacitacionesComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HistorialCapacitacionesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
