import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule, HttpHeaders } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

export interface SesionBasica {
  idSesion: number;
  nombre: string;
  fechaActivacion: string;
  fechaFin: string;
  numModulos: number;
  estado?: string;
}

export interface RespuestaHistorialUsuario {
  success: boolean;
  statusCode: number;
  message: string;
  data: any[];
}

export interface ModuloDetalle {
  idModulo: number;
  nombreModulo: string;
  idDificultad: number;
  nombreDificultad: string;
  descripcionLead: string;
}

export interface EjecutivoDetalle {
  idEjecutivo: number;
  nombre: string;
  celular: string;
  aceptado: boolean;
}

export interface DetalleSesion {
  idSesion: number;
  idCapacitacion: number;
  nombre: string;
  descripcion: string;
  fechaActivacion: string;
  fechaFin: string;
  clave: string;
  estado: string;
  modulos: ModuloDetalle[];
  executives: EjecutivoDetalle[]; // Corregido de ejecutivos a executives
}

@Component({
  selector: 'app-historial-capacitaciones',
  standalone: true,
  imports: [CommonModule, HttpClientModule, FormsModule],
  templateUrl: './historial-capacitaciones.component.html',
  styleUrl: './historial-capacitaciones.component.scss'
})
export class HistorialCapacitacionesComponent implements OnInit {

  private http = inject(HttpClient);
  
  private baseUrl = '/efectivaleria-entrenador/api';

  sesiones: SesionBasica[] = [];
  detalleSeleccionado: DetalleSesion | null = null;
  
  loading = false;
  loadingDetalle = false;
  error = '';

  // Filtros de Búsqueda, Estado y Rango de Fechas
  busqueda: string = '';
  filtroEstado: string = 'TODOS';
  fechaInicio: string = '';
  fechaFin: string = '';

  // Paginación
  paginaActual: number = 1;
  itemsPorPagina: number = 10;

  ngOnInit(): void {
    console.log('Inicializando HistorialCapacitacionesComponent...');
    const rawId = localStorage.getItem('userId') || 
                  localStorage.getItem('idSupervisor') || 
                  localStorage.getItem('idUsuario') || '1';

    const idUsuario = rawId ? rawId.replace(/"/g, '').trim() : '1';
    console.log('ID de usuario obtenido para historial:', idUsuario);
    
    this.obtenerHistorialSesiones(idUsuario);
  }

  private getAuthHeaders(): { headers: HttpHeaders } {
    const rawToken = localStorage.getItem('accessToken') || localStorage.getItem('token') || '';
    const tokenLimpio = rawToken ? rawToken.replace(/"/g, '').trim() : '';

    console.log('VALOR REAL DEL TOKEN:', tokenLimpio ? tokenLimpio : 'TOKEN VACÍO');

    return {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${tokenLimpio}`,
        'Content-Type': 'application/json'
      })
    };
  }

  obtenerHistorialSesiones(idUsuario: string): void {
    this.loading = true;
    this.error = '';

    this.http.get<RespuestaHistorialUsuario>(`${this.baseUrl}/historial/usuario/${idUsuario}`, this.getAuthHeaders()).subscribe({
      next: (response) => {
        console.log('Respuesta de historial de usuario:', response);
        
        const listaCruda = response?.data || [];

        this.sesiones = listaCruda.map((item: any) => ({
          idSesion: item.sessionId ?? item.idSesion,
          nombre: item.name ?? item.nombre ?? 'Sin nombre',
          fechaActivacion: item.startDate ?? item.fechaActivacion,
          fechaFin: item.endDate ?? item.fechaFin,
          numModulos: item.moduleCount ?? item.numModulos ?? 0,
          estado: item.estado ?? 'FINALIZADA'
        }));

        console.log('Sesiones mapeadas correctamente:', this.sesiones);
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al cargar historial:', err);
        this.error = 'No se pudo cargar el historial de sesiones.';
        this.loading = false;
      }
    });
  }

  // Filtrado multivariable
  get sesionesFiltradas(): SesionBasica[] {
    return this.sesiones.filter(sesion => {
      const termino = this.busqueda.toLowerCase().trim();
      
      const coincideNombre = sesion.nombre ? sesion.nombre.toLowerCase().includes(termino) : false;
      const coincideFechaTexto = sesion.fechaActivacion ? sesion.fechaActivacion.toLowerCase().includes(termino) : false;
      const coincideBusqueda = !termino || coincideNombre || coincideFechaTexto;

      const estadoSesion = (sesion.estado || 'FINALIZADA').toUpperCase();
      const coincideEstado = this.filtroEstado === 'TODOS' || estadoSesion === this.filtroEstado;

      let coincidePeriodo = true;
      if (sesion.fechaActivacion) {
        const fechaSesionMs = new Date(sesion.fechaActivacion).getTime();

        if (this.fechaInicio) {
          const inicioMs = new Date(this.fechaInicio + 'T00:00:00').getTime();
          if (fechaSesionMs < inicioMs) coincidePeriodo = false;
        }

        if (this.fechaFin && coincidePeriodo) {
          const finMs = new Date(this.fechaFin + 'T23:59:59').getTime();
          if (fechaSesionMs > finMs) coincidePeriodo = false;
        }
      }

      return coincideBusqueda && coincideEstado && coincidePeriodo;
    });
  }

  get sesionesPaginadas(): SesionBasica[] {
    const inicio = (this.paginaActual - 1) * this.itemsPorPagina;
    return this.sesionesFiltradas.slice(inicio, inicio + this.itemsPorPagina);
  }

  get totalPaginas(): number {
    return Math.ceil(this.sesionesFiltradas.length / this.itemsPorPagina) || 1;
  }

  get inicioRegistro(): number {
    return this.sesionesFiltradas.length === 0 ? 0 : (this.paginaActual - 1) * this.itemsPorPagina + 1;
  }

  get finRegistro(): number {
    const calculo = this.paginaActual * this.itemsPorPagina;
    return calculo > this.sesionesFiltradas.length ? this.sesionesFiltradas.length : calculo;
  }

  cambiarPagina(pagina: number): void {
    if (pagina >= 1 && pagina <= this.totalPaginas) {
      this.paginaActual = pagina;
    }
  }

  onFiltroChange(): void {
    this.paginaActual = 1;
  }

  limpiarFechas(): void {
    this.fechaInicio = '';
    this.fechaFin = '';
    this.onFiltroChange();
  }

  verDetalle(idSesion: number): void {
    console.log(`Consultando detalle de la sesión ID: ${idSesion}`);
    this.loadingDetalle = true;
    
    this.http.get<any>(`${this.baseUrl}/historial/${idSesion}`, this.getAuthHeaders()).subscribe({
      next: (response) => {
        console.log('Detalle de sesión recibido:', response);
        const data = response?.data || response;

        // Mapeo adaptado exactamente a la estructura JSON que arroja tu endpoint /historial/{id}
        this.detalleSeleccionado = {
          idSesion: data.sessionId ?? data.idSesion,
          idCapacitacion: data.trainingId ?? data.idCapacitacion ?? 0,
          nombre: data.name ?? data.nombre ?? 'Sin nombre',
          descripcion: data.description ?? data.descripcion ?? '',
          fechaActivacion: data.startDate ?? data.fechaActivacion,
          fechaFin: data.endDate ?? data.fechaFin,
          clave: data.enrollmentKey ?? data.key ?? data.clave ?? 'N/A',
          estado: data.status ?? data.estado ?? 'FINALIZADA',
          modulos: (data.modules ?? data.modulos ?? []).map((m: any) => ({
            idModulo: m.id_modulo ?? m.moduleId ?? m.idModulo,
            nombreModulo: m.nombre_modulo ?? m.name ?? m.nombreModulo ?? m.nombre,
            idDificultad: m.id_dificultad ?? m.difficultyId ?? m.idDificultad ?? 0,
            nombreDificultad: m.nombre_dificultad ?? m.difficultyName ?? m.nombreDificultad ?? 'Normal',
            descripcionLead: m.descripcion_lead ?? m.description ?? m.descripcionLead ?? m.descripcion ?? ''
          })),
          executives: (data.executives ?? data.ejecutivos ?? []).map((e: any) => ({
            idEjecutivo: e.executiveId ?? e.idEjecutivo,
            nombre: e.name ?? e.nombre,
            celular: e.phone ?? e.celular ?? '',
            aceptado: e.accepted ?? e.aceptado ?? false
          }))
        };

        console.log('Detalle mapeado correctamente:', this.detalleSeleccionado);
        this.loadingDetalle = false;
      },
      error: (err) => {
        console.error('Error al consultar el detalle de la sesión:', err);
        this.loadingDetalle = false;
      }
    });
  }

  cerrarModal(): void {
    console.log('Cerrando modal de detalle de sesión.');
    this.detalleSeleccionado = null;
  }
}