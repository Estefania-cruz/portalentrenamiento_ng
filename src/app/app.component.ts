import { NgIf } from '@angular/common';
import { Component } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { FooterComponent } from './core/components/footer/footer.component';
import { NavbarComponent } from './core/components/navbar/navbar.component';
import { HeaderComponent } from './core/components/header/header.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NgIf, FooterComponent, NavbarComponent, HeaderComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'Portal entrenamiento';

  showNavbar: boolean = true; 
  showHeader: boolean = false; 

  //falta el inactivity service
  constructor(private router: Router) {
    
    this.router.events.subscribe(() => {
      const currentRoute = this.router.url;

      // Mostrar el header solo en /login y  '/reset-password'
      this.showHeader = currentRoute.includes('/login') || currentRoute.includes('/reset-password') || currentRoute.includes('/cambiar-password') || currentRoute.includes('/validar-acceso') || currentRoute.includes('/validar-reset') || currentRoute.includes('/identificacion') ; 

      // No mostrar el navbar en /login y '/reset-password'
      this.showNavbar = !currentRoute.includes('/login') && !currentRoute.includes('/reset-password') && !currentRoute.includes('/cambiar-password') && !currentRoute.includes('/validar-acceso') && !currentRoute.includes('/validar-reset') && !currentRoute.includes('/identificacion'); 

    });

  }
}
