import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import Swal from 'sweetalert2';
import { FormsModule } from '@angular/forms';

declare const html2pdf: any;

export interface Ejecutivo {
  idEjecutivo: number;
  nombre: string;
  celular: string;
  idSesion: number;
  aceptado: boolean;
  actividadActual?: string;
  score?: number;
}

export interface CapacitacionDesempeno {
  idSesion: number;
  nombreCapacitacion: string;
  claveCapacitacion: string;
  ejecutivos: Ejecutivo[];
}

export interface DetalleIntento {
  idIntento: number;
  score: number;
  transcripcion?: string;
  logrosList?: string[];
  mejorasList?: string[];
  cargando?: boolean;
}

export interface ModuloPanel {
  idModulo: number;
  nombreModulo: string;
  nombreDificultad: string;
  mejorScore?: number;
  numIntentos: number;
  idUltimoIntento?: number;
  expandido?: boolean;
  detalleIntento?: DetalleIntento;
}

export interface PanelEjecutivo {
  idEjecutivo: number;
  idSesion: number;
  nombre: string;
  nombreCapacitacion: string;
  modulos: ModuloPanel[];
  promedioGlobal?: number;
  totalIntentos?: number;
}

@Component({
  selector: 'app-desempeno-ejecutivos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './desempeno-ejecutivos.component.html',
  styleUrl: './desempeno-ejecutivos.component.scss',
})
export class DesempenoEjecutivosComponent implements OnInit {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);
  private baseUrl = '/efectivaleria-entrenador/api';

  capacitacionData: CapacitacionDesempeno | null = null;
  cargando: boolean = true;
  modalDetalleAbierta: boolean = false;
  cargandoDetalle: boolean = false;
  ejecutivoSeleccionado: Ejecutivo | null = null;
  panelDetalle: PanelEjecutivo | null = null;
moduloSeleccionadoId: string = 'GENERAL';
  ngOnInit(): void {
    this.obtenerSesionYEjecutivos();
  }

  private getAuthHeaders(): { headers: HttpHeaders } {
    const rawToken =
      localStorage.getItem('accessToken') ||
      localStorage.getItem('token') ||
      '';
    const tokenLimpio = rawToken ? rawToken.replace(/"/g, '').trim() : '';

    return {
      headers: new HttpHeaders({
        Authorization: `Bearer ${tokenLimpio}`,
        'Content-Type': 'application/json',
      }),
    };
  }

  obtenerSesionYEjecutivos(): void {
    const rawId =
      localStorage.getItem('userId') ||
      localStorage.getItem('idSupervisor') ||
      localStorage.getItem('idUsuario');

    const idUsuario = rawId ? rawId.replace(/"/g, '').trim() : '';

    if (!idUsuario) {
      this.capacitacionData = null;
      this.cargando = false;
      return;
    }

    this.cargando = true;

    this.http
      .get<any>(
        `${this.baseUrl}/principal/sesion-activa/${idUsuario}`,
        this.getAuthHeaders(),
      )
      .subscribe({
        next: (response) => {
          const sesionRes = response?.data || response;
          const idSesionValido = sesionRes?.sessionId ?? sesionRes?.idSesion;

          if (idSesionValido !== undefined && idSesionValido !== null) {
            this.capacitacionData = {
              idSesion: idSesionValido,
              nombreCapacitacion:
                sesionRes.trainingProgramName ||
                sesionRes.nombreCapacitacion ||
                'CAPACITACIÓN ACTIVA',
              claveCapacitacion:
                sesionRes.enrollmentKey || sesionRes.claveCapacitacion || '',
              ejecutivos: [],
            };

            this.obtenerEjecutivosYDetalles(idSesionValido);
          } else {
            this.capacitacionData = null;
            this.cargando = false;
          }
        },
        error: (err: any) => {
          console.error('❌ Error al obtener sesión activa:', err);
          this.capacitacionData = null;
          this.cargando = false;
        },
      });
  }

  obtenerEjecutivosYDetalles(idSesion: number): void {
    this.http
      .get<any>(
        `${this.baseUrl}/principal/sesion/${idSesion}/ejecutivos`,
        this.getAuthHeaders(),
      )
      .subscribe({
        next: (response) => {
          const datosEjecutivos = response?.data || response;
          const arrOriginal = Array.isArray(datosEjecutivos)
            ? datosEjecutivos
            : datosEjecutivos?.ejecutivos || [];

          const listaEjecutivos: Ejecutivo[] = arrOriginal
            .map((e: any) => ({
              idEjecutivo: e.id_ejecutivo ?? e.idEjecutivo ?? e.id ?? e.userId,
              nombre: e.nombre || e.nombreUsuario || 'Sin nombre',
              celular: e.celular || e.telefono || '',
              idSesion: e.id_sesion ?? e.idSesion ?? idSesion,
              aceptado: e.aceptado ?? true,
              score: e.ultimo_score ?? e.score ?? 0,
            }))
            .filter((e: Ejecutivo) => e.aceptado !== false);

          if (listaEjecutivos.length === 0) {
            if (this.capacitacionData) {
              this.capacitacionData.ejecutivos = [];
            }
            this.cargando = false;
            return;
          }

          const peticionesHistorial = listaEjecutivos.map((ejecutivo) => {
            const idEje = ejecutivo.idEjecutivo;
            return this.http
              .get<any>(
                `${this.baseUrl}/historial/sesion/${idSesion}/ejecutivo/${idEje}`,
                this.getAuthHeaders(),
              )
              .pipe(
                catchError((err) => {
                  return of(null);
                }),
              );
          });

          forkJoin(peticionesHistorial).subscribe({
            next: (historiales) => {
              listaEjecutivos.forEach((ejecutivo, index) => {
                const resHistorial =
                  historiales[index]?.data || historiales[index];

                const intentos =
                  resHistorial?.attempts ||
                  resHistorial?.intentos ||
                  resHistorial ||
                  [];

                if (Array.isArray(intentos) && intentos.length > 0) {
                  const mejorScoreGlobal = Math.max(
                    ...intentos.map((i: any) => Number(i.score ?? 0)),
                  );

                  const ultimoIntento = intentos[intentos.length - 1];
                  const scoreUltimo = Number(ultimoIntento.score ?? 0);

                  let moduloActualNum = 1;
                  if (scoreUltimo >= 80) {
                    moduloActualNum = 2;
                  }

                  const nombreMod =
                    ultimoIntento.nombre_modulo ||
                    ultimoIntento.nombreModulo ||
                    'PROSPECCIÓN INICIAL';

                  ejecutivo.actividadActual = `MÓDULO ${moduloActualNum}: ${nombreMod.toUpperCase()}`;
                  ejecutivo.score = mejorScoreGlobal;
                } else {
                  ejecutivo.actividadActual = 'MÓDULO 1: PROSPECCIÓN INICIAL';
                  ejecutivo.score = ejecutivo.score ?? 0;
                }
              });

              if (this.capacitacionData) {
                this.capacitacionData.ejecutivos = listaEjecutivos;
              }

              this.cargando = false;
            },
            error: (err: any) => {
              this.cargando = false;
            },
          });
        },
        error: (err: any) => {
          this.cargando = false;
        },
      });
  }

  verDetalleEjecutivo(ejecutivo: Ejecutivo): void {
    if (!this.capacitacionData) return;

    this.ejecutivoSeleccionado = ejecutivo;
    this.panelDetalle = null;
    this.cargandoDetalle = true;
    this.modalDetalleAbierta = true;

    const idSesion = this.capacitacionData.idSesion;
    const idEjecutivo = ejecutivo.idEjecutivo;
    const clave = this.capacitacionData.claveCapacitacion;
    const celular = ejecutivo.celular;

    forkJoin({
      panel: this.http
        .get<any>(
          `${this.baseUrl}/ejecutivo/panel?clave=${clave}&celular=${celular}`,
          this.getAuthHeaders(),
        )
        .pipe(catchError((e) => of(null))),

      historial: this.http
        .get<any>(
          `${this.baseUrl}/historial/sesion/${idSesion}/ejecutivo/${idEjecutivo}`,
          this.getAuthHeaders(),
        )
        .pipe(catchError((e) => of(null))),
    }).subscribe({
      next: ({ panel, historial }) => {
        const rawPanel = panel?.data || panel;
        const rawHistorial = historial?.data || historial;

        const intentosList =
          rawHistorial?.attempts ||
          rawHistorial?.intentos ||
          (Array.isArray(rawHistorial) ? rawHistorial : []);

        let modulosMapeados: ModuloPanel[] = [];
        let sumaScores = 0;

        if (intentosList.length > 0) {
          const contadoresModulos: { [key: number]: number } = {};

          // 1. Mapeamos todos los intentos asignándoles su número de intento secuencial por módulo
          const intentosMapeadosTemp = intentosList.map((intento: any, index: number) => {
            const idIntentoVal = intento.id_intento ?? intento.idIntento ?? (index + 1);
            const scoreVal = Number(intento.score ?? 0);
            sumaScores += scoreVal;

            let nombreModVal = intento.nombre_modulo || intento.nombreModulo || intento.moduloNombre || '';
            let numeroModulo = intento.numero_modulo || intento.moduloNumero;
            const textoLower = (nombreModVal + ' ' + (intento.transcripcion || '')).toLowerCase();

            if (!numeroModulo) {
              if (textoLower.includes('difíciles') || textoLower.includes('atención a clientes') || textoLower.includes('cliente difícil')) {
                numeroModulo = 2;
              } else {
                numeroModulo = 1;
              }
            }

            numeroModulo = Number(numeroModulo);

            if (!contadoresModulos[numeroModulo]) {
              contadoresModulos[numeroModulo] = 1;
            } else {
              contadoresModulos[numeroModulo]++;
            }

            const numeroIntentoActual = contadoresModulos[numeroModulo];

            nombreModVal = nombreModVal
              .replace(/módulo\s*\d*[:\s-]*/gi, '')
              .replace(/^\d+[:\s-]*/g, '')
              .trim()
              .toUpperCase();

            if (!nombreModVal) {
              nombreModVal = numeroModulo === 2 ? 'ATENCIÓN A CLIENTES DIFÍCILES' : 'PROSPECCIÓN INICIAL';
            }

            const feedback = intento.feedback || {};
            const logrosRaw = feedback.puntos_fuertes || feedback.puntosFuertes || feedback.logros || '';
            const logrosList = logrosRaw ? logrosRaw.split('\n').filter((p: string) => p.trim()) : ['Puntos clave abordados correctamente.'];

            const mejorasRaw = feedback.areas_por_mejorar || feedback.areasPorMejorar || feedback.mejoras_logradas || feedback.areasMejora || '';
            const mejorasList = mejorasRaw ? mejorasRaw.split('\n').filter((p: string) => p.trim()) : ['Sin observaciones registradas.'];

            const detalleObj: DetalleIntento = {
              idIntento: idIntentoVal,
              score: scoreVal,
              transcripcion: intento.transcripcion || 'Transcripción registrada en la sesión.',
              logrosList: logrosList,
              mejorasList: mejorasList,
              cargando: false
            };

            return {
              idModulo: numeroModulo,
              nombreModulo: `MÓDULO ${String(numeroModulo).padStart(2, '0')}: ${nombreModVal}`,
              nombreDificultad: 'ESTÁNDAR',
              mejorScore: scoreVal,
              numIntentos: numeroIntentoActual, // El número de intento real (1, 2, 3...)
              idUltimoIntento: idIntentoVal,
              expandido: true,
              detalleIntento: detalleObj
            };
          });

          modulosMapeados = intentosMapeadosTemp;
        } else {
          modulosMapeados.push({
            idModulo: 1,
            nombreModulo: 'MÓDULO 01: PROSPECCIÓN INICIAL',
            nombreDificultad: 'ESTÁNDAR',
            mejorScore: ejecutivo.score ?? 0,
            numIntentos: 1,
            expandido: true,
            detalleIntento: {
              idIntento: 1,
              score: ejecutivo.score ?? 0,
              transcripcion: 'Información recuperada del registro general.',
              logrosList: ['Evaluación inicial completada.'],
              mejorasList: ['Ninguna.'],
              cargando: false,
            },
          });
        }

        const totalIntentos = modulosMapeados.length;
        const promedioCalculado = totalIntentos > 0 ? Math.round(sumaScores / totalIntentos) : (ejecutivo.score ?? 0);

        this.panelDetalle = {
          idEjecutivo: rawPanel?.id_ejecutivo ?? rawPanel?.idEjecutivo ?? idEjecutivo,
          idSesion: rawPanel?.id_sesion ?? rawPanel?.idSesion ?? idSesion,
          nombre: rawPanel?.nombre || rawHistorial?.executiveName || ejecutivo.nombre,
          nombreCapacitacion: rawPanel?.nombre_capacitacion ?? rawPanel?.nombreCapacitacion ?? this.capacitacionData?.nombreCapacitacion ?? '',
          promedioGlobal: promedioCalculado,
          totalIntentos: totalIntentos,
          modulos: modulosMapeados,
        };

        this.cargandoDetalle = false;
      },
      error: (err: any) => {
        this.cargandoDetalle = false;
      },
    });
  }

  toggleDetalleModulo(modulo: ModuloPanel): void {
    modulo.expandido = !modulo.expandido;
    if (modulo.expandido && !modulo.detalleIntento && modulo.idUltimoIntento) {
      this.cargarDetalleIntentoModulo(modulo);
    }
  }

  private cargarDetalleIntentoModulo(modulo: ModuloPanel): Promise<void> {
    return new Promise((resolve) => {
      if (!modulo.idUltimoIntento) {
        resolve();
        return;
      }

      modulo.detalleIntento = {
        idIntento: modulo.idUltimoIntento,
        score: modulo.mejorScore ?? 0,
        cargando: true,
      };

      this.http
        .get<any>(
          `${this.baseUrl}/ejecutivo/intento/${modulo.idUltimoIntento}`,
          this.getAuthHeaders(),
        )
        .subscribe({
          next: (response) => {
            const res = response?.data || response;
            const feedback = res.feedback || {};

            const logrosRaw = feedback.mejoras_logradas || feedback.mejorasLogradas || '';
            const logrosList = logrosRaw ? logrosRaw.split('\n').filter((p: string) => p.trim()) : ['Puntos clave abordados correctamente.'];

            const mejorasRaw = feedback.areas_por_mejorar || feedback.areasPorMejorar || '';
            const mejorasList = mejorasRaw ? mejorasRaw.split('\n').filter((p: string) => p.trim()) : ['Sin observaciones registradas.'];

            modulo.detalleIntento = {
              idIntento: res.id_intento ?? res.idIntento,
              score: res.score ?? modulo.mejorScore ?? 0,
              transcripcion: res.transcripcion || 'Sin transcripción registrada.',
              logrosList: logrosList,
              mejorasList: mejorasList,
              cargando: false,
            };

            resolve();
          },
          error: (err: any) => {
            if (modulo.detalleIntento) modulo.detalleIntento.cargando = false;
            resolve();
          },
        });
    });
  }

  async descargarPDF(): Promise<void> {
    if (!this.panelDetalle || !this.ejecutivoSeleccionado) return;
    Swal.fire({
      title: '<div style="color: #111827; font-size: 18px; font-weight: 900; text-transform: uppercase;">Generando PDF</div>',
      text: 'Consolidando toda la información del reporte...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
      customClass: { popup: 'rounded-3xl shadow-2xl' }
    });

    const estadosOriginales = this.panelDetalle.modulos.map((m) => Boolean(m.expandido));
    const llamadasPendientes: Promise<void>[] = [];

    for (const modulo of this.panelDetalle.modulos) {
      modulo.expandido = true;
      if (modulo.idUltimoIntento && !modulo.detalleIntento) {
        llamadasPendientes.push(this.cargarDetalleIntentoModulo(modulo));
      }
    }

    await Promise.all(llamadasPendientes);
    this.cdr.detectChanges();

    const nombreEje = this.ejecutivoSeleccionado.nombre.replace(/\s+/g, '_').toUpperCase();
    const nombreCap = this.panelDetalle.nombreCapacitacion.replace(/\s+/g, '_').toUpperCase();
    const nombreArchivo = `DETALLES_DE_AVANCE_${nombreEje}_CAPACITACION_${nombreCap}.pdf`;

    try {
      const html2pdfModule = await import('html2pdf.js');
      const exporter = html2pdfModule.default || html2pdfModule;
      const elemento = document.getElementById('reporte-pdf-content');
      if (!elemento) throw new Error('Contenedor de reporte no encontrado');
      elemento.classList.add('impresion-pdf-modo');
      const opciones = {
        margin: [5, 5, 5, 5] as [number, number, number, number],
        filename: nombreArchivo,
        image: { type: 'jpeg' as const, quality: 0.95 },
        html2canvas: { 
          scale: 2, 
          logging: false, 
          useCORS: true, 
          letterRendering: true,
          scrollY: 0 
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const },
       // pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
        pagebreak: { mode: ['css', 'legacy'] }
      };

      await exporter().set(opciones).from(elemento).save();

      elemento.classList.remove('impresion-pdf-modo');
      Swal.close();
    } catch (error) {
      Swal.fire({
        title: '<div style="color: #111827; font-size: 18px; font-weight: 900;">Error al exportar</div>',
        text: 'Ocurrió un inconveniente al generar el archivo PDF.',
        icon: 'error',
        confirmButtonColor: '#be0f34',
        customClass: { popup: 'rounded-3xl' }
      });
    } finally {
      this.panelDetalle.modulos.forEach((m, idx) => {
        m.expandido = estadosOriginales[idx];
      });
      this.cdr.detectChanges();
    }
  }

  cerrarModal(): void {
    this.modalDetalleAbierta = false;
    this.ejecutivoSeleccionado = null;
    this.panelDetalle = null;
  }

getInicialEjecutivo(): string {
    return this.ejecutivoSeleccionado?.nombre?.charAt(0).toUpperCase() || '?';
  }

  getNombreCorto(): string {
    const nombreCompleto = this.ejecutivoSeleccionado?.nombre;
    if (!nombreCompleto) return 'Ejecutivo';
    return nombreCompleto.split(' ')[0];
  }

getPuntosPolyline(): string {
    const modulos = this.modulosFiltrados;
    if (!modulos || modulos.length === 0) {
      return '';
    }
    const total = modulos.length;
    const puntos: string[] = [];
   
    modulos.forEach((modulo, index) => {
      const x = total === 1 ? 50 : (index / (total - 1)) * 100;
      const score = modulo.mejorScore ?? 0;
      const y = 100 - score; 
      puntos.push(`${x}%,${y}%`);
    });

    return puntos.join(' ');
  }
get modulosFiltrados() {
    if (!this.panelDetalle || !this.panelDetalle.modulos) return [];
    
    if (this.moduloSeleccionadoId === 'GENERAL') {
      const mejoresPorModulo = new Map<number, ModuloPanel>();
      
      this.panelDetalle.modulos.forEach(mod => {
        const idMod = mod.idModulo;
        const scoreActual = mod.mejorScore ?? 0;

        if (!mejoresPorModulo.has(idMod)) {
          mejoresPorModulo.set(idMod, { ...mod });
        } else {
          const actual = mejoresPorModulo.get(idMod)!;
          if (scoreActual > (actual.mejorScore ?? 0)) {
            mejoresPorModulo.set(idMod, { ...mod });
          }
        }
      });
      
      return Array.from(mejoresPorModulo.values()).map(mod => {
        const score = mod.mejorScore ?? 0;
        const aprobado = score >= 80;
        
        return {
          ...mod,
          // Indicamos claramente en la dificultad si ya aprobó o si aún no alcanza el puntaje requerido
          nombreDificultad: aprobado ? 'APROBADO' : 'EN CURSO (AÚN NO LO ALCANZA)'
        };
      }).sort((a, b) => a.idModulo - b.idModulo);
    }
    
    // Si selecciona un módulo específico, muestra todos los intentos de ese módulo en orden
    return this.panelDetalle.modulos.filter(m => 
      String(m.idModulo) === String(this.moduloSeleccionadoId) || 
      m.nombreModulo === this.moduloSeleccionadoId
    );
  }

  onModuloSeleccionadoChange(): void {
  }

  get modulosUnicos() {
    if (!this.panelDetalle || !this.panelDetalle.modulos) return [];
    
    const unicosMap = new Map();
    this.panelDetalle.modulos.forEach(mod => {
      const clave = mod.nombreModulo;
      if (!unicosMap.has(clave)) {
        unicosMap.set(clave, mod);
      }
    });
    return Array.from(unicosMap.values());
  }


// 1. Total de prácticas realizadas (intentos en el filtro actual o total del panel)
get totalPracticasRealizadas(): number {
  if (!this.panelDetalle || !this.panelDetalle.modulos) return 0;
  return this.modulosFiltrados.length;
}

// 2. Cantidad de módulos únicos involucrados en el conjunto actual
get totalModulosInvolucrados(): number {
  if (!this.panelDetalle || !this.panelDetalle.modulos) return 0;
  const modulosUnicos = new Set(this.modulosFiltrados.map(m => m.idModulo));
  return modulosUnicos.size;
}

// 3. Cálculo de duración total y promedio en segundos/minutos desde las transcripciones/feedback
get duracionTotalSegundos(): number {
  if (!this.panelDetalle || !this.panelDetalle.modulos) return 0;
  
  return this.modulosFiltrados.reduce((total, modulo) => {
    // Si el objeto de intento incluye duracion_segundos o duracion
    const duracion = (modulo.detalleIntento as any)?.duracion_segundos ?? 
                     (modulo.detalleIntento as any)?.duracion ?? 0;
    return total + Number(duracion);
  }, 0);
}

get duracionPromedioFormateada(): string {
  const totalPrácticas = this.totalPracticasRealizadas;
  if (totalPrácticas === 0) return '00:00';
  
  const promedioSegundos = Math.round(this.duracionTotalSegundos / totalPrácticas);
  return this.formatearSegundosAMinutos(promedioSegundos);
}

get duracionTotalFormateada(): string {
  return this.formatearSegundosAMinutos(this.duracionTotalSegundos);
}

private formatearSegundosAMinutos(segundosTotales: number): string {
  if (!segundosTotales || segundosTotales <= 0) return '0s';
  
  const minutos = Math.floor(segundosTotales / 60);
  const segundosRestantes = segundosTotales % 60;
  
  if (minutos === 0) {
    return `${segundosRestantes}s`;
  }
  return `${minutos}m ${segundosRestantes}s`;
}

get promedioGlobal(): number {
  return this.panelDetalle?.promedioGlobal ?? 0;
}








}
