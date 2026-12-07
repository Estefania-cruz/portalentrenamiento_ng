import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HomeVendedoresComponent } from './home-vendedores.component';

describe('HomeVendedoresComponent', () => {
  let component: HomeVendedoresComponent;
  let fixture: ComponentFixture<HomeVendedoresComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeVendedoresComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HomeVendedoresComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
