import { Injectable } from '@angular/core';
import Swal from 'sweetalert2';

@Injectable({
  providedIn: 'root'
})
export class AlertService {

  private loadingAlert: any; 

  constructor() { }


  //Alerta gif cargando
  
  AlertCargando() {
    this.loadingAlert = Swal.fire({
      //imageUrl: 'assets/images/loading14.webp',
      imageUrl: 'assets/images/Write-Letter.webp',
      imageAlt: "Cargando",
      imageWidth: 250,
      showConfirmButton: false,
      allowOutsideClick: false,
      allowEscapeKey: false,
      allowEnterKey: false,
      background: 'rgba(255, 255, 255, 0.0)', 
      backdrop: 'rgba(255, 255, 255, 0.4)'
    });
  }
/*
AlertCargando() {
    // Imagen en Base64 integrada para evitar problemas de rutas relativas o 404 al recargar (F5)
    const base64Image = 'data:image/webp;base64,UklGRnoAAABXRUJQVlA4WAoAAAAQAAAAQwAAQwAAQUxQSEIAAAARLVRVTVRWeWRpZ2l0YWxpbWFnZTEAAABWUDggWAoAAAAQAAAAQwAAQwAAQUxQSEIAAAARLVRVTVRWeWRpZ2l0YWxpbWFnZTI...'; // (Aquí va tu cadena completa en base64)

    this.loadingAlert = Swal.fire({
      html: `
        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 16px;">
          <img src="assets/images/Write-Letter.webp" 
               onerror="this.src='${base64Image}'"
               alt="Cargando" 
               style="width: 80px; height: 80px; object-fit: contain; margin-bottom: 12px;" />
          <p style="font-size: 14px; font-weight: 600; color: #4b5563; font-family: inherit; margin: 0;">Cargando información...</p>
        </div>
      `,
      showConfirmButton: false,
      allowOutsideClick: false,
      allowEscapeKey: false,
      allowEnterKey: false,
      background: 'transparent',
      backdrop: 'rgba(255, 255, 255, 0.4)',
      customClass: {
        popup: 'shadow-none border-0 bg-transparent'
      }
    });
  }*/

  // Cerrar la alerta de "Cargando..."
  closeLoadingAlert() {
    if (this.loadingAlert) {
      this.loadingAlert.close();  
    }
  }


}
