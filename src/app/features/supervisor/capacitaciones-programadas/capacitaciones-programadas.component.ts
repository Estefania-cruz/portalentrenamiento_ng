import { Component, OnInit } from '@angular/core';
import { AlertService } from '../../../services/alert.service';
import { CapacitacionesService } from '../../../services/capacitaciones.service';
import Swal from 'sweetalert2';
import { DatePipe, CommonModule, formatDate } from '@angular/common';
import { ReactiveFormsModule, FormGroup, FormBuilder, Validators } from '@angular/forms';
import { diaHabilValidator, rangoHorarioValidator } from '../../../core/components/navbar/navbar.component';

interface Capacitacion {
  idCapacitacion: number;
  nombre: string;
  descripcion: string;
  fechaActivacion: Date;
  fechaFin: Date;
  clave: string;
  estado: string;
  numModulos: number;
}

@Component({
  selector: 'app-capacitaciones-programadas',
  standalone: true,
  imports: [CommonModule, DatePipe, ReactiveFormsModule],
  templateUrl: './capacitaciones-programadas.component.html',
  styleUrl: './capacitaciones-programadas.component.scss'
})
export class CapacitacionesProgramadasComponent implements OnInit {

  //capacitacionesProgramadas: Capacitacion[] = [];
  capacitacionesProgramadas: any[] = [];
  formularioCapacitacion: FormGroup;
  modulosDesdeGet: any[] = [];
  minDate: string = '';
  maxDate: string = '';
  isModalOpen = false;
  isDetalleModalOpen = false;
  detalleCapacitacionSeleccionada: any = null;
  isEditMode: boolean = false;
  capacitacionIdEnEdicion: number | null = null;
modulosDisponibles: any[] = [];

  constructor(
    private fb: FormBuilder,
    private alertService: AlertService,
    private capacitacionesService: CapacitacionesService
  ) {
    this.formularioCapacitacion = this.fb.group({
      'nombreEntrenamiento': ['', Validators.required],
      'fechaProgramada': ['', [Validators.required, diaHabilValidator]],
      'hora': ['', [Validators.required, rangoHorarioValidator]],
      'duracion': ['', Validators.required],
      'modulos': [[], Validators.required],
      'descripcion': ['', Validators.required]
    });
  }

  ngOnInit(): void {
    this.obtenerCapacitacionesProgramadas();
  }


obtenerCapacitacionesProgramadas(): void {
    this.alertService.AlertCargando();

    const rawId =
      localStorage.getItem('userId') ||
      localStorage.getItem('idSupervisor') ||
      localStorage.getItem('idUsuario');

    const idUsuarioStr = rawId ? rawId.replace(/"/g, '').trim() : '';
    const idUsuario = Number(idUsuarioStr);

    if (!idUsuario || isNaN(idUsuario)) {
      this.alertService.closeLoadingAlert();
      console.warn('⚠️ No se encontró un ID de usuario válido.');
      return;
    }

    this.capacitacionesService.obtenerCapacitacionesProgramadas(idUsuario).subscribe({
      next: (response: any) => {
        console.log('✅ Respuesta completa del servidor:', response);
        
        this.capacitacionesProgramadas = response?.data || response?.capacitaciones || [];
        
        console.log('📋 Arreglo final asignado:', this.capacitacionesProgramadas);
        this.alertService.closeLoadingAlert();
      },
      error: (error) => {
        this.alertService.closeLoadingAlert();
        console.error('❌ Error en la petición HTTP:', error);
        Swal.fire({
          title: '¡Aviso!',
          text: 'No se pudieron cargar las capacitaciones programadas. Por favor, inténtalo de nuevo más tarde.',
          icon: 'error',
          confirmButtonText: 'Aceptar',
          confirmButtonColor: '#be0f34',
          backdrop: 'rgba(248, 195, 186, 0.4)',
          allowOutsideClick: false,
          allowEscapeKey: false,
          customClass: { popup: 'sweet-alert-warning' }
        });
      }
    });
  }

  verDetalleCapacitacion(idCapacitacion: number): void {
    this.alertService.AlertCargando();
    
    this.capacitacionesService.obtenerDetalleCapacitacion(idCapacitacion).subscribe({
      next: (response: any) => {
        this.alertService.closeLoadingAlert();
        this.detalleCapacitacionSeleccionada = response?.data || response;
        this.isDetalleModalOpen = true;
      },
      error: (err) => {
        this.alertService.closeLoadingAlert();
        console.error('Error al obtener el detalle:', err);
        Swal.fire({
          title: '¡Aviso!',
          text: 'No se pudo cargar el detalle de la capacitación.',
          icon: 'error',
          confirmButtonText: 'Aceptar',
          confirmButtonColor: '#be0f34'
        });
      }
    });
  }

cerrarModalDetalle(): void {
    this.isDetalleModalOpen = false;
    this.detalleCapacitacionSeleccionada = null;
  }


  eliminarCapacitacion(idCapacitacion: number, nombreCapacitacion: string): void {
   Swal.fire({
      title: '¿Eliminar capacitación?',
      html: `Estás a punto de eliminar la capacitación <br/> <span class="text-[#be0f34] font-bold">${nombreCapacitacion}</span><br/><br/><span class="text-xs text-gray-500 font-semibold uppercase tracking-wider">Esta acción no se puede revertir</span>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#be0f34',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      background: '#ffffff',
      color: '#1f2937',
      backdrop: 'rgba(248, 195, 186, 0.4)',
      focusCancel: true,
      customClass: {
        popup: 'rounded-2xl shadow-xl border border-gray-100',
        confirmButton: 'px-5 py-2.5 rounded-xl font-semibold text-sm shadow-sm transition-all',
        cancelButton: 'px-5 py-2.5 rounded-xl font-semibold text-sm shadow-sm transition-all'
      },
      buttonsStyling: true,
      showClass: {
        popup: 'animate__animated animate__fadeInDown animate__faster'
      },
      hideClass: {
        popup: 'animate__animated animate__fadeOutUp animate__faster'
      }
    }).then((result) => {
      if (result.isConfirmed) {
        this.alertService.AlertCargando();
        
        this.capacitacionesService.eliminarSesion(idCapacitacion).subscribe({
          next: (response) => {
            this.alertService.closeLoadingAlert();

           Swal.fire({
            title: '¡Eliminada!',
            text: response?.message || 'La capacitación ha sido eliminada exitosamente.',
            icon: 'success',
            confirmButtonText: 'Aceptar',
            confirmButtonColor: '#be0f34',
            background: '#ffffff',
            color: '#1f2937',
            backdrop: 'rgba(248, 195, 186, 0.4)',
            customClass: {
              popup: 'rounded-2xl shadow-xl border border-gray-100',
              confirmButton: 'px-6 py-2.5 rounded-xl font-semibold text-sm shadow-sm transition-all'
            },
            buttonsStyling: true,
            timer: 3500,
            timerProgressBar: true,
            showClass: {
              popup: 'animate__animated animate__fadeInDown animate__faster'
            },
            hideClass: {
              popup: 'animate__animated animate__fadeOutUp animate__faster'
            }
          }).then(() => {
              this.obtenerCapacitacionesProgramadas();
            });
          },
          error: (error) => {
            this.alertService.closeLoadingAlert();
            Swal.fire({
  title: '¡Aviso!',
  text: 'Ocurrió un error al eliminar la capacitación.',
  icon: 'error',
  confirmButtonText: 'Aceptar',
  confirmButtonColor: '#be0f34',
  background: '#ffffff',
  color: '#1f2937',
  backdrop: 'rgba(248, 195, 186, 0.4)',
  customClass: {
    popup: 'rounded-2xl shadow-xl border border-gray-100',
    confirmButton: 'px-6 py-2.5 rounded-xl font-semibold text-sm shadow-sm transition-all'
  },
  buttonsStyling: true,
  showClass: {
    popup: 'animate__animated animate__shakeX animate__faster'
  }
});
          }
        });
      }
    });
  }

  abrirModal(): void {
    this.calcularRangoFechas();
    this.obtenerModulos();
    this.isModalOpen = true;
  }

  cerrarModal(): void {
    this.formularioCapacitacion.reset({
      modulos: []
    });
    this.isModalOpen = false;
  }

  obtenerModulos(): void {
    this.alertService.AlertCargando(); // Corregido: se añadieron los paréntesis para invocar el método correctamente

    this.capacitacionesService.obtenerModulosDisponibles().subscribe({
      next: (data: any) => {
        this.modulosDesdeGet = data?.modulos || data?.data || [];
        this.alertService.closeLoadingAlert();
      },
      error: (err) => {
        this.alertService.closeLoadingAlert();
        console.error('Error al obtener módulos:', err);
        this.modulosDesdeGet = [];
      }
    });
  }

  calcularRangoFechas(): void {
    const hoy = new Date();
    const unMesFuturo = new Date();
    unMesFuturo.setMonth(hoy.getMonth() + 1);

    this.minDate = this.formatearFecha(hoy);
    this.maxDate = this.formatearFecha(unMesFuturo);
  }

  private formatearFecha(fecha: Date): string {
    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, '0');
    const day = String(fecha.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  onModuloChange(event: Event, idModulo: number | string): void {
    const checkbox = event.target as HTMLInputElement;
    const modulosControl = this.formularioCapacitacion.get('modulos');
    const modulosActuales = (modulosControl?.value as any[]) || [];

    if (checkbox.checked) {
      modulosControl?.setValue([...modulosActuales, idModulo]);
    } else {
      modulosControl?.setValue(modulosActuales.filter(id => id !== idModulo));
    }
  }
updateCapacitacion(): void {
    if (this.formularioCapacitacion.invalid) {
      this.formularioCapacitacion.markAllAsTouched();
      return;
    }

    const { nombreEntrenamiento, fechaProgramada, hora, duracion, modulos, descripcion } = this.formularioCapacitacion.value;

    const fechaActivacion = `${fechaProgramada} ${hora}:00`;
    const fechaFinDate = new Date(new Date(fechaActivacion).getTime() + Number(duracion) * 60000);
    const fechaFin = formatDate(fechaFinDate, 'yyyy-MM-dd HH:mm:ss', 'en-US');

    const correoUsuario = localStorage.getItem('correo') || 'josue.ramirez@corpay.com';

    this.alertService.AlertCargando();

    if (this.isEditMode && this.capacitacionIdEnEdicion) {
      this.capacitacionesService.actualizarCapacitacion(
        this.capacitacionIdEnEdicion, 
        nombreEntrenamiento, 
        descripcion, 
        fechaActivacion, 
        fechaFin, 
        correoUsuario, 
        modulos
      ).subscribe({
        next: (response: any) => {
          this.alertService.closeLoadingAlert();
          
          Swal.fire({
            title: '¡Actualizado!',
            text: response?.message || 'Capacitación actualizada correctamente.',
            icon: 'success',
            confirmButtonText: 'Aceptar',
            confirmButtonColor: '#be0f34',
            background: '#ffffff',
            color: '#1f2937',
            backdrop: 'rgba(248, 195, 186, 0.4)',
            customClass: {
              popup: 'rounded-2xl shadow-xl border border-gray-100',
              confirmButton: 'px-6 py-2.5 rounded-xl font-semibold text-sm shadow-sm transition-all'
            },
            buttonsStyling: true,
            timer: 3500,
            timerProgressBar: true,
            showClass: {
              popup: 'animate__animated animate__fadeInDown animate__faster'
            },
            hideClass: {
              popup: 'animate__animated animate__fadeOutUp animate__faster'
            }
          }).then(() => {
            this.cerrarModal();
            this.obtenerCapacitacionesProgramadas();
          });
        },
        error: (err: any) => {
          this.alertService.closeLoadingAlert();
          Swal.fire({
            title: '¡Aviso!',
            text: err.error?.message || 'Ocurrió un error al actualizar la capacitación.',
            icon: 'error',
            confirmButtonText: 'Aceptar',
            confirmButtonColor: '#be0f34',
          });
        }
      });

    } else {
      this.capacitacionesService.guardarCapacitacion(
        nombreEntrenamiento, 
        descripcion, 
        fechaActivacion, 
        fechaFin, 
        correoUsuario, 
        modulos
      ).subscribe({
        next: (response: any) => {
          this.alertService.closeLoadingAlert();
          
          Swal.fire({
            title: '¡Operación Exitosa!',
            text: response?.message || 'Los cambios se han guardado correctamente.',
            icon: 'success',
            confirmButtonText: 'Entendido',
            confirmButtonColor: '#be0f34',
            background: '#ffffff',
            color: '#1f2937',
            customClass: {
              popup: 'rounded-2xl shadow-xl border border-gray-100',
              confirmButton: 'px-6 py-2.5 rounded-xl font-semibold text-sm shadow-sm transition-all'
            },
            buttonsStyling: true,
            timer: 3500,
            timerProgressBar: true,
            showClass: {
              popup: 'animate__animated animate__fadeInDown animate__faster'
            },
            hideClass: {
              popup: 'animate__animated animate__fadeOutUp animate__faster'
            }
          }).then(() => {
            this.cerrarModal();
            this.obtenerCapacitacionesProgramadas();
          });
        },
        error: (err: any) => {
          this.alertService.closeLoadingAlert();
          
          Swal.fire({
            title: '¡Ups, algo salió mal!',
            text: err.error?.message || 'Ocurrió un error al procesar la solicitud.',
            icon: 'error',
            confirmButtonText: 'Intentar de nuevo',
            confirmButtonColor: '#be0f34',
            background: '#ffffff',
            color: '#1f2937',
            customClass: {
              popup: 'rounded-2xl shadow-xl border border-gray-100',
              confirmButton: 'px-6 py-2.5 rounded-xl font-semibold text-sm shadow-sm transition-all'
            },
            buttonsStyling: true,
            showClass: {
              popup: 'animate__animated animate__shakeX animate__faster'
            }
          });
        }
      });
    }
  }

  /*
abrirModalEdicion(capacitacion: any): void {
    console.log('🔍 1. Objeto capacitación recibido al hacer clic en editar:', capacitacion);
    
    this.isEditMode = true;
    this.capacitacionIdEnEdicion = capacitacion.trainingId;

    const fechaInicio = new Date(capacitacion.startDate);
    const fechaProgramadaStr = this.formatearFecha(fechaInicio);
    
    const horas = String(fechaInicio.getHours()).padStart(2, '0');
    const minutos = String(fechaInicio.getMinutes()).padStart(2, '0');
    const horaStr = `${horas}:${minutos}`;

    this.alertService.AlertCargando();

    // 1. Consultamos el detalle completo
    this.capacitacionesService.obtenerDetalleCapacitacion(capacitacion.trainingId).subscribe({
      next: (detalleResponse: any) => {
        console.log('📦 2. Respuesta de obtenerDetalleCapacitacion:', detalleResponse);
        
        const detalle = detalleResponse?.data || detalleResponse || {};
        const modulosAsignados = detalle.modules || detalle.modulos || capacitacion.modules || [];
        
        console.log('🧩 3. Módulos asignados detectados:', modulosAsignados);
        
        const modulosAsignadosIds = modulosAsignados.map((m: any) => Number(m.id_modulo || m.idModulo || m.id || m));
        console.log('🆔 4. IDs de módulos a marcar en el formulario:', modulosAsignadosIds);

        // Si necesitas una dificultad fija (ej: 1) o la extraes del detalle:
        const idDificultad = detalle.idDificultad || detalle.difficultyId || 1;
        console.log('📊 5. Consultando módulos para la dificultad:', idDificultad);

        // 2. Pedimos los módulos disponibles por dificultad
        this.capacitacionesService.obtenerModulosDisponibles(idDificultad).subscribe({
          next: (response: any) => {
            console.log('📥 6. Módulos disponibles recibidos de la API:', response);
            
            const modulosList = response?.data || response?.modulos || response || [];
            this.modulosDesdeGet = modulosList;

            console.log('📋 7. modulosDesdeGet final asignado:', this.modulosDesdeGet);

            this.formularioCapacitacion.patchValue({
              nombreEntrenamiento: detalle.name || capacitacion.name,
              fechaProgramada: fechaProgramadaStr,
              hora: horaStr,
              duracion: '60', 
              descripcion: detalle.description || capacitacion.description,
              modulos: modulosAsignadosIds 
            });

            console.log('📝 8. Valores actuales del formulario:', this.formularioCapacitacion.value);

            this.alertService.closeLoadingAlert();
            this.calcularRangoFechas();
            this.isModalOpen = true;
          },
          error: (err: any) => {
            this.alertService.closeLoadingAlert();
            console.error('❌ Error al cargar los módulos disponibles:', err);
          }
        });

      },
      error: (err: any) => {
        this.alertService.closeLoadingAlert();
        console.error('❌ Error al obtener el detalle de la capacitación:', err);
      }
    });
  }*/


abrirModalEdicion(capacitacion: any): void {
    this.isEditMode = true;
    this.capacitacionIdEnEdicion = capacitacion.trainingId;

    const fechaInicio = new Date(capacitacion.startDate);
    const fechaProgramadaStr = this.formatearFecha(fechaInicio);
    
    const horas = String(fechaInicio.getHours()).padStart(2, '0');
    const minutos = String(fechaInicio.getMinutes()).padStart(2, '0');
    const horaStr = `${horas}:${minutos}`;

    this.alertService.AlertCargando();

    this.capacitacionesService.obtenerDetalleCapacitacion(capacitacion.trainingId).subscribe({
      next: (detalleResponse: any) => {
        const detalle = detalleResponse?.data || detalleResponse || {};
        const modulosAsignados = detalle.modules || detalle.modulos || capacitacion.modules || [];
        const modulosAsignadosIds = modulosAsignados.map((m: any) => Number(m.id_modulo || m.idModulo || m.id));

        const idDificultad = detalle.idDificultad || detalle.difficultyId || 1;

        this.capacitacionesService.obtenerModulosDisponibles(idDificultad).subscribe({
          next: (response: any) => {
            const modulosDisponiblesList = response?.data || response?.modulos || response || [];

            const mapaModulos = new Map();
            
            // Llenamos primero con los disponibles de la API
            modulosDisponiblesList.forEach((m: any) => {
              const id = Number(m.id_modulo || m.idModulo || m.id);
              if (id) {
                mapaModulos.set(id, {
                  id_modulo: id,
                  nombre_modulo: m.nombre_modulo || m.nombreModulo || m.name || `Módulo ${id}`,
                  nombre_dificultad: m.nombre_dificultad || m.nombreDificultad || 'General'
                });
              }
            });

            // Aseguramos los asignados con la misma estructura exacta
            modulosAsignados.forEach((m: any) => {
              const id = Number(m.id_modulo || m.idModulo || m.id);
              if (id && !mapaModulos.has(id)) {
                mapaModulos.set(id, {
                  id_modulo: id,
                  nombre_modulo: m.nombre_modulo || m.nombreModulo || m.name || `Módulo ${id}`,
                  nombre_dificultad: m.nombre_dificultad || m.nombreDificultad || 'Asignado'
                });
              }
            });

            this.modulosDesdeGet = Array.from(mapaModulos.values());

            this.formularioCapacitacion.patchValue({
              nombreEntrenamiento: detalle.name || capacitacion.name,
              fechaProgramada: fechaProgramadaStr,
              hora: horaStr,
              duracion: '60', 
              descripcion: detalle.description || capacitacion.description,
              modulos: modulosAsignadosIds 
            });

            this.alertService.closeLoadingAlert();
            this.calcularRangoFechas();
            this.isModalOpen = true; // ✅ Corregido y limpio
          },
          error: (err: any) => {
            this.alertService.closeLoadingAlert();
            console.error('Error al cargar los módulos:', err);
          }
        });

      },
      error: (err: any) => {
        this.alertService.closeLoadingAlert();
        console.error('Error al obtener el detalle:', err);
      }
    });
  }


isModuloSeleccionado(idModulo: any): boolean {
    const modulos = this.formularioCapacitacion.get('modulos')?.value || [];
    return modulos.map((id: any) => Number(id)).includes(Number(idModulo));
  }

}