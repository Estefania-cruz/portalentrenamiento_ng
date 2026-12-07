import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule, HttpHeaders } from '@angular/common/http';
import { of } from 'rxjs';
import { FormsModule } from '@angular/forms';
interface Modulo {
  idModulo: number;
  nombreModulo: string;
  idDificultad?: number;
  nombreDificultad: string;
  descripcionLead: string;
  mejorScore?: number;
  numIntentos?: number;
  idUltimoIntento?: number;
  desbloqueado?: boolean;
  objetivoLlamada?: string;
}

interface RespuestaPanel {
  success?: boolean;
  message: string;
  data?: {
    executiveId?: number;
    id_ejecutivo?: number;
    idEjecutivo?: number;
    sessionId?: number;
    id_sesion?: number;
    idSesion?: number;
    executiveName?: string;
    nombre?: string;
    trainingProgramName?: string;
    nombreCapacitacion?: string;
    modules?: Modulo[];
    modulos?: Modulo[];
    totalPracticas?: number;
    puntajePromedio?: number;
    ultimoPuntaje?: number;
    tiempoPracticaMinutos?: number;
  };
  totalPracticas?: number;
  puntajePromedio?: number;
  ultimoPuntaje?: number;
  tiempoPracticaMinutos?: number;
  executiveId?: number;
  id_ejecutivo?: number;
  idEjecutivo?: number;
  sessionId?: number;
  id_sesion?: number;
  idSesion?: number;
  nombre?: string;
  nombreCapacitacion?: string;
  modules?: Modulo[];
  modulos?: Modulo[];
}

interface DetalleIntento {
  message: string;
  idIntento: number;
  numeroIntento: number;
  nombreModulo: string;
  score: number;
  areasMejora: string;
  areasMejoraCompletadas?: string;
  transcripcion: string;
  fecha: string;
  logrosList?: string[];
  mejorasList?: string[];
}

interface IntentoBasico {
  id_intento?: number;
  num_intento?: number;
  score: number;
  nombre_modulo?: string;
  moduleName?: string;
  duracion_segundos?: number;
  duracionSegundos?: number;
  feedback?: {
    areas_por_mejorar?: string;
    mejoras_logradas?: string;
  };
}

interface HistorialEjecutivo {
  success?: boolean;
  statusCode?: number;
  message?: string;
  data?: {
    executiveId?: number;
    executiveName?: string;
    phoneNumber?: string;
    accepted?: boolean;
    totalDurationSeconds?: number;
    total_duration_seconds?: number;
    attempts?: IntentoBasico[];
    intentos?: IntentoBasico[];
  };
  attempts?: IntentoBasico[];
  intentos?: IntentoBasico[];
}

interface RespuestaIniciarPrueba {
  success: boolean;
  statusCode: number;
  message: string;
  data: {
    callSid: string;
    fromNumber: string;
    toNumber: string;
  };
}

@Component({
  selector: 'app-entrenamiento',
  standalone: true,
  imports: [CommonModule, HttpClientModule, FormsModule],
  templateUrl: './entrenamiento.component.html',
  styleUrl: './entrenamiento.component.scss'
})
export class EntrenamientoComponent implements OnInit {

  llamadaActiva = false;
  llamadaFinalizada = false;
  tiempoLlamada = 0;
  duracionTotalSegundos = 120; 
  tiempoMostrar = '02:00';
  intervalo: any;
  tiempoPracticaFormateado: string = '0 seg';
  idSesion!: number;
  idEjecutivo!: number;
  nombreEjecutivo = 'José Luis';
  clave = '';
  celular = '';
  token = '';
  nombreUltimoModulo: string = '';
  totalPracticas = 0;
  puntajePromedio = 0;
  ultimoPuntaje = 0;
  tiempoPracticaMinutos = 0;
  modalGuiaAbierta: boolean = false;
  modulos: Modulo[] = [];
  moduloActual!: Modulo;
  historialIntentos: DetalleIntento[] = [];
  ultimoIntento: DetalleIntento | null = null;
  intentosAnteriores: DetalleIntento[] = [];
  mejorScoreModulo: number = 0;
  modalHistorialAbierta = false;
  productoSeleccionado: string = 'gasolina';
  loading = false;
  error = '';

  private apiPanel = '/efectivaleria-entrenador/api/ejecutivo/panel';
  private apiHistorial = '/efectivaleria-entrenador/api/historial/sesion';
  private apiIniciarPrueba = '/efectivaleria-entrenador/api/ejecutivo/iniciar-prueba';

  constructor(private http: HttpClient) { }

  ngOnInit(): void {
    this.idSesion = Number(localStorage.getItem('idSesion')) || 18;
    this.idEjecutivo = Number(localStorage.getItem('idEjecutivo')) || 5;
    this.clave = localStorage.getItem('claveSesion') || 'efv-g8isma';
    this.celular = localStorage.getItem('celular') || localStorage.getItem('celularEjecutivo') || '5512345678';
    
    const rawToken = localStorage.getItem('accessToken') || localStorage.getItem('token') || '';
    this.token = rawToken.replace(/"/g, '').trim();

    console.log('🚀 [Entrenamiento] Iniciando componente.');
    this.obtenerPanelYModulos();
  }

  private getAuthHeaders(): { headers: HttpHeaders } {
    return {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json'
      })
    };
  }

  private procesarModulosBackend(listaModulos: any[]): Modulo[] {
    if (!listaModulos || listaModulos.length === 0) return [];

    const modulosMapeadosTemporales = listaModulos.map((mod: any, index: number) => {
      const idMod = mod.moduleId ?? mod.idModulo ?? mod.id_modulo ?? (index + 1);
      const nomMod = mod.moduleName ?? mod.nombreModulo ?? mod.nombre_modulo ?? `Módulo 0${index + 1}`;
      const difMod = mod.difficultyName ?? mod.nombreDificultad ?? mod.nombre_dificultad ?? 'Principiante';
      const descLead = mod.leadDescription ?? mod.descripcionLead ?? mod.descripcion_lead ?? 'Práctica guiada.';
      const scoreMod = Number(mod.bestScore ?? mod.mejorScore ?? mod.mejor_score ?? 0);
      const intentosMod = mod.attemptCount ?? mod.numIntentos ?? mod.num_intentos ?? 0;
      const ultimoIntMod = mod.lastAttemptId ?? mod.idUltimoIntento ?? mod.id_ultimo_intento;

      return {
        idModulo: idMod,
        nombreModulo: nomMod,
        nombreDificultad: difMod,
        descripcionLead: descLead,
        mejorScore: scoreMod,
        numIntentos: intentosMod,
        idUltimoIntento: ultimoIntMod,
        desbloqueado: false
      };
    });

    return modulosMapeadosTemporales.map((mod: any, index: number) => {
      if (index === 0) {
        return { ...mod, desbloqueado: true };
      }

      const moduloAnterior = modulosMapeadosTemporales[index - 1];
      const scoreAnterior = moduloAnterior.mejorScore ?? 0;
      return {
        ...mod,
        desbloqueado: scoreAnterior >= 80 || moduloAnterior.numIntentos > 0
      };
    });
  }

  obtenerPanelYModulos(): void {
    this.loading = true;

    this.http.get<RespuestaPanel>(this.apiPanel, this.getAuthHeaders()).subscribe({
      next: (response) => {
        this.loading = false;
        const resData: any = response?.data || response;
        const listaModulos = resData?.modules || resData?.modulos || [];
        
        if (resData) {
          this.idSesion = resData.sessionId || resData.idSesion || resData.id_sesion || this.idSesion;
          this.idEjecutivo = resData.executiveId || resData.idEjecutivo || resData.id_ejecutivo || this.idEjecutivo;
          this.nombreEjecutivo = resData.executiveName || resData.nombre || 'José Luis';

          this.totalPracticas = resData.totalPracticas || 0;
          this.puntajePromedio = resData.puntajePromedio || 0;
          this.ultimoPuntaje = resData.ultimoPuntaje || 0;
          this.tiempoPracticaMinutos = resData.tiempoPracticaMinutos || 0;

          this.modulos = this.procesarModulosBackend(listaModulos);

          if (this.modulos.length > 0) {
  let indiceElegido = -1;

  if (this.moduloActual) {
    const idxPrevio = this.modulos.findIndex(m => m.idModulo === this.moduloActual.idModulo);
    if (idxPrevio >= 0 && !this.cumplioMetaScore(this.modulos[idxPrevio])) {
      indiceElegido = idxPrevio;
    }
  }

  if (indiceElegido < 0) {
    indiceElegido = this.modulos.findIndex(m => m.desbloqueado && !this.cumplioMetaScore(m));
  }

  if (indiceElegido < 0) {
    indiceElegido = this.modulos.length - 1;
  }

  this.moduloActual = this.modulos[indiceElegido];
  this.mejorScoreModulo = this.moduloActual.mejorScore || 0;

  this.cargarIntentosDelModuloActual();
}
        }
      },
      error: (err) => {
        console.error('❌ Error al obtener el panel:', err);
        this.loading = false;
        this.error = 'Error al cargar la información del panel.';
      }
    });
  }

  get modulosSiguientes(): Modulo[] {
    if (!this.moduloActual || !this.modulos) return [];
    const indexActual = this.modulos.findIndex(m => m.idModulo === this.moduloActual.idModulo);
    return indexActual >= 0 ? this.modulos.slice(indexActual + 1) : [];
  }

cargarIntentosDelModuloActual(): void {
    if (!this.moduloActual) return;

    this.ultimoIntento = null;
    this.historialIntentos = [];
    this.intentosAnteriores = [];
    this.mejorScoreModulo = this.moduloActual?.mejorScore || 0;

    const urlHistorial = `${this.apiHistorial}/${this.idSesion}/ejecutivo/${this.idEjecutivo}`;

    this.http.get<HistorialEjecutivo>(urlHistorial, this.getAuthHeaders()).subscribe({
      next: (response) => {
        const resData: any = response?.data || response;
        
        const intentosOriginales = resData?.attempts || 
                                   resData?.intentos || 
                                   response?.attempts || 
                                   response?.intentos || 
                                   (Array.isArray(resData) ? resData : []);

        let segundosAcumulados = resData?.totalDurationSeconds ?? resData?.total_duration_seconds ?? 0;

        if (segundosAcumulados === 0 && intentosOriginales.length > 0) {
          segundosAcumulados = intentosOriginales.reduce((acc: number, curr: any) => {
            const segs = Number(curr.duracion_segundos ?? curr.duracionSegundos ?? 0);
            return acc + segs;
          }, 0);
        }

        this.tiempoPracticaFormateado = this.formatearTiempoSegundos(segundosAcumulados);

        const normalizar = (texto: string) => 
          (texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

        const nombreActualNorm = normalizar(this.moduloActual.nombreModulo);
        const idModuloActual = this.moduloActual.idModulo;
        
        const intentosModuloActual = intentosOriginales.filter((i: any) => {
          const modName = i.nombreModulo || i.moduleName || i.nombre_modulo || '';
          const modId = i.moduleId || i.idModulo || i.id_modulo;
          return normalizar(modName) === nombreActualNorm || (modId && Number(modId) === Number(idModuloActual));
        });

        if (intentosModuloActual.length > 0) {
          this.historialIntentos = intentosModuloActual.map((intento: any, index: number) => {
            const numInt = intento.num_intento || intento.numIntento || intento.attemptNumber || (index + 1);
            const scoreInt = Number(intento.score || 0);
            const modNombre = intento.nombre_modulo || intento.nombreModulo || intento.moduleName || this.moduloActual.nombreModulo;

            const feedback = intento.feedback || {};
            const logrosRaw = feedback.areas_por_mejorar || intento.areasMejora || '';
            const mejorasRaw = feedback.mejoras_logradas || intento.mejorasLogradas || '';

            const logrosList = logrosRaw ? logrosRaw.split(/\r?\n/).filter((p: string) => p.trim()) : ['Puntos clave abordados correctamente.'];
            const mejorasList = mejorasRaw ? mejorasRaw.split(/\r?\n/).filter((p: string) => p.trim()) : ['Sin observaciones registradas.'];

            return {
              message: 'Intento registrado',
              idIntento: intento.id_intento || intento.idIntento || intento.attemptId || numInt,
              numeroIntento: numInt,
              nombreModulo: modNombre,
              score: scoreInt,
              areasMejora: logrosRaw,
              areasMejoraCompletadas: mejorasRaw,
              transcripcion: intento.transcripcion || 'Transcripción no disponible.',
              fecha: intento.date || intento.fecha || '',
              logrosList: logrosList,
              mejorasList: mejorasList
            };
          });

          if (this.historialIntentos.length > 0) {
            this.historialIntentos.sort((a, b) => a.numeroIntento - b.numeroIntento);
            this.intentosAnteriores = [...this.historialIntentos];
this.resetearPaginacionIntentos();


            const copiaPorScore = [...this.historialIntentos].sort((a, b) => b.score - a.score);
            this.ultimoIntento = copiaPorScore[0];
            
            this.mejorScoreModulo = Math.max(this.ultimoIntento.score, this.moduloActual.mejorScore || 0);
          }
        }
        
        if (this.totalPracticas === 0 && intentosOriginales.length > 0) {
          this.totalPracticas = intentosOriginales.length;
          const sumaScores = intentosOriginales.reduce((acc: number, curr: any) => acc + Number(curr.score || 0), 0);
          this.puntajePromedio = Math.round(sumaScores / intentosOriginales.length);
          this.ultimoPuntaje = Number(intentosOriginales[intentosOriginales.length - 1]?.score || 0);
        }
      },
      error: (err) => {
        console.error('❌ Error al obtener el historial:', err);
      }
    });
  }
  /*
  seleccionarModulo(modulo: Modulo): void {
    if (modulo.desbloqueado) {
      this.moduloActual = modulo;
      console.log(`📌 Módulo seleccionado cambiado a: "${modulo.nombreModulo}" (ID: ${modulo.idModulo})`);
      this.cargarIntentosDelModuloActual();
    }
  }*/

    seleccionarModulo(modulo: Modulo): void {
  if (!this.puedeSeleccionarModulo(modulo)) return;
  this.moduloActual = modulo;
  this.cargarIntentosDelModuloActual();
}
/*
  volverModuloAnterior(): void {
    const currentIndex = this.modulos.findIndex(m => m.idModulo === this.moduloActual.idModulo);
    if (currentIndex > 0) {
      const moduloAnterior = this.modulos[currentIndex - 1];
      if (moduloAnterior.desbloqueado) {
        this.seleccionarModulo(moduloAnterior);
      }
    }
  }*/

    volverModuloAnterior(): void {
  if (!this.moduloActual) return;
  const currentIndex = this.modulos.findIndex(m => m.idModulo === this.moduloActual.idModulo);
  if (currentIndex > 0) {
    const moduloAnterior = this.modulos[currentIndex - 1];
    if (this.puedeSeleccionarModulo(moduloAnterior)) {
      this.seleccionarModulo(moduloAnterior);
    }
  }
}

  abrirModalHistorial(): void {
    this.modalHistorialAbierta = true;
  }

  cerrarModalHistorial(): void {
    this.modalHistorialAbierta = false;
  }

  iniciarPractica(): void {
    if (!this.moduloActual) return;

    const payload = {
      moduleId: this.moduloActual.idModulo
    };

    console.log(`📞 [INICIAR PRÁCTICA] Marcando al backend con el payload:`, payload);

    this.http.post<RespuestaIniciarPrueba>(this.apiIniciarPrueba, payload, this.getAuthHeaders()).subscribe({
      next: (response) => {
        console.log('✅ [Prueba Iniciada Exitosamente]:', response);
        if (response && response.data) {
          console.log(`ℹ️ CallSid: ${response.data.callSid} | De: ${response.data.fromNumber} A: ${response.data.toNumber}`);
        }
      },
      error: (err) => {
        console.error('⚠️ [Aviso] Error al conectar con el endpoint de marcado (se continuará la simulación localmente):', err);
      }
    });

    const dificultadNorm = (this.moduloActual.nombreDificultad || '').toLowerCase();
    let minutosDuracion = 30;

    if (dificultadNorm.includes('facil') || dificultadNorm.includes('fácil')) {
      minutosDuracion = 40;
    } else if (dificultadNorm.includes('intermedio')) {
      minutosDuracion = 60;
    } else if (dificultadNorm.includes('avanzado')) {
      minutosDuracion = 70;
    } else if (dificultadNorm.includes('experto')) {
      minutosDuracion = 80;
    }

    this.duracionTotalSegundos = minutosDuracion * 60;
    
    const numeroModuloActual = this.modulos.findIndex(m => m.idModulo === this.moduloActual?.idModulo) + 1;
    console.log(`🎯 Estás en el Módulo ${numeroModuloActual}: "${this.moduloActual?.nombreModulo}" | Dificultad: ${this.moduloActual?.nombreDificultad} | Duración simulada: ${minutosDuracion} minutos.`);

    this.llamadaActiva = true;
    this.llamadaFinalizada = false;
    this.tiempoLlamada = 0;
    this.actualizarTiempo();

    if (this.intervalo) {
      clearInterval(this.intervalo);
    }

    this.intervalo = setInterval(() => {
      this.tiempoLlamada++;
      this.actualizarTiempo();

      if (this.tiempoLlamada >= this.duracionTotalSegundos) {
        clearInterval(this.intervalo);
        this.llamadaActiva = false;
        this.llamadaFinalizada = true;
      }
    }, 1000);
  }

  actualizarTiempo(): void {
    const minutos = Math.floor(this.tiempoLlamada / 60);
    const segundos = this.tiempoLlamada % 60;
    this.tiempoMostrar = `${minutos < 10 ? '0' : ''}${minutos}:${segundos < 10 ? '0' : ''}${segundos}`;
  }

  cerrarModalLlamada(): void {
    if (this.intervalo) {
      clearInterval(this.intervalo);
    }
    this.llamadaFinalizada = false;
    this.obtenerPanelYModulos();
  }

abrirGuiaVenta(): void {
  this.modalGuiaAbierta = true;
}

cerrarModalGuia(): void {
  this.modalGuiaAbierta = false;
}

formatearTiempoSegundos(segundosTotales: number): string {
    const segs = Math.max(0, Number(segundosTotales) || 0);

    if (segs < 60) {
      return `${segs} seg`;
    }

    const minutosTotales = Math.floor(segs / 60);
    const segundosRestantes = segs % 60;

    if (minutosTotales < 60) {
      if (segundosRestantes > 0) {
        return `${minutosTotales} min ${segundosRestantes} seg`;
      }
      return `${minutosTotales} min`;
    }

    const horas = Math.floor(minutosTotales / 60);
    const minutosRestantes = minutosTotales % 60;

    if (minutosRestantes > 0) {
      return `${horas} hr ${minutosRestantes} min`;
    }
    return `${horas} hr`;
  }

  get ultimosIntentos(): Array<{ numeroIntento: number; score: number }> {
  const limite = 10; // cámbialo a 7 si quieres ver los últimos 7
  const total = this.historialIntentos?.length ?? 0;
  const inicio = Math.max(0, total - limite);

  return (this.historialIntentos || [])
    .slice(inicio)
    .map((int, idx) => ({
      numeroIntento: inicio + idx + 1,
      score: Number(int.score ?? 0),
    }));
}

readonly tamanoPaginaIntentos = 5;
paginaIntentosActual = 0;

get totalPaginasIntentos(): number {
  const total = this.historialIntentos?.length ?? 0;
  return Math.max(1, Math.ceil(total / this.tamanoPaginaIntentos));
}
/** Llama esto cuando cargues o actualices `historialIntentos` */
resetearPaginacionIntentos(): void {
  this.paginaIntentosActual = this.totalPaginasIntentos - 1;
}

paginaAnteriorIntentos(): void {
  if (this.paginaIntentosActual > 0) {
    this.paginaIntentosActual--;
  }
}

paginaSiguienteIntentos(): void {
  if (this.paginaIntentosActual < this.totalPaginasIntentos - 1) {
    this.paginaIntentosActual++;
  }
}

get intentosPagina(): Array<{ numeroIntento: number; score: number }> {
  const lista = this.historialIntentos || [];
  if (!lista.length) return [];

  const paginaSegura = Math.min(
    Math.max(0, this.paginaIntentosActual),
    this.totalPaginasIntentos - 1
  );
  const inicio = paginaSegura * this.tamanoPaginaIntentos;
  const fin = Math.min(lista.length, inicio + this.tamanoPaginaIntentos);

  return lista.slice(inicio, fin).map((int, idx) => ({
    numeroIntento: inicio + idx + 1,
    score: Number(int.score ?? 0),
  }));
}

get etiquetaRangoIntentos(): string {
  const items = this.intentosPagina;
  const total = this.historialIntentos?.length ?? 0;
  if (!items.length || !total) return '0 de 0';

  const primero = items[0].numeroIntento;
  const ultimo = items[items.length - 1].numeroIntento;
  return primero === ultimo
    ? `Intento #${primero} de ${total}`
    : `#${primero}–#${ultimo} de ${total}`;
}

get promedioModulo(): number {
  const lista = this.historialIntentos || [];
  if (!lista.length) return 0;
  const suma = lista.reduce((acc, item) => acc + Number(item.score ?? 0), 0);
  return Math.round(suma / lista.length);
}

get mejorMarcaModulo(): number {
  const lista = this.historialIntentos || [];
  if (!lista.length) return 0;
  return Math.max(...lista.map((item) => Number(item.score ?? 0)));
}

get intentosAprobadosModulo(): number {
  const lista = this.historialIntentos || [];
  return lista.filter((item) => Number(item.score ?? 0) >= 80).length;
}

get primerLogro(): string {
  return this.ultimoIntento?.logrosList?.[0] || 'Revisar detalles clave';
}

get primeraMejora(): string {
  return this.ultimoIntento?.mejorasList?.[0] || 'Completado correctamente';
}

readonly SCORE_META = 80;

cumplioMetaScore(modulo: Modulo | null | undefined): boolean {
  if (!modulo) return false;
  return Number(modulo.mejorScore ?? 0) >= this.SCORE_META;
}

isModuloBloqueadoPorMeta(modulo: Modulo | null | undefined): boolean {
  if (!modulo || !this.moduloActual) return false;

  const indiceCandidato = this.modulos.findIndex(m => m.idModulo === modulo.idModulo);
  const indiceActual = this.modulos.findIndex(m => m.idModulo === this.moduloActual.idModulo);

  if (indiceCandidato < 0 || indiceActual < 0) return false;

  return indiceCandidato < indiceActual && this.cumplioMetaScore(modulo);
}

puedeSeleccionarModulo(modulo: Modulo | null | undefined): boolean {
  if (!modulo) return false;
  return Boolean(modulo.desbloqueado) && !this.isModuloBloqueadoPorMeta(modulo);
}

} 