import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import Swal from 'sweetalert2';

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

export interface CapacitacionActiva {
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
  descripcionLead?: string;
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
  selector: 'app-home-ejecutivos',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home-ejecutivos.component.html',
  styleUrl: './home-ejecutivos.component.scss',
})
export class HomeEjecutivosComponent implements OnInit {
  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);
  private baseUrl = '/efectivaleria-entrenador/api';

  capacitacionActiva: CapacitacionActiva | null = null;
  cargando: boolean = true;
  modalDetalleAbierta: boolean = false;
  cargandoDetalle: boolean = false;
  ejecutivoSeleccionado: Ejecutivo | null = null;
  panelDetalle: PanelEjecutivo | null = null;
  moduloSeleccionadoId: string = 'GENERAL';
  ngOnInit(): void {
    console.log('🚀 [HomeEjecutivos] Inicializando componente...');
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
      this.capacitacionActiva = null;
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
            this.capacitacionActiva = {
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
            this.capacitacionActiva = null;
            this.cargando = false;
          }
        },
        error: (err: any) => {
          console.error('❌ Error al obtener sesión activa:', err);
          this.capacitacionActiva = null;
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
            if (this.capacitacionActiva) {
              this.capacitacionActiva.ejecutivos = [];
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
                  console.warn(
                    `⚠️ Error al obtener historial del ejecutivo ${idEje}:`,
                    err,
                  );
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
                    ultimoIntento.moduloNombre ||
                    'PROSPECCIÓN INICIAL';

                  ejecutivo.actividadActual = `MÓDULO ${moduloActualNum}: ${nombreMod.toUpperCase()}`;
                  ejecutivo.score = mejorScoreGlobal;
                } else {
                  ejecutivo.actividadActual = 'MÓDULO 1: PROSPECCIÓN INICIAL';
                  ejecutivo.score = ejecutivo.score ?? 0;
                }
              });

              if (this.capacitacionActiva) {
                this.capacitacionActiva.ejecutivos = listaEjecutivos;
              }

              this.cargando = false;
            },
            error: (err: any) => {
              console.error('❌ Error al procesar historiales:', err);
              this.cargando = false;
            },
          });
        },
        error: (err: any) => {
          console.error('❌ Error al obtener ejecutivos:', err);
          this.cargando = false;
        },
      });
  }

terminarSesion(): void {
    if (!this.capacitacionActiva) return;

    const idSesion = this.capacitacionActiva.idSesion;
    const nombreCap = this.capacitacionActiva.nombreCapacitacion;

    Swal.fire({
      title: '<div style="color: #111827; font-size: 22px; font-weight: 900; text-transform: uppercase; margin-top: 10px;">¿Terminar Sesión?</div>',
      html: `
        <div style="font-size: 13px; color: #4b5563; line-height: 1.6; font-weight: 500; padding: 0 5px;">
          ¿Estás seguro de dar por finalizada la capacitación <strong style="color: #111827;">"${nombreCap}"</strong>? Los ejecutivos ya no podrán realizar más intentos.
        </div>
      `,
      icon: 'warning',
      iconColor: '#be0f34',
      showCancelButton: true,
      confirmButtonText: 'Sí, finalizar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#be0f34',
      cancelButtonColor: '#e5e7eb',
      reverseButtons: true, 
      padding: '2rem',
      width: '420px',
      customClass: {
        popup: 'rounded-3xl shadow-2xl border border-gray-100',
        confirmButton: 'px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider text-white shadow-lg shadow-red-600/20 ml-2',
        cancelButton: 'px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider text-gray-700 bg-gray-100 mr-2'
      }
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({
          title: '<div style="color: #111827; font-size: 18px; font-weight: 900; text-transform: uppercase;">Finalizando sesión...</div>',
          allowOutsideClick: false,
          didOpen: () => Swal.showLoading(),
          width: '380px',
          padding: '2rem',
          customClass: {
            popup: 'rounded-3xl shadow-2xl border border-gray-100'
          }
        });

        this.http
          .put<void>(
            `${this.baseUrl}/principal/finalizar-sesion/${idSesion}`,
            {},
            this.getAuthHeaders(),
          )
          .subscribe({
            next: () => {
              Swal.fire({
                title: '<div style="color: #111827; font-size: 20px; font-weight: 900; text-transform: uppercase;">Sesión Finalizada</div>',
                text: 'La capacitación ha sido cerrada correctamente.',
                icon: 'success',
                iconColor: '#10b981',
                confirmButtonText: 'Entendido',
                confirmButtonColor: '#be0f34',
                width: '380px',
                padding: '2rem',
                customClass: {
                  popup: 'rounded-3xl shadow-2xl border border-gray-100',
                  confirmButton: 'px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider text-white shadow-lg shadow-red-600/20'
                }
              });

              this.capacitacionActiva = null;
              this.cargando = true;
              this.obtenerSesionYEjecutivos();
            },
            error: (err: any) => {
              Swal.fire({
                title: '<div style="color: #111827; font-size: 20px; font-weight: 900; text-transform: uppercase;">Error</div>',
                text: err.error?.message || 'No se pudo finalizar la sesión.',
                icon: 'error',
                iconColor: '#be0f34',
                confirmButtonText: 'Cerrar',
                confirmButtonColor: '#be0f34',
                width: '380px',
                padding: '2rem',
                customClass: {
                  popup: 'rounded-3xl shadow-2xl border border-gray-100',
                  confirmButton: 'px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider text-white'
                }
              });
            },
          });
      }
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

            const logrosRaw =
              feedback.mejoras_logradas ||
              feedback.mejorasLogradas ||
              res.areasMejoraCompletadas ||
              res.areas_mejora_completadas ||
              '';

            const logrosList = logrosRaw
              ? logrosRaw.split('\n').filter((p: string) => p.trim())
              : ['Puntos clave abordados correctamente.'];

            const mejorasRaw =
              feedback.areas_por_mejorar ||
              feedback.areasPorMejorar ||
              res.areasMejora ||
              res.areas_mejora ||
              '';

            const mejorasList = mejorasRaw
              ? mejorasRaw.split('\n').filter((p: string) => p.trim())
              : ['Sin observaciones registradas.'];

            modulo.detalleIntento = {
              idIntento: res.id_intento ?? res.idIntento,
              score: res.score ?? modulo.mejorScore ?? 0,
              transcripcion:
                res.transcripcion || 'Sin transcripción registrada.',
              logrosList: logrosList,
              mejorasList: mejorasList,
              cargando: false,
            };

            resolve();
          },
          error: (err: any) => {
            console.error('❌ Error al obtener el intento:', err);
            if (modulo.detalleIntento) modulo.detalleIntento.cargando = false;
            resolve();
          },
        });
    });
  }
  
   verDetalleEjecutivo(ejecutivo: Ejecutivo): void {

    if (!this.capacitacionActiva) return;



    this.ejecutivoSeleccionado = ejecutivo;

    this.panelDetalle = null;

    this.cargandoDetalle = true;

    this.modalDetalleAbierta = true;



    const idSesion = this.capacitacionActiva.idSesion;

    const idEjecutivo = ejecutivo.idEjecutivo;

    const clave = this.capacitacionActiva.claveCapacitacion;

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
          // 1. Agrupamos los intentos por su número o nombre de módulo real
          const modulosMap = new Map<number, any[]>();

          intentosList.forEach((intento: any, index: number) => {
            let numeroModulo = intento.numero_modulo || intento.moduloNumero;
            let nombreModVal = intento.nombre_modulo || intento.nombreModulo || intento.moduloNombre || '';
            const textoLower = (nombreModVal + ' ' + (intento.transcripcion || '')).toLowerCase();

            // Derivación segura del número de módulo si el backend no lo trae explícito
            if (!numeroModulo) {
              if (textoLower.includes('difíciles') || textoLower.includes('atención a clientes') || textoLower.includes('cliente difícil')) {
                numeroModulo = 2;
              } else {
                numeroModulo = 1;
              }
            }

            numeroModulo = Number(numeroModulo);

            if (!modulosMap.has(numeroModulo)) {
              modulosMap.set(numeroModulo, []);
            }
            modulosMap.get(numeroModulo)?.push({ intento, indexGlobal: index });
          });

          // 2. Construimos los módulos y numeramos los intentos de forma independiente por cada módulo
          modulosMap.forEach((intentosDelModulo, numMod) => {
            intentosDelModulo.forEach((item, indexIntentoModulo) => {
              const intento = item.intento;
              const idIntentoVal = intento.id_intento ?? intento.idIntento ?? (item.indexGlobal + 1);
              const scoreVal = Number(intento.score ?? 0);
              sumaScores += scoreVal;

              let nombreModVal = intento.nombre_modulo || intento.nombreModulo || intento.moduloNombre || '';
              nombreModVal = nombreModVal
                .replace(/módulo\s*\d*[:\s-]*/gi, '')
                .replace(/^\d+[:\s-]*/g, '')
                .trim()
                .toUpperCase();

              if (!nombreModVal) {
                nombreModVal = numMod === 2 ? 'ATENCIÓN A CLIENTES DIFÍCILES' : 'PROSPECCIÓN INICIAL';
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

              const moduloMapeadoItem: ModuloPanel = {
                idModulo: numMod,
                nombreModulo: `MÓDULO ${String(numMod).padStart(2, '0')}: ${nombreModVal}`,
                nombreDificultad: 'ESTÁNDAR',
                mejorScore: scoreVal,
                // ¡Aquí está la clave! Cada módulo inicia su conteo en 1 (Intento #1, #2, #3...) de forma independiente
                numIntentos: indexIntentoModulo + 1, 
                idUltimoIntento: idIntentoVal,
                expandido: true,
                detalleIntento: detalleObj
              };

              modulosMapeados.push(moduloMapeadoItem);
            });
          });

          // Ordenamos estrictamente por número de módulo
          modulosMapeados.sort((a, b) => a.idModulo - b.idModulo);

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

          nombreCapacitacion: rawPanel?.nombre_capacitacion ?? rawPanel?.nombreCapacitacion ?? this.capacitacionActiva?.nombreCapacitacion ?? '',

          promedioGlobal: promedioCalculado,

          totalIntentos: totalIntentos,

          modulos: modulosMapeados,

        };



        this.cargandoDetalle = false;

      },

      error: (err: any) => {

        console.error('❌ Error al cargar panel e historial del ejecutivo:', err);

        this.cargandoDetalle = false;

      },

    });

  }

 async descargarPDF(): Promise<void> {
    if (!this.panelDetalle || !this.ejecutivoSeleccionado) return;

    Swal.fire({
      title: '<div style="color: #111827; font-size: 18px; font-weight: 900; text-transform: uppercase;">Generando Reporte Oficial</div>',
      text: 'Alineando proporciones superiores...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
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
    const nombreArchivo = `REPORTE_OFICIAL_EFECTIVALE_${nombreEje}_${nombreCap}.pdf`;

    try {
      const html2pdfModule = await import('html2pdf.js');
      const exporter = html2pdfModule.default || html2pdfModule;

      const containerPdf = document.createElement('div');
      containerPdf.style.padding = '24px';
      containerPdf.style.fontFamily = "'Helvetica Neue', Helvetica, Arial, sans-serif";
      containerPdf.style.color = '#1f2937';
      containerPdf.style.background = '#ffffff';
      containerPdf.style.width = '720px';

      // Cabecera formal centrada
      let htmlContenido = `
        <div style="text-align: center; border-bottom: 3px solid #be0f34; padding-bottom: 16px; margin-bottom: 24px;">
          <span style="font-size: 10px; font-weight: 900; color: #be0f34; letter-spacing: 3px; text-transform: uppercase; display: block; margin-bottom: 6px;">EFECTIVALE — PLATAFORMA ENTRENADOR</span>
          <h1 style="font-size: 22px; font-weight: 900; margin: 0 0 6px 0; color: #111827; text-transform: uppercase;">${this.ejecutivoSeleccionado.nombre}</h1>
          <p style="font-size: 12px; color: #4b5563; margin: 0; font-weight: 600;">
            Celular: <span style="color: #111827;">${this.ejecutivoSeleccionado.celular || 'No registrado'}</span> &nbsp;|&nbsp; Programa: <span style="color: #be0f34;">${this.panelDetalle.nombreCapacitacion}</span>
          </p>
        </div>
      `;

      // Renderizado por módulo
      this.panelDetalle.modulos.forEach((mod, idx) => {
        const detalle = mod.detalleIntento;
        const logrosStr = detalle?.logrosList ? detalle.logrosList.map(l => `• ${l}`).join('<br>') : '• Sin observaciones registradas.';
        const mejorasStr = detalle?.mejorasList ? detalle.mejorasList.map(m => `• ${m}`).join('<br>') : '• Sin observaciones registradas.';
        const conversacion = detalle?.transcripcion ? this.parsearTranscripcion(detalle.transcripcion) : [];

        htmlContenido += `
          <div style="margin-bottom: 28px; page-break-inside: avoid; border-radius: 8px; overflow: hidden; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
            <!-- Barra superior con alineación vertical perfecta centrada en la franja roja -->
            <table style="width: 100%; border-collapse: collapse; background: #be0f34; color: white;">
              <tr>
                <td style="padding: 14px 18px; font-size: 12px; font-weight: 900; text-transform: uppercase; text-align: left; vertical-align: middle;">
                  ${mod.nombreModulo}
                </td>
                <td style="padding: 14px 18px; font-size: 11px; font-weight: 700; text-transform: uppercase; text-align: right; vertical-align: middle;">
                  <span style="background: rgba(255,255,255,0.25); padding: 5px 10px; border-radius: 4px; display: inline-block;">Dificultad: ${mod.nombreDificultad}</span>
                </td>
              </tr>
            </table>

            <!-- Tabla principal con alineación superior (top) para que el score y los textos inicien alineados arriba -->
            <table style="width: 100%; border-collapse: collapse; font-size: 11px; background: #ffffff;">
              <thead>
                <tr style="background: #f9fafb; border-bottom: 1px solid #e5e7eb;">
                  <th style="padding: 10px 12px; width: 22%; color: #374151; font-weight: 900; text-transform: uppercase; text-align: center; vertical-align: middle;">Intento / Score</th>
                  <th style="padding: 10px 14px; width: 39%; color: #065f46; font-weight: 900; text-transform: uppercase; text-align: left; vertical-align: middle;">Logros Destacados</th>
                  <th style="padding: 10px 14px; width: 39%; color: #92400e; font-weight: 900; text-transform: uppercase; text-align: left; vertical-align: middle;">Áreas de Mejora</th>
                </tr>
              </thead>
              <tbody>
                <tr style="border-bottom: 1px solid #f3f4f6;">
                  <!-- Celda de Intento / Score alineada arriba (top) -->
                  <td style="padding: 16px 12px; background: #fafafa; text-align: center; vertical-align: top;">
                    <strong style="display: block; color: #374151; font-size: 12px; margin-bottom: 6px;">Intento #${mod.numIntentos}</strong>
                    <span style="background: #fef2f2; color: #be0f34; border: 1px solid #fca5a5; padding: 5px 10px; border-radius: 6px; font-weight: 900; font-size: 12px; display: inline-block;">${mod.mejorScore ?? 0} PTS</span>
                  </td>
                  <!-- Logros alineados arriba -->
                  <td style="padding: 16px 14px; color: #065f46; background: #ecfdf5; line-height: 1.6; font-weight: 500; text-align: left; vertical-align: top;">
                    ${logrosStr}
                  </td>
                  <!-- Áreas de Mejora alineadas arriba -->
                  <td style="padding: 16px 14px; color: #92400e; background: #fffbeb; line-height: 1.6; font-weight: 500; text-align: left; vertical-align: top;">
                    ${mejorasStr}
                  </td>
                </tr>
              </tbody>
            </table>
        `;

        // Transcripción integrada
        if (conversacion.length > 0) {
          htmlContenido += `
            <div style="background: #fdfdfd; padding: 14px 18px; border-top: 1px solid #e5e7eb;">
              <span style="font-size: 10px; font-weight: 900; color: #6b7280; text-transform: uppercase; letter-spacing: 1px; display: block; margin-bottom: 10px;">Transcripción de la llamada:</span>
              <div style="display: flex; flex-direction: column; gap: 8px;">
          `;

          conversacion.forEach((item: any) => {
            const esUsuario = item.rol === 'USUARIO';
            const bgColor = esUsuario ? '#fef2f2' : '#f3f4f6';
            const borderColor = esUsuario ? '#fca5a5' : '#e5e7eb';
            const textColor = esUsuario ? '#be0f34' : '#374151';

            htmlContenido += `
              <div style="padding: 8px 12px; background: ${bgColor}; border: 1px solid ${borderColor}; border-radius: 6px; font-size: 10px;">
                <div style="display: flex; justify-content: space-between; font-weight: bold; color: ${textColor}; margin-bottom: 3px;">
                  <span>${item.rol}</span>
                  <span style="font-weight: normal; color: #9ca3af;">${item.hora}</span>
                </div>
                <p style="margin: 0; color: #374151; line-height: 1.4;">${item.mensaje}</p>
              </div>
            `;
          });

          htmlContenido += `
              </div>
            </div>
          `;
        }

        htmlContenido += `</div>`;
      });

      containerPdf.innerHTML = htmlContenido;
      document.body.appendChild(containerPdf);

      const opciones = {
        margin: [10, 10, 10, 10] as [number, number, number, number],
        filename: nombreArchivo,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { 
          scale: 2, 
          logging: false, 
          useCORS: true,
          letterRendering: true,
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const },
        pagebreak: { mode: ['css', 'legacy'] } 
      };

      await exporter().set(opciones).from(containerPdf).save();
      document.body.removeChild(containerPdf);

      Swal.close();
    } catch (error) {
      console.error('❌ Error al generar PDF tabular:', error);
      Swal.fire({
        title: 'Error al exportar',
        text: 'Ocurrió un inconveniente al generar el reporte tabular.',
        icon: 'error',
        confirmButtonColor: '#be0f34',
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
  removerEjecutivo(ejecutivo: Ejecutivo): void {
    if (!this.capacitacionActiva) return;

    Swal.fire({
      title: '<div style="color: #111827; font-size: 22px; font-weight: 900; text-transform: uppercase; margin-top: 10px;">¿Remover ejecutivo?</div>',
      html: `
        <div style="font-size: 13px; color: #4b5563; line-height: 1.6; font-weight: 500; padding: 0 5px;">
          ¿Estás seguro de quitar a <strong style="color: #111827;">"${ejecutivo.nombre}"</strong> de la sesión?
        </div>
      `,
      icon: 'warning',
      iconColor: '#be0f34',
      showCancelButton: true,
      confirmButtonText: 'Sí, remover',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#be0f34',
      cancelButtonColor: '#e5e7eb',
      reverseButtons: true, 
      padding: '2rem',
      width: '420px',
      customClass: {
        popup: 'rounded-3xl shadow-2xl border border-gray-100',
        confirmButton: 'px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider text-white shadow-lg shadow-red-600/20 ml-2',
        cancelButton: 'px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider text-gray-700 bg-gray-100 mr-2'
      }
    }).then((result) => {
      if (result.isConfirmed && this.capacitacionActiva) {
        const idSesion = this.capacitacionActiva.idSesion;
        Swal.fire({
          title: '<div style="color: #111827; font-size: 18px; font-weight: 900; text-transform: uppercase;">Procesando...</div>',
          allowOutsideClick: false,
          didOpen: () => Swal.showLoading(),
          width: '380px',
          padding: '2rem',
          customClass: {
            popup: 'rounded-3xl shadow-2xl border border-gray-100'
          }
        });

        this.http
          .delete<any>(
            `${this.baseUrl}/principal/sesion/${idSesion}/ejecutivos/${ejecutivo.idEjecutivo}`,
            this.getAuthHeaders(),
          )
          .subscribe({
            next: (res) => {
              Swal.fire({
                title: '<div style="color: #111827; font-size: 20px; font-weight: 900; text-transform: uppercase;">Removido</div>',
                text: res?.message || 'Ejecutivo removido de la sesión exitosamente.',
                icon: 'success',
                iconColor: '#10b981',
                confirmButtonText: 'Entendido',
                confirmButtonColor: '#be0f34',
                width: '380px',
                padding: '2rem',
                customClass: {
                  popup: 'rounded-3xl shadow-2xl border border-gray-100',
                  confirmButton: 'px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider text-white shadow-lg shadow-red-600/20'
                }
              });

              this.obtenerEjecutivosYDetalles(idSesion);
            },
            error: (err: any) => {
              Swal.fire({
                title: '<div style="color: #111827; font-size: 20px; font-weight: 900; text-transform: uppercase;">Error</div>',
                text: err.error?.message || 'No se pudo remover al ejecutivo.',
                icon: 'error',
                iconColor: '#be0f34',
                confirmButtonText: 'Cerrar',
                confirmButtonColor: '#be0f34',
                width: '380px',
                padding: '2rem',
                customClass: {
                  popup: 'rounded-3xl shadow-2xl border border-gray-100',
                  confirmButton: 'px-6 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider text-white'
                }
              });
            },
          });
      }
    });
  }
parsearTranscripcion(textoBruto: string) {
  if (!textoBruto) return [];
  const regex = /(?:\[(\d{2}:\d{2}:\d{2})\])?\s*(USUARIO|IA):/g;
  let matches = [...textoBruto.matchAll(regex)];
  let conversacion = [];

  if (matches.length === 0) {
    return [{ hora: '', rol: 'CONVERSACIÓN', mensaje: textoBruto }];
  }

  for (let i = 0; i < matches.length; i++) {
    let match = matches[i];
    let hora = match[1] || '';
    let rol = match[2];
    let inicioTexto = match.index + match[0].length;
    let finTexto = (i < matches.length - 1) ? matches[i + 1].index : textoBruto.length;
    let mensaje = textoBruto.substring(inicioTexto, finTexto).trim();
    mensaje = mensaje.replace(/^["']|["']$/g, '').trim();

    if (mensaje) {
      conversacion.push({ hora, rol, mensaje });
    }
  }

  return conversacion;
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

  get modulosFiltrados() {
    if (!this.panelDetalle || !this.panelDetalle.modulos) return [];
    
    if (this.moduloSeleccionadoId === 'GENERAL' || !this.moduloSeleccionadoId) {
      return this.panelDetalle.modulos;
    }
    
    return this.panelDetalle.modulos.filter(m => 
      String(m.idModulo) === String(this.moduloSeleccionadoId) || 
      m.nombreModulo.toLowerCase().includes(String(this.moduloSeleccionadoId).toLowerCase())
    );
  }

// En home-ejecutivos.component.ts
get inicialEjecutivo(): string {
  const inicial = this.ejecutivoSeleccionado?.nombre?.trim().charAt(0);
  return inicial ? inicial.toUpperCase() : 'E';
}

}