import { Component, ViewChild, ElementRef } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { NavController, ToastController, LoadingController } from '@ionic/angular';
import { CurrentUserService } from '../services/current_user/current-user.service';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss']
})
export class Tab2Page {
  postDescription: string = '';
  imagePreview: string | ArrayBuffer | null = null;
  selectedFile: File | null = null;
  uploading: boolean = false;

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  constructor(
    private http: HttpClient,
    private navCtrl: NavController,
    private toastController: ToastController,
    private loadingController: LoadingController,
    public currentUser: CurrentUserService
  ) {}

  ionViewWillEnter() {
    console.log('Usuario actual:', this.currentUser.current_user);
    this.resetForm();
  }

  triggerFileInput() {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      // Validar tipo de archivo
      const validTypes = ['image/png', 'image/jpg', 'image/jpeg', 'image/gif', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        this.showToast('Formato inválido. Usa PNG, JPG, JPEG, GIF o WEBP');
        this.resetForm();
        return;
      }

      // Validar tamaño (máximo 5MB)
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize) {
        this.showToast('La imagen es muy grande. Máximo 5MB');
        this.resetForm();
        return;
      }

      // Guardar el archivo y crear preview
      this.selectedFile = file;
      const reader = new FileReader();
      reader.onload = () => {
        this.imagePreview = reader.result;
      };
      reader.readAsDataURL(file);
    }
  }

  async onSubmit() {
    // Validar que hay archivo seleccionado
    if (!this.selectedFile) {
      await this.showToast('Seleccione una imagen para subir.');
      return;
    }

    // Validar token
    const token = localStorage.getItem('token');
    console.log('🔍 Token en localStorage:', token ? 'Existe' : 'No existe');
    console.log('🔑 Valor del token:', token);
    
    if (!token) {
      console.error('No se encontró token en localStorage');
      await this.showToast('Debe iniciar sesión para subir imágenes.');
      this.navCtrl.navigateRoot('/tabs/tab1');
      return;
    }

    // Mostrar loading
    const loading = await this.loadingController.create({
      message: 'Subiendo imagen...',
      spinner: 'crescent'
    });
    await loading.present();
    this.uploading = true;

    // Crear FormData
    const formData = new FormData();
    
    // ✅ CORREGIDO: Cambiar 'image' por 'file0' para que coincida con el backend
    formData.append('file0', this.selectedFile, this.selectedFile.name);
    
    if (this.postDescription) {
      formData.append('description', this.postDescription);
    }
    // Nota: El backend usa req.user.id del token, no necesita id_user

    // Headers con token
    const authToken = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
    console.log('📤 Enviando Authorization header:', authToken.substring(0, 20) + '...');
    
    const headers = new HttpHeaders({
      'Authorization': authToken
    });

    try {
      const response = await this.http.post(
        'http://localhost:4000/api/images/upload',
        formData,
        { headers }
      ).toPromise();

      console.log('✅ Respuesta del servidor:', response);
      await loading.dismiss();
      this.uploading = false;
      
      await this.showToast('Imagen subida exitosamente', 'success');
      this.resetForm();

    } catch (error: any) {
      console.error('❌ Error al subir la imagen:', error);
      console.error('❌ Status:', error.status);
      console.error('❌ Error completo:', error.error);
      
      await loading.dismiss();
      this.uploading = false;
      
      let message = 'Ocurrió un error al subir la imagen.';
      
      if (error?.status === 0) {
        message = 'No se puede conectar al servidor. Verifica que esté corriendo en el puerto 4000.';
      } else if (error?.status === 401 || error?.status === 403) {
        message = error?.error?.message || 'Sesión expirada. Inicie sesión nuevamente.';
        console.error('🔴 Problema de autenticación. Limpiando localStorage...');
        localStorage.clear();
        this.navCtrl.navigateRoot('/tabs/tab1');
      } else if (error?.status === 400) {
        message = error?.error?.message || 'Archivo inválido. Use PNG, JPG, JPEG, GIF o WEBP.';
      } else if (error?.status === 404) {
        message = 'No se incluye imagen en la petición.';
      } else if (error?.error?.message) {
        message = error.error.message;
      }
      
      await this.showToast(message, 'danger');
    }
  }

  private async showToast(message: string, color: string = 'dark') {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      position: 'bottom',
      color: color
    });
    await toast.present();
  }

  removeImage() {
    this.resetForm();
  }

  resetForm() {
    this.postDescription = '';
    this.imagePreview = null;
    this.selectedFile = null;
    this.uploading = false;
    if (this.fileInput?.nativeElement) {
      this.fileInput.nativeElement.value = '';
    }
  }
}