import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CapacitacionesProgramadasComponent } from './capacitaciones-programadas.component';

describe('CapacitacionesProgramadasComponent', () => {
  let component: CapacitacionesProgramadasComponent;
  let fixture: ComponentFixture<CapacitacionesProgramadasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CapacitacionesProgramadasComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CapacitacionesProgramadasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
