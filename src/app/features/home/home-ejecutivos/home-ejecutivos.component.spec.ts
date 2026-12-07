import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HomeEjecutivosComponent } from './home-ejecutivos.component';

describe('HomeEjecutivosComponent', () => {
  let component: HomeEjecutivosComponent;
  let fixture: ComponentFixture<HomeEjecutivosComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeEjecutivosComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HomeEjecutivosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
