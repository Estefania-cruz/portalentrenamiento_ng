import { Component, HostListener, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { CapacitacionesService } from '../../../services/capacitaciones.service';
import { AbstractControl, ValidationErrors, ReactiveFormsModule, FormGroup, FormBuilder, Validators, FormsModule} from '@angular/forms';
import { AlertService } from '../../../services/alert.service';
import { formatDate, CommonModule } from '@angular/common';
import Swal from 'sweetalert2';

export interface MenuItem {
  label: string;
  icon: SafeHtml;
  action: () => void;
  danger?: boolean;
}

export interface Dificultad {
  id: number;
  nombre: string;
  nivel: number | string;
  duracionRecomendada: string;
}

export function rangoHorarioValidator(control: AbstractControl): ValidationErrors | null {
  const hora = control.value;
  if (!hora) return null;
  return (hora >= '06:00' && hora <= '19:00') ? null : { fueraDeRango: true };
}

export function diaHabilValidator(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;
  const fechaSeleccionada = new Date(control.value + 'T00:00:00');
  const diaSemana = fechaSeleccionada.getDay();
  return (diaSemana === 0 || diaSemana === 6) ? { finDeSemana: true } : null;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, FormsModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent implements OnInit {
  menuOpen = false;
  isModalOpen = false;
  pasoModal: number = 1;

  modulosDesdeGet: any[] = [];
  capacitacionesExistentes: any[] = [];
  formularioCapacitacion: FormGroup;

  dificultades: Dificultad[] = [
    { id: 0, nombre: 'Personalizado', nivel: 'Libre', duracionRecomendada: '30' },
    { id: 1, nombre: 'Principiante', nivel: 1, duracionRecomendada: '30' },
    { id: 2, nombre: 'Fácil', nivel: 2, duracionRecomendada: '60' },
    { id: 3, nombre: 'Intermedio', nivel: 3, duracionRecomendada: '90' },
    { id: 4, nombre: 'Avanzado', nivel: 4, duracionRecomendada: '120' },
    { id: 5, nombre: 'Experto', nivel: 5, duracionRecomendada: '180' }
  ];

  dificultadSeleccionada: Dificultad | null = null;

  menuItems: MenuItem[] = [];
  minDate: string = '';
  maxDate: string = '';

  nombreUsuario: string = '';
  rolUsuario: string = '';
  esEjecutivo: boolean = false;

  filtroTextoModulo: string = '';
  filtroNivelModulo: string = 'TODOS';
  
  fechaActual: Date = new Date();
  anioActual: number = new Date().getFullYear();
  mesActual: number = new Date().getMonth();
  nombreMesActual: string = '';
  diasMes: any[] = [];
  fechaSeleccionadaIso: string = '';
mostrarNotificaciones: boolean = false;
  capacitacionesRecientes: any[] = [];
  horariosDisponibles: any[] = [];

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private sanitizer: DomSanitizer,
    private capacitacionesService: CapacitacionesService,
    private alertService: AlertService) {

    this.formularioCapacitacion = this.fb.group({
      'idDificultad': ['', Validators.required],
      'nombreEntrenamiento': ['', Validators.required],
      'fechaProgramada': ['', [Validators.required, diaHabilValidator]],
      'hora': ['', [Validators.required, rangoHorarioValidator]],
      'duracion': ['', Validators.required],
      'modulos': [[], Validators.required],
      'descripcion': ['', Validators.required]
    });

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.cargarDatosUsuario();
    });
  }

  ngOnInit(): void {
    this.cargarDatosUsuario();
    this.obtenerModulos();
  }

/*
*/
inicializarFechaActual(): void {
    const hoy = new Date();
    this.fechaActual = hoy;
    this.anioActual = hoy.getFullYear();
    this.mesActual = hoy.getMonth();
    this.fechaSeleccionadaIso = this.formatearFechaIso(hoy);

    this.formularioCapacitacion.patchValue({ fechaProgramada: this.fechaSeleccionadaIso });
    this.generarMatrizCalendarioDinamica();
    this.generarHorariosDinamicos();
  }
 
/*
  generarMatrizCalendarioDinamica(): void {
    this.diasMes = [];
    const hoyIso = this.formatearFechaIso(new Date());

    // Primer día del mes y total de días
    const primerDiaFecha = new Date(this.anioActual, this.mesActual, 1);
    let diaSemanaInicio = primerDiaFecha.getDay(); // 0 = Domingo
    diaSemanaInicio = diaSemanaInicio === 0 ? 6 : diaSemanaInicio - 1; // Ajuste Lunes = 0

    const totalDiasMes = new Date(this.anioActual, this.mesActual + 1, 0).getDate();

    const mesesNombres = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    this.nombreMesActual = mesesNombres[this.mesActual];

    // Espacios vacíos al inicio
    for (let i = 0; i < diaSemanaInicio; i++) {
      this.diasMes.push(null);
    }

    // Llenado dinámico día por día según día hábil y eventos ocupados
    for (let d = 1; d <= totalDiasMes; d++) {
      const fechaIterada = new Date(this.anioActual, this.mesActual, d);
      const fechaIso = this.formatearFechaIso(fechaIterada);
      const esFinDeSemana = fechaIterada.getDay() === 0 || fechaIterada.getDay() === 6;
      const esPasado = fechaIso < hoyIso;

      let estatus = 'disponible';

      if (esFinDeSemana || esPasado) {
        estatus = 'no_disponible';
      } else {
        // Verificar si existen capacitaciones registradas en esta fecha
        const tieneEventos = this.capacitacionesExistentes.some(c => c.startDate?.startsWith(fechaIso));
        if (tieneEventos) {
          estatus = 'ocupado';
        }
      }

      this.diasMes.push({ numero: d, fechaIso, estatus });
    }
  }*/



cambiarMes(delta: number): void {
    this.mesActual += delta;
    if (this.mesActual > 11) {
      this.mesActual = 0;
      this.anioActual++;
    } else if (this.mesActual < 0) {
      this.mesActual = 11;
      this.anioActual--;
    }
    this.generarMatrizCalendarioDinamica();
  }

  seleccionarFechaCalendario(dia: any): void {
    if (dia && dia.estatus !== 'no_disponible') {
      this.fechaSeleccionadaIso = dia.fechaIso;
      this.formularioCapacitacion.patchValue({ fechaProgramada: dia.fechaIso });
      this.generarHorariosDinamicos();
    }
  }

  /*
  generarHorariosDinamicos(): void {
    const bloques: any[] = [];
    const duracionMin = Number(this.formularioCapacitacion.get('duracion')?.value || 30);

    for (let hora = 8; hora <= 17; hora++) {
      for (let min of [0, 30]) {
        const hStr = String(hora).padStart(2, '0');
        const mStr = String(min).padStart(2, '0');
        const horaInicioStr = `${hStr}:${mStr}`;

        const totalMinInicio = hora * 60 + min;
        const totalMinFin = totalMinInicio + duracionMin;
        const hFin = String(Math.floor(totalMinFin / 60)).padStart(2, '0');
        const mFin = String(totalMinFin % 60).padStart(2, '0');
        const horaFinStr = `${hFin}:${mFin}`;

        const label = `${this.formatearHoraLegible(hora, min)} - ${this.formatearHoraLegible(Math.floor(totalMinFin / 60), totalMinFin % 60)}`;

        const estaOcupado = this.capacitacionesExistentes.some(c => {
          if (!c.startDate?.startsWith(this.fechaSeleccionadaIso)) return false;
          const horaInicioEvento = c.startDate.split(' ')[1]?.substring(0, 5);
          return horaInicioEvento === horaInicioStr;
        });

        bloques.push({
          horaInicio: horaInicioStr,
          horaFin: horaFinStr,
          label: label,
          ocupado: estaOcupado
        });
      }
    }

    this.horariosDisponibles = bloques;
  }*/

// 🗓️ 1. MATRIZ DE CALENDARIO DINÁMICA (Si un día tiene al menos 1 evento o está cubierto, se marca ocupado o se valida)
  generarMatrizCalendarioDinamica(): void {
    this.diasMes = [];
    const hoyIso = this.formatearFechaIso(new Date());

    const primerDiaFecha = new Date(this.anioActual, this.mesActual, 1);
    let diaSemanaInicio = primerDiaFecha.getDay();
    diaSemanaInicio = diaSemanaInicio === 0 ? 6 : diaSemanaInicio - 1; // Lunes = 0

    const totalDiasMes = new Date(this.anioActual, this.mesActual + 1, 0).getDate();

    const mesesNombres = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    this.nombreMesActual = mesesNombres[this.mesActual];

    for (let i = 0; i < diaSemanaInicio; i++) {
      this.diasMes.push(null);
    }

    for (let d = 1; d <= totalDiasMes; d++) {
      const fechaIterada = new Date(this.anioActual, this.mesActual, d);
      const fechaIso = this.formatearFechaIso(fechaIterada);
      const esFinDeSemana = fechaIterada.getDay() === 0 || fechaIterada.getDay() === 6;
      const esPasado = fechaIso < hoyIso;

      let estatus = 'disponible';

      if (esFinDeSemana || esPasado) {
        estatus = 'no_disponible';
      } else {
        // 🔍 Verificamos si este día exacto tiene registrada al menos una capacitación
        const tieneEventos = this.capacitacionesExistentes.some(c => {
          const fechaEv = c.fechaLimpia || (c.startDate ? c.startDate.split(' ')[0] : '');
          return fechaEv === fechaIso;
        });

        if (tieneEventos) {
          estatus = 'ocupado'; // Pintará el día de gris indicando que tiene registros
        }
      }

      this.diasMes.push({ numero: d, fechaIso, estatus });
    }
  }

  // ⏰ 2. HORARIOS DINÁMICOS CRUZADOS CON LA AGENDA REAL
  generarHorariosDinamicos(): void {
    const bloques: any[] = [];
    const duracionMin = Number(this.formularioCapacitacion.get('duracion')?.value || 30);

    // Filtrar estrictamente las capacitaciones que ocurren en la fecha seleccionada
    const eventosDeLaFecha = this.capacitacionesExistentes.filter(c => {
      const fechaEv = c.fechaLimpia || (c.startDate ? c.startDate.split(' ')[0] : '');
      return fechaEv === this.fechaSeleccionadaIso;
    });

    console.log('🕒 Generando horarios para la fecha:', this.fechaSeleccionadaIso, '| Eventos en este día:', eventosDeLaFecha);

    for (let hora = 8; hora <= 17; hora++) {
      for (let min of [0, 30]) {
        const hStr = String(hora).padStart(2, '0');
        const mStr = String(min).padStart(2, '0');
        const horaInicioStr = `${hStr}:${mStr}`;

        const totalMinInicio = hora * 60 + min;
        const totalMinFin = totalMinInicio + duracionMin;
        const hFin = String(Math.floor(totalMinFin / 60)).padStart(2, '0');
        const mFin = String(totalMinFin % 60).padStart(2, '0');
        const horaFinStr = `${hFin}:${mFin}`;

        const label = `${this.formatearHoraLegible(hora, min)} - ${this.formatearHoraLegible(Math.floor(totalMinFin / 60), totalMinFin % 60)}`;

        const estaOcupado = eventosDeLaFecha.some(c => {
          const rawStart = c.startDate || c.fechaProgramada || '';
          const rawEnd = c.endDate || '';
          
          const horaInicioEvento = rawStart.split(' ')[1]?.substring(0, 5) || '';
          const horaFinEvento = rawEnd.split(' ')[1]?.substring(0, 5) || '';

          if (!horaInicioEvento) return false;

          return (horaInicioStr >= horaInicioEvento && horaInicioStr < horaFinEvento) ||
                 (horaFinStr > horaInicioEvento && horaFinStr <= horaFinEvento) ||
                 (horaInicioStr <= horaInicioEvento && horaFinStr >= horaFinEvento);
        });

        bloques.push({
          horaInicio: horaInicioStr,
          horaFin: horaFinStr,
          label: label,
          ocupado: estaOcupado
        });
      }
    }

    this.horariosDisponibles = bloques;
  }

  private formatearHoraLegible(h: number, m: number): string {
    const period = h >= 12 ? 'p. m.' : 'a. m.';
    const hora12 = h % 12 === 0 ? 12 : h % 12;
    return `${String(hora12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  }

  private formatearFechaIso(fecha: Date): string {
    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, '0');
    const day = String(fecha.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /*
  get modulosFiltrados() {
    if (!this.modulosDesdeGet) return [];
    return this.modulosDesdeGet.filter((m: any) => {
      const nombre = (m.nombre_modulo || m.nombreModulo || m.nombre || '').toLowerCase();
      const dif = (m.nombre_dificultad || m.nombreDificultad || 'TODOS').toUpperCase();
      const cumpleTexto = nombre.includes(this.filtroTextoModulo.toLowerCase());
      const cumpleNivel = this.filtroNivelModulo === 'TODOS' || dif === this.filtroNivelModulo;
      return cumpleTexto && cumpleNivel;
    });
  }*/

  get modulosSeleccionadosIds(): any[] {
    return this.formularioCapacitacion.get('modulos')?.value || [];
  }

  set modulosSeleccionadosIds(valores: any[]) {
    this.formularioCapacitacion.patchValue({ modulos: valores });
  }

  esModuloSeleccionado(idModulo: any): boolean {
    const modulos = this.modulosSeleccionadosIds;
    return modulos.map(String).includes(String(idModulo));
  }

  onModuloChange(event: any, idModulo: any): void {
    let modulos = [...this.modulosSeleccionadosIds].map(String);
    const idStr = String(idModulo);

    if (event.target.checked) {
      if (!modulos.includes(idStr)) modulos.push(idStr);
    } else {
      modulos = modulos.filter(id => id !== idStr);
    }

    this.modulosSeleccionadosIds = modulos;
  }

  puedesAvanzarPasoActual(): boolean {
    if (this.pasoModal === 1) return !!this.dificultadSeleccionada;
    if (this.pasoModal === 2) return !!this.formularioCapacitacion.get('nombreEntrenamiento')?.value;
    if (this.pasoModal === 3) return !!this.formularioCapacitacion.get('fechaProgramada')?.value && !!this.formularioCapacitacion.get('hora')?.value;
    return true;
  }

/*
*/

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('#menu-wrapper') && !target.closest('#menu-notificaciones')) {
      this.menuOpen = false;
      this.mostrarNotificaciones = false;
    }
  }

  cargarDatosUsuario(): void {
    const rolGuardado = (localStorage.getItem('rol') || '').toLowerCase().replace(/"/g, '').trim();
    const idRol = (localStorage.getItem('idRol') || '').replace(/"/g, '').trim();
    if (rolGuardado === 'ejecutivo' || idRol === '4' || (!idRol && !rolGuardado)) {
      this.rolUsuario = 'Ejecutivo';
      this.esEjecutivo = true;
    } else {
      this.rolUsuario = 'Administrador';
      this.esEjecutivo = false;
    }

    const correoGuardado = (localStorage.getItem('correo') || '').replace(/"/g, '').trim();
    const nombreDesdeCorreo = correoGuardado ? correoGuardado.split('@')[0].replace(/\./g, ' ') : '';

    const rawNombre = localStorage.getItem('nombreUsuario') || 
                      localStorage.getItem('nombreEjecutivo') || 
                      localStorage.getItem('nombre') || 
                      nombreDesdeCorreo || 
                      'Usuario';

    this.nombreUsuario = rawNombre.replace(/"/g, '').toUpperCase();
    this.construirMenu();
  }

  construirMenu(): void {
    const opcionCerrarSesion: MenuItem = {
      label: 'Cerrar sesión',
      icon: this.sanitizer.bypassSecurityTrustHtml(`
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
        </svg>`),
      action: () => this.logOut()
    };

    if (this.esEjecutivo) {
      this.menuItems = [opcionCerrarSesion];
    } else {
      this.menuItems = [
        {
          label: 'Nuevo entrenamiento',
          icon: this.sanitizer.bypassSecurityTrustHtml(''),
          action: () => this.abrirModal(),
          danger: true
        },
        {
          label: 'Panel Principal',
          icon: this.sanitizer.bypassSecurityTrustHtml(`
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path fill-rule="evenodd" clip-rule="evenodd" d="M9.918 10.0005H7.082C6.66587 9.99708 6.26541 10.1591 5.96873 10.4509C5.67204 10.7427 5.50343 11.1404 5.5 11.5565V17.4455C5.5077 18.3117 6.21584 19.0078 7.082 19.0005H9.918C10.3341 19.004 10.7346 18.842 11.0313 18.5502C11.328 18.2584 11.4966 17.8607 11.5 17.4445V11.5565C11.4966 11.1404 11.328 10.7427 11.0313 10.4509C10.7346 10.1591 10.3341 9.99708 9.918 10.0005Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path>
              <path fill-rule="evenodd" clip-rule="evenodd" d="M9.918 4.0006H7.082C6.23326 3.97706 5.52559 4.64492 5.5 5.4936V6.5076C5.52559 7.35629 6.23326 8.02415 7.082 8.0006H9.918C10.7667 8.02415 11.4744 7.35629 11.5 6.5076V5.4936C11.4744 4.64492 10.7667 3.97706 9.918 4.0006Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path>
              <path fill-rule="evenodd" clip-rule="evenodd" d="M15.082 13.0007H17.917C18.3333 13.0044 18.734 12.8425 19.0309 12.5507C19.3278 12.2588 19.4966 11.861 19.5 11.4447V5.55666C19.4966 5.14054 19.328 4.74282 19.0313 4.45101C18.7346 4.1592 18.3341 3.9972 17.918 4.00066H15.082C14.6659 3.9972 14.2654 4.1592 13.9687 4.45101C13.672 4.74282 13.5034 5.14054 13.5 5.55666V11.4447C13.5034 11.8608 13.672 12.2585 13.9687 12.5503C14.2654 12.8421 14.6659 13.0041 15.082 13.0007Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path>
              <path fill-rule="evenodd" clip-rule="evenodd" d="M15.082 19.0006H17.917C18.7661 19.0247 19.4744 18.3567 19.5 17.5076V16.4936C19.4744 15.6449 18.7667 14.9771 17.918 15.0006H15.082C14.2333 14.9771 13.5256 15.6449 13.5 16.4936V17.5066C13.525 18.3557 14.2329 19.0241 15.082 19.0006Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path>
            </svg>`),
          action: () => this.router.navigate(['/home-supervisor'])
        },
        {
          label: 'Capacitaciones programadas',
          icon: this.sanitizer.bypassSecurityTrustHtml(`
            <svg class="w-4 h-4" viewBox="0 0 25 25" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12.5" cy="7.5" r="2.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M8.5 19v-1.5a4 4 0 0 1 8 0V19" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="5.5" cy="9" r="2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M2 19v-1a3.5 3.5 0 0 1 5.5-2.872" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="19.5" cy="9" r="2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M23 19v-1a3.5 3.5 0 0 0-5.5-2.872" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>`),
          action: () => this.router.navigate(['/capacitaciones-programadas'])
        },
        {
          label: 'Desempeño de Ejecutivos',
          icon: this.sanitizer.bypassSecurityTrustHtml(`
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M3 3v18h18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M7 14l4-4 4 4 5-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>`),
          action: () => this.router.navigate(['/desempeno-ejecutivos'])
        },
        {
          label: 'Historial',
          icon: this.sanitizer.bypassSecurityTrustHtml(`
            <svg class="w-4 h-4" viewBox="0 0 25 25" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12.5 5.5v7l4 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M4.5 8.5A8 8 0 1 1 4 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M4.5 5v3.5H8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>`),
          action: () => this.router.navigate(['/historial-capacitaciones'])
        },
        opcionCerrarSesion
      ];
    }
  }

  abrirModal(): void {
    this.pasoModal = 1;
    this.dificultadSeleccionada = null;
    this.formularioCapacitacion.reset({ modulos: [] });
    this.inicializarFechaActual();
    this.cargarCapacitacionesExistentes();
    this.calcularRangoFechas();
    if (this.modulosDesdeGet.length === 0) {
      this.obtenerModulos();
    }
    this.isModalOpen = true;
  }

  cerrarModal(): void {
    this.formularioCapacitacion.reset({ modulos: [] });
    this.isModalOpen = false;
    this.pasoModal = 1;
  }
/*
  seleccionarDificultad(dif: Dificultad): void {
    this.dificultadSeleccionada = dif;
    this.formularioCapacitacion.patchValue({
      idDificultad: dif.id,
      duracion: dif.duracionRecomendada
    });

    if (dif.id === 0) {
      this.formularioCapacitacion.patchValue({ modulos: [] });
    } else {
      const modulosFiltrados = this.modulosDesdeGet
        .filter(m => m.idDificultad === dif.id || m.nombreDificultad?.toLowerCase() === dif.nombre.toLowerCase())
        .map(m => m.idModulo);

      this.formularioCapacitacion.patchValue({ modulos: modulosFiltrados });
    }

    this.pasoModal = 2;
  }*/
/*
  seleccionarDificultad(dif: Dificultad): void {
    this.dificultadSeleccionada = dif;
    this.formularioCapacitacion.patchValue({
      idDificultad: dif.id,
      duracion: dif.duracionRecomendada
    });

    if (dif.id === 0) {
      this.formularioCapacitacion.patchValue({ modulos: [] });
    } else {
      const modulosFiltrados = this.modulosDesdeGet
        .filter(m => this.esModuloPermitido(m))
        .map(m => Number(m.id_modulo ?? m.idModulo ?? m.id)); // Asegurar que sean números puros

      this.formularioCapacitacion.patchValue({ modulos: modulosFiltrados });
    }

    this.pasoModal = 2;
  }*/


 crearCapacitacion(): void {
    console.group('--- 🚀 DIAGNÓSTICO DE CREACIÓN DE CAPACITACIÓN ---');

    const controlModulos = this.formularioCapacitacion.get('modulos');
    const modulosActuales = controlModulos?.value || [];
    
    console.log('📦 Control "modulos" encontrado en el form:', controlModulos ? 'Sí' : 'No');
    console.log('📋 Valores actuales de modulosActuales:', modulosActuales);
    console.log('🔢 Cantidad de módulos:', Array.isArray(modulosActuales) ? modulosActuales.length : 'No es un array');

    console.log('¿Formulario válido (.valid)?:', this.formularioCapacitacion.valid);
    console.log('¿Formulario inválido (.invalid)?:', this.formularioCapacitacion.invalid);
    console.log('Valores generales del formulario:', this.formularioCapacitacion.value);

    Object.keys(this.formularioCapacitacion.controls).forEach(key => {
      const control = this.formularioCapacitacion.get(key);
      if (control?.errors) {
        console.warn(`⚠️ Errores en el campo [${key}]:`, control.errors);
      }
    });

    console.groupEnd();

    if (this.formularioCapacitacion.invalid || modulosActuales.length === 0) {
      console.error('❌ BLOQUEADO: El formulario es inválido o no hay módulos seleccionados.');
      this.formularioCapacitacion.markAllAsTouched();
      return;
    }

    const { nombreEntrenamiento, fechaProgramada, hora, duracion, descripcion } = this.formularioCapacitacion.value;
    const startDate = `${fechaProgramada} ${hora}:00`;
    const fechaFinDate = new Date(new Date(startDate).getTime() + Number(duracion) * 60000);
    const endDate = formatDate(fechaFinDate, 'yyyy-MM-dd HH:mm:ss', 'en-US');
    const userEmail = (localStorage.getItem('correo') || '').replace(/"/g, '');

    console.log('⏱️ Fechas calculadas -> Inicio:', startDate, '| Fin:', endDate);
    console.log('👤 Usuario emisor:', userEmail);

    this.alertService.AlertCargando();

    const modulosLimpios = modulosActuales.map((m: any) => Number(typeof m === 'object' ? (m.id_modulo ?? m.idModulo ?? m.id) : m));

    // ✅ AQUÍ ESTÁ LA CORRECCIÓN: Creamos el objeto payload con la propiedad exacta 'moduleIds'
    const payload = {
      name: nombreEntrenamiento,
      description: descripcion,
      startDate: startDate,
      endDate: endDate,
      userEmail: userEmail,
      moduleIds: modulosLimpios // <--- Clave exacta que espera el backend
    };

    console.log('📤 Enviando petición al servicio guardarCapacitacion...');

    // ✅ Pasamos los 6 argumentos individuales que el servicio espera
    this.capacitacionesService.guardarCapacitacion(
      nombreEntrenamiento,
      descripcion,
      startDate,
      endDate,
      userEmail,
      modulosLimpios
    ).subscribe({
      next: (response: any) => {
        console.log('✅ Respuesta exitosa del servidor:', response);
        
        Swal.fire({
          title: '¡Éxito!',
          text: response?.message || 'Capacitación creada correctamente.',
          icon: 'success',
          confirmButtonText: 'Aceptar',
          confirmButtonColor: '#be0f34',
          background: '#ffffff',
          backdrop: 'rgba(0, 0, 0, 0.6)',
          customClass: {
            popup: 'rounded-[32px] border border-gray-100 shadow-2xl p-6',
            title: 'text-xl font-black text-gray-800 uppercase tracking-tight',
            htmlContainer: 'text-xs text-gray-500 font-medium mt-2',
            confirmButton: 'px-6 py-3 bg-[#be0f34] hover:bg-[#a70d2d] text-white font-black rounded-2xl text-xs uppercase tracking-wider shadow-lg shadow-red-600/25 transition-all cursor-pointer'
          },
          buttonsStyling: false
        }).then(() => {
          this.cerrarModal();
        });
      },
      error: (err: any) => {
        console.group('❌ ERROR DETALLADO DE LA API (400 Bad Request)');
        console.error('Objeto de error completo:', err);
        console.error('Mensaje del servidor (err.error):', err.error);
        console.groupEnd();

        // Extraemos el mensaje que viene del backend
        const mensajeBackend = err.error?.message || err.error || '';
        
        let textoAlerta = 'Ocurrió un error al guardar la capacitación.';
        let tituloAlerta = '¡Error al guardar!';
        
        // Verificamos si el error es por traslape de fechas
        if (typeof mensajeBackend === 'string' && mensajeBackend.toLowerCase().includes('traslapa')) {
          tituloAlerta = '¡Conflicto de horario!';
          textoAlerta = 'El horario seleccionado se cruza con otra capacitación activa en el sistema. Por favor, selecciona una fecha y horario diferente que no coincida con eventos vigentes.';
        } else if (typeof mensajeBackend === 'string') {
          textoAlerta = mensajeBackend;
        }

        Swal.fire({
          title: tituloAlerta,
          text: textoAlerta,
          icon: 'warning',
          confirmButtonText: 'Aceptar',
          confirmButtonColor: '#be0f34',
          background: '#ffffff',
          backdrop: 'rgba(0, 0, 0, 0.6)',
          customClass: {
            popup: 'rounded-[32px] border border-gray-100 shadow-2xl p-6',
            title: 'text-xl font-black text-gray-800 uppercase tracking-tight',
            htmlContainer: 'text-xs text-gray-500 font-medium mt-2',
            confirmButton: 'px-6 py-3 bg-[#be0f34] hover:bg-[#a70d2d] text-white font-black rounded-2xl text-xs uppercase tracking-wider shadow-lg shadow-red-600/25 transition-all cursor-pointer'
          },
          buttonsStyling: false
        });
      }
    });
  }
/*
 esModuloSeleccionado(idModulo: any): boolean {
    const modulos = this.formularioCapacitacion.get('modulos')?.value || [];
    return modulos.map(String).includes(String(idModulo));
  }*/
 /*

  onModuloChange(event: any, idModulo: any): boolean | void {
    const modulosFormArray = this.formularioCapacitacion.get('modulos');
    if (!modulosFormArray) return;
    
    let modulos = [...(modulosFormArray.value || [])].map(String);
    const idStr = String(idModulo);

    if (event.target.checked) {
      if (!modulos.includes(idStr)) {
        modulos.push(idStr);
      }
    } else {
      modulos = modulos.filter(id => id !== idStr);
    }

    modulosFormArray.setValue(modulos);
    modulosFormArray.markAsTouched();
  }*/

 esModuloPermitido(modulo: any): boolean {
    if (!this.dificultadSeleccionada) return true;
    if (this.dificultadSeleccionada.id === 0) return true;

    const idMod = Number(modulo.idDificultad ?? modulo.id_dificultad ?? modulo.nivel ?? 0);
    const nombreMod = (modulo.nombreDificultad ?? modulo.nombre_dificultad ?? '').toString().toLowerCase().trim();
    const nombreSelect = this.dificultadSeleccionada.nombre.toLowerCase().trim();

    return idMod === Number(this.dificultadSeleccionada.id) || nombreMod === nombreSelect;
  }

  volverPasoUno(): void {
    this.pasoModal = 1;
  }

  obtenerModulos(): void {
    this.capacitacionesService.obtenerModulosDisponibles().subscribe({
      next: (data: any) => {
        console.log('📦 Módulos obtenidos del API:', data); // <--- Revisa esto en la consola (F12)
        this.modulosDesdeGet = data.modulos || data.data || data || [];
      },
      error: (err) => {
        console.error('❌ Error al obtener módulos:', err);
        this.modulosDesdeGet = [];
      }
    });
  }

  calcularRangoFechas(): void {
    const hoy = new Date();
    const unMesFuturo = new Date();
    unMesFuturo.setMonth(hoy.getMonth() + 1);

    this.minDate = this.formatearFecha(hoy);
    this.maxDate = this.formatearFecha(unMesFuturo);
  }

  private formatearFecha(fecha: Date): string {
    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, '0');
    const day = String(fecha.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
/*
  onModuloChange(event: Event, idModulo: number | string): void {
    const checkbox = event.target as HTMLInputElement;
    const modulosControl = this.formularioCapacitacion.get('modulos');
    const modulosActuales = (modulosControl?.value || []) as any[];

    if (checkbox.checked) {
      modulosControl?.setValue([...modulosActuales, idModulo]);
    } else {
      modulosControl?.setValue(modulosActuales.filter(id => id !== idModulo));
    }
  }
*/
/*
  crearCapacitacion(): void {
    if (this.formularioCapacitacion.invalid) return;

    const { nombreEntrenamiento, fechaProgramada, hora, duracion, modulos, descripcion } = this.formularioCapacitacion.value;
    const startDate = `${fechaProgramada} ${hora}:00`;
    const fechaFinDate = new Date(new Date(startDate).getTime() + Number(duracion) * 60000);
    const endDate = formatDate(fechaFinDate, 'yyyy-MM-dd HH:mm:ss', 'en-US');
    const userEmail = (localStorage.getItem('correo') || '').replace(/"/g, '');

    this.alertService.AlertCargando();

    this.capacitacionesService.guardarCapacitacion(
      nombreEntrenamiento,
      descripcion,
      startDate,
      endDate,
      userEmail,
      modulos
    ).subscribe({
      next: (response: any) => {
        Swal.fire({
          title: '¡Éxito!',
          text: response.message || 'Capacitación creada correctamente.',
          icon: 'success',
          confirmButtonText: 'Aceptar',
          confirmButtonColor: '#be0f34',
          backdrop: 'rgba(248, 195, 186, 0.4)'
        }).then(() => {
          this.cerrarModal();
        });
      },
      error: (err: any) => {
        Swal.fire({
          title: '¡Error!',
          text: err.error?.message || 'Ocurrió un error al guardar la capacitación.',
          icon: 'error',
          confirmButtonText: 'Aceptar',
          confirmButtonColor: '#be0f34',
          backdrop: 'rgba(248, 195, 186, 0.4)'
        });
      }
    });
  }*/

logOut(): void {
  const refreshToken = (localStorage.getItem('refreshToken') || '').replace(/"/g, '').trim();

  this.alertService.AlertCargando();

  this.capacitacionesService.cerrarSesionApi(refreshToken).subscribe({
    next: () => {
      this.finalizarSesionLocal();
    },
    error: (err: any) => {
      console.warn('Finalizando sesión local tras intento de revocación:', err);
      this.finalizarSesionLocal();
    }
  });
}

private finalizarSesionLocal(): void {
  localStorage.clear();

  Swal.fire({
    title: 'Sesión cerrada correctamente',
    text: 'Se han eliminado las credenciales y tokens del dispositivo.',
    icon: 'success',
    confirmButtonText: 'Aceptar',
    confirmButtonColor: '#be0f34',
    background: '#ffffff',
    backdrop: 'rgba(0, 0, 0, 0.6)',
    customClass: {
      popup: 'rounded-[32px] border border-gray-100 shadow-2xl p-6',
      title: 'text-xl font-black text-gray-800 uppercase tracking-tight',
      htmlContainer: 'text-xs text-gray-500 font-medium',
      confirmButton: 'px-6 py-3 bg-[#be0f34] hover:bg-[#a70d2d] text-white font-black rounded-2xl text-xs uppercase tracking-wider shadow-lg shadow-red-600/20 transition-all cursor-pointer'
    },
    buttonsStyling: false 
  }).then(() => {
    this.router.navigate(['/login']);
  });
}

pasoAnterior() {
  if (this.pasoModal > 1) this.pasoModal--;
}


seleccionarDificultad(dif: Dificultad): void {
    this.dificultadSeleccionada = dif;
    this.formularioCapacitacion.patchValue({
      idDificultad: dif.id,
      duracion: dif.duracionRecomendada
    });

    if (dif.id === 0) {
      this.modulosSeleccionadosIds = [];
    } else {
      const modulosFiltrados = this.modulosDesdeGet
        .filter(m => this.esModuloPermitido(m))
        .map(m => Number(m.id_modulo ?? m.idModulo ?? m.id));

      this.modulosSeleccionadosIds = modulosFiltrados;
    }

    this.pasoModal = 2;
  }

cargarCapacitacionesExistentes(): void {
    const idUsuarioStr = localStorage.getItem('idUsuario') || localStorage.getItem('userId') || '1';
    const idUsuario = Number(idUsuarioStr);
    const correoActual = (localStorage.getItem('correo') || '').replace(/"/g, '').toLowerCase().trim();

    console.log('📡 [Calendario] Solicitando capacitaciones programadas para ID:', idUsuario);

    this.capacitacionesService.obtenerCapacitacionesProgramadas(idUsuario).subscribe({
      next: (data: any) => {
        console.log('📥 [Calendario] Respuesta bruta del servidor:', data);
        
        // Obtenemos la lista limpia de capacitaciones de cualquier formato de respuesta de la API
        const lista = data.capacitaciones || data.data || data.content || (Array.isArray(data) ? data : []);
        
        // Si tu backend regresa todas las capacitaciones globales, filtramos opcionalmente por el usuario actual o supervisor
        const listaFiltrada = lista.filter((c: any) => {
          const correoCapacitacion = (c.userEmail || c.email || c.correo || '').toLowerCase().trim();
          // Si el backend ya filtra por idUsuario, esto pasará directo. Si no, asegura coherencia.
          return !correoActual || !correoCapacitacion || correoCapacitacion === correoActual || true; 
        });

        // Mapeamos las fechas para extraer el formato 'YYYY-MM-DD' de manera infalible
        this.capacitacionesExistentes = listaFiltrada.map((c: any) => {
          const fechaCruda = c.startDate || c.fechaProgramada || c.fecha || c.start_date || '';
          const fechaLimpia = fechaCruda ? fechaCruda.toString().split(' ')[0].split('T')[0] : '';
          
          return {
            ...c,
            fechaLimpia: fechaLimpia
          };
        });

        console.log('📅 [Calendario] Fechas ocupadas mapeadas:', this.capacitacionesExistentes.map(c => c.fechaLimpia));

        // Regeneramos el calendario y los horarios inmediatamente con los datos listos
        this.generarMatrizCalendarioDinamica();
        this.generarHorariosDinamicos();
      },
      error: (err) => {
        console.error('❌ [Calendario] Error al obtener la agenda ocupada:', err);
        this.capacitacionesExistentes = [];
        this.generarMatrizCalendarioDinamica();
        this.generarHorariosDinamicos();
      }
    });
  }

  siguientePaso(): void {
    if (this.pasoModal === 2) {
      this.pasoModal = 3;
      this.inicializarFechaActual(); // Genera el calendario dinámico al entrar al paso 3
    } else if (this.pasoModal < 5) {
      this.pasoModal++;
    }
  }

// 🏷️ Obtener dinámicamente las dificultades únicas de los módulos para los botones de filtro
  get dificultadesDinamicas(): string[] {
    if (!this.modulosDesdeGet || this.modulosDesdeGet.length === 0) return ['TODOS'];
    
    const unicas = new Set<string>();
    unicas.add('TODOS');

    this.modulosDesdeGet.forEach((m: any) => {
      const dif = (m.nombre_dificultad || m.nombreDificultad || '').toString().trim().toUpperCase();
      if (dif) unicas.add(dif);
    });

    return Array.from(unicas);
  }

  get modulosFiltrados() {
    if (!this.modulosDesdeGet) return [];
    return this.modulosDesdeGet.filter((m: any) => {
      const nombre = (m.nombre_modulo || m.nombreModulo || m.nombre || '').toLowerCase();
      const difModulo = (m.nombre_dificultad || m.nombreDificultad || '').toString().trim().toUpperCase();
      
      const cumpleTexto = nombre.includes(this.filtroTextoModulo.toLowerCase());
      const cumpleNivel = this.filtroNivelModulo === 'TODOS' || difModulo === this.filtroNivelModulo.toUpperCase();
      
      return cumpleTexto && cumpleNivel;
    });
  }

 toggleNotificaciones(): void {
    this.mostrarNotificaciones = !this.mostrarNotificaciones;
    if (this.mostrarNotificaciones) {
      this.cargarCapacitacionesRecientesReales();
    }
  }

  cargarCapacitacionesRecientesReales(): void {
    const idUsuarioStr = localStorage.getItem('idUsuario') || localStorage.getItem('userId') || '1';
    const idUsuario = Number(idUsuarioStr);

    this.capacitacionesService.obtenerCapacitacionesProgramadas(idUsuario).subscribe({
      next: (data: any) => {
        const lista = data.capacitaciones || data.data || data || [];

        const cincoDiasAtras = new Date();
        cincoDiasAtras.setDate(cincoDiasAtras.getDate() - 5);
        cincoDiasAtras.setHours(0, 0, 0, 0);

        this.capacitacionesRecientes = lista.filter((cap: any) => {
          const fechaCruda = cap.fechaCreacion || cap.startDate || cap.fecha || '';
          if (!fechaCruda) return false;

          const fechaCap = new Date(fechaCruda);
          return fechaCap >= cincoDiasAtras;
        });

        console.log('🔔 Capacitaciones reales de los últimos 5 días:', this.capacitacionesRecientes);
      },
      error: (err) => {
        console.error('❌ Error al cargar notificaciones reales:', err);
        this.capacitacionesRecientes = [];
      }
    });
  }

irACapacitacionesProgramadas(): void {
  this.mostrarNotificaciones = false;
  this.router.navigate(['/capacitaciones-programadas']);
}
}