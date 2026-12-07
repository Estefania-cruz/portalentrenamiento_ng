import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.dev';

@Injectable({
  providedIn: 'root'
})
export class LoginSupervisorService {

  private urlSolicitarCodigo = `${environment.apiUrl}login/solicitar-codigo`;
  private urlValidarCodigo = `${environment.apiUrl}login/validar-codigo`;

  constructor(private http: HttpClient) { }

  login(email: string, password: string): Observable<any> {
    const loginRequest = {
      email: email.trim().toLowerCase(),
      password: password.trim()
    };
    return this.http.post(this.urlSolicitarCodigo, loginRequest);
  }

  validarCodigo(email: string, accessCode: string): Observable<any> {
    const validarRequest = { 
      email: email.trim().toLowerCase(), 
      accessCode: accessCode.trim().toLowerCase() 
    };
    return this.http.post(this.urlValidarCodigo, validarRequest);
  }
}