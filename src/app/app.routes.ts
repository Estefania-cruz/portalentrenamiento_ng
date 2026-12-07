import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login/login.component';
import { LoginSupervisorComponent } from './features/auth/login-supervisor/login-supervisor.component';
import { ValidarAccesoComponent } from './features/auth/validar-acceso/validar-acceso.component';
import { IdentificacionVendedorComponent } from './features/auth/identificacion-vendedor/identificacion-vendedor.component';
import { HomeEjecutivosComponent } from './features/home/home-ejecutivos/home-ejecutivos.component';
import { HistorialCapacitacionesComponent } from './features/supervisor/historial-capacitaciones/historial-capacitaciones.component';
import { CapacitacionesProgramadasComponent } from './features/supervisor/capacitaciones-programadas/capacitaciones-programadas.component';
import { EntrenamientoComponent } from './entrenamiento/entrenamiento.component';
import { DesempenoEjecutivosComponent} from './desempeño/desempeno-ejecutivos.component';
import { roleGuard } from './guards/auth.guard';
/*
export const routes: Routes = [
    { path: '', pathMatch: 'full', redirectTo: 'login' },
    
    { path: 'login', component: LoginComponent, title: 'Portal de Entrenamiento' },
    { path: 'identificacion', component: IdentificacionVendedorComponent, title: 'Identificacion' },


    
    { path: 'login-supervisor', component: LoginSupervisorComponent, title: 'Portal de Entrenamiento' },
    { path: 'validar-acceso', component: ValidarAccesoComponent, title: 'Validar Acceso' },


  
  { path: 'home-supervisor', component: HomeEjecutivosComponent, title: 'Panel principal' },
  { path: 'capacitaciones-programadas', component: CapacitacionesProgramadasComponent, title: 'Capacitaciones programadas' },
  { path: 'historial-capacitaciones', component: HistorialCapacitacionesComponent, title: 'Historial Capacitaciones' },

  
 

  { path: 'entrenamiento', component: EntrenamientoComponent, title: 'entrenamiento' },

];*/

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },

  // Login y Auth (Públicos)
  { path: 'login', component: LoginComponent, title: 'Portal de Entrenamiento' },
  { path: 'identificacion', component: IdentificacionVendedorComponent, title: 'Identificación' },
  { path: 'login-supervisor', component: LoginSupervisorComponent, title: 'Portal de Entrenamiento' },
  { path: 'validar-acceso', component: ValidarAccesoComponent, title: 'Validar Acceso' },

  // Vistas exclusivas de Supervisores, Gerentes y Admin
  { 
    path: 'home-supervisor', 
    component: HomeEjecutivosComponent, 
    title: 'Panel principal',
    canActivate: [roleGuard],
    data: { roles: ['supervisor', 'gerente', 'admin'] }
  },
  { 
    path: 'capacitaciones-programadas', 
    component: CapacitacionesProgramadasComponent, 
    title: 'Capacitaciones programadas',
    canActivate: [roleGuard],
    data: { roles: ['supervisor', 'gerente', 'admin'] }
  },
  { 
    path: 'desempeno-ejecutivos', 
    component: DesempenoEjecutivosComponent, 
    title: 'Desempeño de Ejecutivos',
    canActivate: [roleGuard],
    data: { roles: ['supervisor', 'gerente', 'admin'] }
  },
  { 
    path: 'historial-capacitaciones', 
    component: HistorialCapacitacionesComponent, 
    title: 'Historial Capacitaciones',
    canActivate: [roleGuard],
    data: { roles: ['supervisor', 'gerente', 'admin'] }
  },

  // Vista accesible por Ejecutivos, Supervisores, Gerentes y Admin
  { 
    path: 'entrenamiento', 
    component: EntrenamientoComponent, 
    title: 'Entrenamiento',
    canActivate: [roleGuard],
    data: { roles: ['ejecutivo', 'supervisor', 'gerente', 'admin'] }
  },

  // Ruta comodín en caso de ingresar una URL no válida
  { path: '**', redirectTo: 'login' }
];
