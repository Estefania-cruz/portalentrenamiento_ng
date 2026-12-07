import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import Swal from 'sweetalert2';
import { AlertService } from '../../../services/alert.service';
import { LoginSupervisorService } from '../../../services/login-supervisor.service';

@Component({
  selector: 'app-login-supervisor',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login-supervisor.component.html',
  styleUrl: './login-supervisor.component.scss'
})
export class LoginSupervisorComponent {

  passwordFieldType: string = 'password';
  formLogin: FormGroup;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private AlertaService: AlertService,
    private LoginSupervisorService: LoginSupervisorService
  ) {
    this.formLogin = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  login(): void {
    if (this.formLogin.invalid) {
      this.formLogin.markAllAsTouched();
      Swal.fire({
        title: '¡Importante!',
        text: 'Por favor, ingrese un correo válido y su contraseña.',
        icon: 'warning',
        iconColor: '#be0f34',
        confirmButtonText: 'Aceptar',
        confirmButtonColor: '#be0f34',
        backdrop: 'rgba(248, 195, 186, 0.4)',
        customClass: { popup: 'sweet-alert-error' }
      });
      return;
    }

    this.limpiarSesion();

    const rawEmail = this.formLogin.get('email')?.value || '';
    const rawPassword = this.formLogin.get('password')?.value || '';

    const email = rawEmail.trim().toLowerCase();
    const password = rawPassword.trim();

    this.AlertaService.AlertCargando();

    this.LoginSupervisorService.login(email, password).subscribe({
      next: (response) => {
        this.AlertaService.closeLoadingAlert();

        const correoRespuesta = response?.data?.email || response?.email || email;
        const correoLimpio = String(correoRespuesta).trim().toLowerCase();

        localStorage.setItem('correo', correoLimpio);

        this.validarAcceso();
      },
      error: (error) => {
        this.AlertaService.closeLoadingAlert();
        this.formLogin.get('password')?.reset();

        const errorMessage = error.error?.message || error.error?.mensaje || 'Credenciales incorrectas o datos no válidos.';
        
        Swal.fire({
          title: '¡Aviso!',
          text: errorMessage,
          icon: 'error',
          confirmButtonText: 'Aceptar',
          confirmButtonColor: '#be0f34',
          backdrop: 'rgba(248, 195, 186, 0.4)',
          customClass: { popup: 'sweet-alert-error' }
        });
      }
    });
  }
  
  loginVendedor(): void {
    this.limpiarSesion();
    this.router.navigate(['/login']);
  }

  private redirectToLogin(): void {
    this.limpiarSesion();
    this.router.navigate(['/login-supervisor']);
  }

  private limpiarSesion(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('correo');
    localStorage.removeItem('usuario');
    localStorage.removeItem('idSupervisor');
    localStorage.removeItem('userId');
    localStorage.removeItem('sessionClosingByInactivity');
  }

  validarAcceso(): void {
    this.router.navigate(['/validar-acceso']);
  }

  togglePasswordVisibility(): void {
    this.passwordFieldType = this.passwordFieldType === 'password' ? 'text' : 'password';
  }

  abrirModalContrasena(): void {
  }
}