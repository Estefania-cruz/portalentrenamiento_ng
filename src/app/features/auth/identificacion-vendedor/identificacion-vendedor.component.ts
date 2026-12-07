import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AlertService } from '../../../services/alert.service';
import Swal from 'sweetalert2';

export interface RegistrarEjecutivoResponse {
  message?: string;
  nombre?: string;
  celular?: string;
  idEjecutivo?: number;
  idSesion?: number;
  token?: string;
  accessToken?: string;
  refreshToken?: string;
  data?: any;
}

@Component({
  selector: 'app-identificacion-vendedor',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './identificacion-vendedor.component.html',
  styleUrl: './identificacion-vendedor.component.scss'
})
export class IdentificacionVendedorComponent implements OnInit {

  private fb = inject(FormBuilder);
  private router = inject(Router);
  private http = inject(HttpClient);
  private alertaService = inject(AlertService);

  formIdent: FormGroup = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(3)]],
    celular: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
  });

  claveSesion: string = '';
  private apiRegistrar = 'http://10.30.199.141:8080/efectivaleria-entrenador/api/ejecutivo/acceso/registrar';

  ngOnInit(): void {
    this.claveSesion = localStorage.getItem('claveSesion') || '';
    console.log('Clave de sesión obtenida en ngOnInit:', this.claveSesion);
    
    if (!this.claveSesion) {
      this.loginVendedor();
    }
  }

  iniciarEntrenamiento(): void {
    if (this.formIdent.invalid) {
      Swal.fire({
        title: '¡Importante!',
        text: 'Por favor, ingresa tu Nombre Completo y tu Celular a 10 dígitos.',
        icon: 'warning',
        iconColor: '#be0f34',
        confirmButtonText: 'Aceptar',
        confirmButtonColor: '#be0f34',
        backdrop: 'rgba(248, 195, 186, 0.4)',
        customClass: { popup: 'sweet-alert-error' }
      });
      return;
    }

    this.alertaService.AlertCargando();

    const payload = {
      enrollmentKey: this.claveSesion.trim(),
      executiveName: this.formIdent.value.nombre.trim(),
      phoneNumber: this.formIdent.value.celular.trim()
    };

    console.log('Enviando payload de registro de ejecutivo:', payload);

    this.http.post<RegistrarEjecutivoResponse>(this.apiRegistrar, payload).subscribe({
      next: (res) => {
        this.alertaService.closeLoadingAlert();
        console.log(' Respuesta completa del servidor al registrar ejecutivo:', res);

        const datos = res?.data || res;
        const tokenRecibido = datos.token || datos.accessToken || res.token || res.accessToken;
        const idEjecutivoVal = datos.executiveId || datos.idEjecutivo || res.idEjecutivo;
        const idSesionVal = datos.sessionId || datos.idSesion || res.idSesion;
        const nombreVal = datos.executiveName || datos.nombre || res.nombre;
        const celularVal = datos.phoneNumber || datos.celular || res.celular;

        console.log('🔑 Token extraído:', tokenRecibido);
        console.log('👤 ID Ejecutivo:', idEjecutivoVal);
        console.log('🆔 ID Sesión:', idSesionVal);

        if (tokenRecibido) {
          localStorage.setItem('accessToken', tokenRecibido);
          localStorage.setItem('token', tokenRecibido);
        }
        if (idEjecutivoVal) {
          localStorage.setItem('idEjecutivo', idEjecutivoVal.toString());
        }
        if (idSesionVal) {
          localStorage.setItem('idSesion', idSesionVal.toString());
        }
        if (nombreVal) {
          localStorage.setItem('nombreEjecutivo', nombreVal);
        }
        if (celularVal) {
          localStorage.setItem('celular', celularVal);
          localStorage.setItem('celularEjecutivo', celularVal);
        }

        console.log('✅ [Identificación] Almacenamiento en localStorage completado con éxito.');

        this.router.navigate(['/entrenamiento']);
      },
      error: (err) => {
        this.alertaService.closeLoadingAlert();
        console.error('❌ Error al registrar ejecutivo:', err);
        const msgError = err.error?.message || 'La clave no corresponde a una capacitación vigente o los datos son incorrectos.';
        
        Swal.fire({
          title: 'Código Inválido o Expirado',
          text: msgError,
          icon: 'error',
          confirmButtonText: 'Regresar al Login',
          confirmButtonColor: '#be0f34',
          backdrop: 'rgba(248, 195, 186, 0.4)',
          customClass: { popup: 'sweet-alert-error' }
        }).then(() => {
          localStorage.removeItem('claveSesion');
          this.loginVendedor();
        });
      }
    });
  }

  loginVendedor(): void {
    this.router.navigate(['/login']);
  }
}