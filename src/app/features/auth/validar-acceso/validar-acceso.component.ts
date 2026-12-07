import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AlertService } from '../../../services/alert.service';
import { LoginSupervisorService } from '../../../services/login-supervisor.service';
import Swal from 'sweetalert2';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-validar-acceso',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './validar-acceso.component.html',
  styleUrl: './validar-acceso.component.scss'
})
export class ValidarAccesoComponent implements OnInit {

  formValidar: FormGroup;
  correo: string = "";
  correoFront: string = "";

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private AlertaService: AlertService,
    private LoginSupervisorService: LoginSupervisorService
  ) {
    this.formValidar = this.fb.group({
      codigo: ['', [Validators.required, Validators.minLength(4)]]
    });
  }

  ngOnInit(): void {
    this.AlertaService.closeLoadingAlert();
    const mail = localStorage.getItem('correo');

    if (mail) {
      this.correo = mail.replace(/"/g, '').trim().toLowerCase();
      this.correoFront = this.correo;

      const parts = this.correoFront.split('@');
      if (parts.length === 2) {
        const [nombre, dominio] = parts;
        const nombreEnmascarado = nombre.charAt(0) + '*'.repeat(Math.max(0, nombre.length - 1));
        this.correoFront = `${nombreEnmascarado}@${dominio}`;
      }
    } else {
      this.loginSupervisor();
    }
  }

  validar(): void {
    if (this.formValidar.invalid) {
      this.formValidar.markAllAsTouched();
      Swal.fire({
        title: '¡Importante!',
        text: 'Por favor, ingresa un código de acceso válido.',
        icon: 'warning',
        confirmButtonColor: '#be0f34',
        backdrop: 'rgba(248, 195, 186, 0.4)'
      });
      return;
    }

    const { codigo } = this.formValidar.value;
    const accessCode = String(codigo).trim();

    console.group('--- PETICIÓN DE VALIDACIÓN DE CÓDIGO ---');
    console.log('Correo enviado:', this.correo);
    console.log('Código/OTP enviado:', accessCode);
    console.groupEnd();

    this.AlertaService.AlertCargando();

    this.LoginSupervisorService.validarCodigo(this.correo, accessCode).subscribe({
      next: (response) => {
        this.AlertaService.closeLoadingAlert();

        console.group('--- RESPUESTA EXITOSA DEL BACKEND ---');
        console.log('Objeto Response Completo:', response);

        const authData = response?.data || response;
        console.log('AuthData extraído:', authData);

        const accessTokenEncontrado = authData.accessToken || authData.token;
        console.log('ACCESSTOKEN OBTENIDO:', accessTokenEncontrado);
        console.log('REFRESHTOKEN OBTENIDO:', authData.refreshToken);
        console.log('USER ID OBTENIDO:', authData.userId || authData.idSupervisor || authData.idUsuario);
        console.groupEnd();

        if (authData.accessToken) {
          localStorage.setItem('token', authData.accessToken);
          localStorage.setItem('accessToken', authData.accessToken);
        }
        
        if (authData.refreshToken) {
          localStorage.setItem('refreshToken', authData.refreshToken);
        }

        if (authData.expiresIn) {
          const expiresAt = Date.now() + (Number(authData.expiresIn) * 1000);
          localStorage.setItem('expiresAt', String(expiresAt));
        }

        const correoFinal = authData.email || this.correo;
        localStorage.setItem('correo', correoFinal);

        const idRol = Number(authData.roleId || authData.idRol || 0);
        let nombreRol = 'ejecutivo';

        if (idRol === 1) {
          nombreRol = 'admin';
        } else if (idRol === 2) {
          nombreRol = 'gerente';
        } else if (idRol === 3) {
          nombreRol = 'supervisor';
        }

        localStorage.setItem('idRol', String(idRol));
        localStorage.setItem('rol', nombreRol);

        const idUsuario = authData.userId || authData.idSupervisor || authData.idUsuario;
        if (idUsuario !== undefined && idUsuario !== null) {
          localStorage.setItem('idSupervisor', String(idUsuario));
          localStorage.setItem('userId', String(idUsuario));
        }

        const nombreReal = authData.nombre || authData.nombreUsuario || authData.usuario;
        if (nombreReal) {
          localStorage.setItem('nombreUsuario', String(nombreReal).replace(/"/g, ''));
        } else if (correoFinal) {
          const aliasCorreo = correoFinal.split('@')[0].replace(/\./g, ' ').toUpperCase();
          localStorage.setItem('nombreUsuario', aliasCorreo);
        }

        this.homeEjecutivos();
      },
      error: (error) => {
        this.AlertaService.closeLoadingAlert();
        this.formValidar.reset();

        console.group('--- ERROR EN VALIDACIÓN DE CÓDIGO ---');
        console.error('Error completo HTTP:', error);
        console.error('Mensaje del Backend:', error.error);
        console.groupEnd();

        const errorMessage = error.error?.message || error.message || 'Código incorrecto o expirado, verifique e intente de nuevo.';
        
        Swal.fire({
          title: '¡Aviso!',
          text: errorMessage,
          icon: 'error',
          confirmButtonColor: '#be0f34',
          backdrop: 'rgba(248, 195, 186, 0.4)'
        });
      }
    });
  }

  homeEjecutivos(): void {
    this.router.navigate(['/home-supervisor']);
  }

  loginSupervisor(): void {
    this.router.navigate(['/login-supervisor']);
  }
}