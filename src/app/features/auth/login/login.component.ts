import { Component, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private router = inject(Router);

  formLogin: FormGroup = this.fb.group({
    codigo: ['', [Validators.required, Validators.minLength(3)]]
  });

  login(): void {
    if (this.formLogin.invalid) {
      Swal.fire({
        title: '¡Importante!',
        text: 'Por favor, ingresa un código de sesión válido.',
        icon: 'warning',
        iconColor: '#be0f34',
        confirmButtonText: 'Aceptar',
        confirmButtonColor: '#be0f34',
        backdrop: 'rgba(248, 195, 186, 0.4)',
        customClass: { popup: 'sweet-alert-error' }
      });
      return;
    }

    const claveLimpia = this.formLogin.value.codigo.trim().toUpperCase();

    localStorage.clear();
    localStorage.setItem('claveSesion', claveLimpia);
    localStorage.setItem('rol', 'ejecutivo');

    console.log('🔑 [Login] Clave de sesión guardada:', claveLimpia);

    this.router.navigate(['/identificacion']);
  }

  loginSupervisor(): void {
    this.router.navigate(['/login-supervisor']);
  }
}