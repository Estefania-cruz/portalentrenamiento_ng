import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment.dev';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CapacitacionesService {

  private urlRecargarConfiguraciones = environment.apiUrl + 'configuracion/recargar';

  private urlModulosDisponibles = environment.apiUrl + 'principal/modulos';
  //filtrado por dificultad: principal/modulos?idDificultad=1

  private urlGuardarCapacitacion = environment.apiUrl + 'principal/guardar-capacitacion';

  private urlSesionActiva = environment.apiUrl + 'principal/sesion-activa';

  private urlFinalizarSesion = environment.apiUrl + 'principal/finalizar-sesion';
  
  private urlCapacitacionesProgramadas = environment.apiUrl + 'capacitacion/usuario';

  private urlEliminarSesion = environment.apiUrl + 'capacitacion';

  private urlDetalleCapacitacion = environment.apiUrl + 'capacitacion';

  constructor(private http:HttpClient ) { }

  //pendiente
  recargarConfiguraciones() {
    return this.http.post(this.urlRecargarConfiguraciones, {});
  }

  //ya se usa
  /*obtenerModulosDisponibles() {
    return this.http.get(this.urlModulosDisponibles);
  }*/
obtenerModulosDisponibles(idDificultad?: number) {
    if (idDificultad) {
      return this.http.get(`${this.urlModulosDisponibles}?idDificultad=${idDificultad}`);
    }
    return this.http.get(this.urlModulosDisponibles);
  }
  //ya se usa
  /*guardarCapacitacion(nombre: string, descripcion: string, fechaActivacion: string,
    fechaFin: string, correoUsuario: string, modulosIds: number[]): Observable<any> {
    const capacitacionData = { nombre, descripcion, fechaActivacion, fechaFin, correoUsuario, modulosIds };
    return this.http.post(this.urlGuardarCapacitacion, capacitacionData);
  }*/
 // Dentro de tu CapacitacionesService:
guardarCapacitacion(nombre: string, descripcion: string, startDate: string, endDate: string, userEmail: string, modulos: number[]) {
    const body = {
      name: nombre,
      description: descripcion,
      startDate: startDate,
      endDate: endDate,
      userEmail: userEmail,
      moduleIds: modulos // <--- Esto es lo que viaja a Spring Boot
    };
    return this.http.post(this.urlGuardarCapacitacion, body);
  }

  //pendiente
  verificarSesionActiva(idUsuario: number) {
    return this.http.get(this.urlSesionActiva + `/${idUsuario}`);
  }

  //pendiente
  finalizarSesion(idSesion: number) {
    return this.http.put(this.urlFinalizarSesion + `/${idSesion}`, {});
  }
  //pendient
  obtenerCapacitacionesProgramadas(idUsuario: number) {
    return this.http.get(this.urlCapacitacionesProgramadas + `/${idUsuario}`);
  }

  //pendiente
  eliminarSesion(idSesion: number): Observable<any> {
    return this.http.delete(this.urlEliminarSesion + `/${idSesion}`);
  }

  //pendiente
  obtenerDetalleCapacitacion(idCapacitacion: number) {
    return this.http.get(this.urlDetalleCapacitacion + `/${idCapacitacion}`);
  }
cerrarSesionApi(refreshToken: string): Observable<any> {
  const url = 'http://10.30.199.141:8080/efectivaleria-entrenador/api/login/logout';
  return this.http.post<any>(url, { refreshToken });
}

  actualizarCapacitacion(id: number, nombre: string, descripcion: string, startDate: string, endDate: string, userEmail: string, modulos: number[]) {
    const body = {
      name: nombre,
      description: descripcion,
      startDate: startDate,
      endDate: endDate,
      userEmail: userEmail,
      moduleIds: modulos
    };
    return this.http.put(`${this.urlDetalleCapacitacion}/${id}`, body);
  }


}
