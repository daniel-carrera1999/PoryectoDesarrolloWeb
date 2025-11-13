import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AlertController } from '@ionic/angular';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss']
})
export class Tab3Page implements OnInit {

  url: string = "http://localhost:4000";
  url_posts: string = "http://localhost:4000";
  url_posts_media: string = `${this.url_posts}/uploads/posts/`;
  url_avatars: string = `${this.url}/uploads/avatars/`;
  url_upload_avatar: string = `${this.url}/api/user/upload`;

  myPosts: any[] = [];
  currentUserInfo: any = {};
  editProfileData: any = {};
  isEditProfileModalOpen: boolean = false;
  selectedImage: string | ArrayBuffer | null = null;
  selectedFile: File | null = null;
  isImageSelectorModalOpen: boolean = false;
  usuariosUmg: any[] = [];
  following: any[] = [];
  followers: any[] = [];
  isFollowingModalOpen: boolean = false;
  isFollowersModalOpen: boolean = false;

  highlights: any[] = [
    { id: 1, title: 'Destacar', image: '', isAddButton: true },
    { id: 2, title: 'Viajes', image: '', icon: 'airplane-outline' },
    { id: 3, title: 'Comida', image: '', icon: 'restaurant-outline' },
    { id: 4, title: 'Mascotas', image: '', icon: 'paw-outline' }
  ];

  constructor(
    private http: HttpClient,
    private alertController: AlertController
  ) {}

  ngOnInit() {
    this.loadUserProfile();
    this.loadUserPosts();
    this.loadUserList();
    this.loadFollowing();
    this.loadFollowers();
  }

  ionViewWillEnter() {
    this.loadUserProfile();
    this.loadUserPosts();
    this.loadUserList();
    this.loadFollowing();
    this.loadFollowers();
  }

  // Getter para filtrar usuarios (excluir usuario actual)
  get usuariosUmgFiltered() {
    const currentUserId = localStorage.getItem('id');
    return this.usuariosUmg.filter(user => user._id !== currentUserId);
  }

  loadUserProfile() {
    const userId = localStorage.getItem('id');
    const token = localStorage.getItem('token');

    if (userId && token) {
      const url = `${this.url}/api/user/profile/${userId}`;
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${token}`
      });

      this.http.get(url, { headers }).subscribe(
        async (response: any) => {
          console.log('Respuesta del perfil:', response);
          if (response.status === 'error') {
            await this.showSessionExpiredAlert();
          } else {
            this.currentUserInfo = response.user || {};
          }
        },
        (error) => {
          console.error("Error al cargar el perfil del usuario:", error);
          this.currentUserInfo = {};
        }
      );
    } else {
      console.error("No se encontró el id o token en localStorage");
    }
  }

  loadUserPosts() {
    const userId = localStorage.getItem('id');
    const token = localStorage.getItem('token');

    if (userId && token) {
      const url = `${this.url_posts}/api/images/publications/user/${userId}`;
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${token}`
      });

      this.http.get(url, { headers }).subscribe(
        (response: any) => {
          this.myPosts = Array.isArray(response) ? response : [];
          console.log('📸 Mis posts:', this.myPosts);
          
          // DEBUG: Ver estructura de imagePaths
          if (this.myPosts.length > 0) {
            console.log('📁 Estructura del primer post:', this.myPosts[0]);
            console.log('🖼️ imagePaths:', this.myPosts[0].imagePaths);
          }
        },
        async (error) => {
          console.error("❌ Error al cargar posts:", error);
          this.myPosts = [];
        }
      );
    } else {
      console.error("No se encontró el id o token en localStorage");
      this.myPosts = [];
    }
  }

  // Método para manejar errores de imagen
  handleImageError(event: any, post: any) {
    console.error('❌ Error al cargar imagen:', post);
    console.log('🔍 Intentó cargar:', event.target.src);
    console.log('📁 Datos del post:', post);
    
    // Intentar con la ruta alternativa
    if (post.image) {
      event.target.src = `${this.url_posts_media}${post.image}`;
    }
  }

  async showSessionExpiredAlert() {
    const alert = await this.alertController.create({
      header: 'Sesión Expirada',
      message: 'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.',
      buttons: [
        {
          text: 'Aceptar',
          handler: () => {
            localStorage.clear();
            window.location.reload();
          }
        }
      ]
    });

    await alert.present();
  }

  openEditProfileModal() {
    this.editProfileData = { ...this.currentUserInfo };
    this.isEditProfileModalOpen = true;
  }

  closeEditProfileModal() {
    this.isEditProfileModalOpen = false;
  }

  async saveProfile() {
    if (!this.editProfileData.name || !this.editProfileData.nick) {
      const alert = await this.alertController.create({
        header: 'Error',
        message: 'Todos los campos son obligatorios.',
        buttons: ['Aceptar']
      });
      await alert.present();
      return;
    }

    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    this.http.put(`${this.url}/api/user/update`, this.editProfileData, { headers }).subscribe(
      async (response: any) => {
        if (response.status === "success") {
          const alert = await this.alertController.create({
            header: 'Actualización exitosa',
            message: 'Se actualizó el perfil con éxito.',
            buttons: ['Aceptar']
          });
          await alert.present();
          this.currentUserInfo = response.user || {};
          this.closeEditProfileModal();
        } else {
          const alert = await this.alertController.create({
            header: 'Error',
            message: 'Ocurrió un error al actualizar el perfil.',
            buttons: ['Aceptar']
          });
          await alert.present();
        }
      },
      async (error) => {
        console.error("Error al actualizar perfil:", error);
        const alert = await this.alertController.create({
          header: 'Error',
          message: 'Ocurrió un error al actualizar el perfil.',
          buttons: ['Aceptar']
        });
        await alert.present();
      }
    );
  }

  async logout() {
    const token = localStorage.getItem('token');

    if (!token) {
      console.error('No se encontró token en localStorage');
      await this.showLogoutError();
      return;
    }

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    this.http.post(`${this.url}/api/user/logout`, {}, { headers }).subscribe(
      async (response: any) => {
        console.log('Respuesta del logout:', response);
        
        if (response.status === 'success') {
          localStorage.clear();
          
          const alert = await this.alertController.create({
            header: 'Sesión cerrada',
            message: 'Se cerró sesión con éxito',
            buttons: [
              {
                text: 'Aceptar',
                handler: () => {
                  window.location.reload();
                }
              }
            ]
          });
          await alert.present();
        } else {
          await this.showLogoutError();
        }
      },
      async (error) => {
        console.error('Error durante el logout:', error);
        
        if (error.status === 401 || error.status === 500) {
          localStorage.clear();
          
          const alert = await this.alertController.create({
            header: 'Sesión cerrada',
            message: 'Tu sesión ha sido cerrada',
            buttons: [
              {
                text: 'Aceptar',
                handler: () => {
                  window.location.reload();
                }
              }
            ]
          });
          await alert.present();
        } else {
          await this.showLogoutError();
        }
      }
    );
  }

  async showLogoutError() {
    const alert = await this.alertController.create({
      header: 'Error',
      message: 'Ocurrió un error al cerrar sesión. Se limpiará la sesión local.',
      buttons: [
        {
          text: 'Aceptar',
          handler: () => {
            localStorage.clear();
            window.location.reload();
          }
        }
      ]
    });
    await alert.present();
  }

  openImageSelectorModal() {
    this.selectedImage = `${this.url_avatars}${this.currentUserInfo.image}`;
    this.isImageSelectorModalOpen = true;
  }

  closeImageSelectorModal() {
    this.isImageSelectorModalOpen = false;
    this.selectedFile = null;
    this.selectedImage = null;
    
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  async onImageSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      const validExtensions = ['jpg', 'jpeg', 'png', 'gif'];
      const fileName = file.name.toLowerCase();
      const fileExtension = fileName.substring(fileName.lastIndexOf('.') + 1);
      
      if (!validExtensions.includes(fileExtension)) {
        const alert = await this.alertController.create({
          header: 'Formato no válido',
          message: `El formato .${fileExtension} no es válido. Por favor selecciona una imagen en formato JPG, PNG o GIF.`,
          buttons: ['Aceptar']
        });
        await alert.present();
        
        const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
        if (fileInput) {
          fileInput.value = '';
        }
        return;
      }
      
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize) {
        const alert = await this.alertController.create({
          header: 'Archivo muy grande',
          message: 'La imagen es demasiado grande. El tamaño máximo es 5MB.',
          buttons: ['Aceptar']
        });
        await alert.present();
        
        const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
        if (fileInput) {
          fileInput.value = '';
        }
        return;
      }
      
      this.selectedFile = file;
      
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.selectedImage = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  async updateProfileImage() {
    if (!this.selectedFile) {
      const alert = await this.alertController.create({
        header: 'Error',
        message: 'Por favor selecciona una imagen para actualizar.',
        buttons: ['Aceptar']
      });
      await alert.present();
      return;
    }

    const token = localStorage.getItem('token');
    
    if (!token) {
      const alert = await this.alertController.create({
        header: 'Error',
        message: 'No se encontró el token de autenticación.',
        buttons: ['Aceptar']
      });
      await alert.present();
      return;
    }

    let fileToUpload = this.selectedFile;
    
    const originalName = fileToUpload.name.toLowerCase();
    const extension = originalName.substring(originalName.lastIndexOf('.'));
    
    let finalFileName = originalName;
    let finalMimeType = fileToUpload.type;
    
    if (extension === '.jpeg') {
      finalFileName = originalName.substring(0, originalName.lastIndexOf('.')) + '.jpg';
      finalMimeType = 'image/jpeg';
    } else if (extension === '.jpg' || extension === '.png' || extension === '.gif') {
      if (extension === '.jpg' && finalMimeType !== 'image/jpeg') {
        finalMimeType = 'image/jpeg';
      } else if (extension === '.png' && finalMimeType !== 'image/png') {
        finalMimeType = 'image/png';
      } else if (extension === '.gif' && finalMimeType !== 'image/gif') {
        finalMimeType = 'image/gif';
      }
    } else if (extension === '.webp') {
      finalFileName = originalName.substring(0, originalName.lastIndexOf('.')) + '.jpg';
      finalMimeType = 'image/jpeg';
    } else {
      const alert = await this.alertController.create({
        header: 'Formato no válido',
        message: `El formato ${extension} no es aceptado. Por favor usa JPG, PNG o GIF.`,
        buttons: ['Aceptar']
      });
      await alert.present();
      return;
    }
    
    fileToUpload = new File([fileToUpload], finalFileName, {
      type: finalMimeType,
      lastModified: Date.now()
    });

    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    const formData = new FormData();
    formData.append('file0', fileToUpload, fileToUpload.name);

    this.http.post(`${this.url}/api/user/upload`, formData, { headers }).subscribe(
      async (response: any) => {
        if (response.status === "success") {
          const alert = await this.alertController.create({
            header: 'Actualización exitosa',
            message: 'La foto de perfil se actualizó con éxito.',
            buttons: ['Aceptar']
          });
          await alert.present();
          
          this.loadUserProfile();
          this.closeImageSelectorModal();
          
          this.selectedFile = null;
          this.selectedImage = null;
        } else {
          const alert = await this.alertController.create({
            header: 'Error',
            message: response.message || 'Ocurrió un error al actualizar la foto de perfil.',
            buttons: ['Aceptar']
          });
          await alert.present();
        }
      },
      async (error) => {
        console.error('❌ Error HTTP completo:', error);
        
        let errorMessage = 'Ocurrió un error al actualizar la foto de perfil.';
        
        if (error.error && error.error.message) {
          errorMessage = error.error.message;
        }
        
        const alert = await this.alertController.create({
          header: 'Error al subir imagen',
          message: errorMessage,
          buttons: ['Aceptar']
        });
        await alert.present();
      }
    );
  }

  loadUserList() {
    const token = localStorage.getItem('token');
  
    if (token) {
      const url = `${this.url}/api/user/list/`;
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${token}`
      });
  
      this.http.get(url, { headers }).subscribe(
        (response: any) => {
          if (response && Array.isArray(response.users)) {
            this.usuariosUmg = response.users;
          } else if (Array.isArray(response)) {
            this.usuariosUmg = response;
          } else {
            console.warn("La respuesta no es un array:", response);
            this.usuariosUmg = [];
          }
        },
        (error) => {
          console.error("Error al cargar la lista de usuarios:", error);
          this.usuariosUmg = [];
        }
      );
    } else {
      console.error("No se encontró el token en localStorage");
      this.usuariosUmg = [];
    }
  }

  openFollowingModal() {
    this.isFollowingModalOpen = true;
  }

  closeFollowingModal() {
    this.isFollowingModalOpen = false;
  }

  openFollowersModal() {
    this.isFollowersModalOpen = true;
  }

  closeFollowersModal() {
    this.isFollowersModalOpen = false;
  }

  followUser(userId: string) {
    const currentUserId = localStorage.getItem('id');
    const token = localStorage.getItem('token');

    // Prevenir auto-seguimiento
    if (currentUserId === userId) {
      this.alertController.create({
        header: 'No permitido',
        message: 'No puedes seguirte a ti mismo.',
        buttons: ['Aceptar']
      }).then(alert => alert.present());
      return;
    }

    if (currentUserId && token) {
      const url = `${this.url}/api/follows/follow`;
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      });
      const body = {
        followed_id: userId  // CAMBIO: usar followed_id en lugar de id_seguido
      };

      console.log('👤 Intentando seguir:', body);

      this.http.post(url, body, { headers }).subscribe(
        async (response: any) => {
          console.log("✅ Respuesta de seguimiento:", response);
          const alert = await this.alertController.create({
            header: 'Seguimiento',
            message: 'Has seguido al usuario con éxito.',
            buttons: ['Aceptar']
          });
          await alert.present();
          this.loadFollowing();
          this.loadFollowers();
        },
        async (error) => {
          console.error("❌ Error al seguir al usuario:", error);
          console.error("❌ Detalles:", error.error);
          
          let errorMessage = 'Ocurrió un error al intentar seguir al usuario.';
          if (error.error?.message) {
            errorMessage = error.error.message;
          }
          
          const alert = await this.alertController.create({
            header: 'Error',
            message: errorMessage,
            buttons: ['Aceptar']
          });
          await alert.present();
        }
      );
    } else {
      console.error("No se encontró el id o token en localStorage");
    }
  }
  
  isFollowing(userId: string): boolean {
    return this.following.some(follow => {
      // El backend devuelve un objeto populated con followed_id
      const followedId = follow.followed_id?._id || follow.followed_id;
      return followedId === userId;
    });
  }

  toggleFollow(userId: string) {
    if (this.isFollowing(userId)) {
      this.unfollowUser(userId);
    } else {
      this.followUser(userId);
    }
  }

  unfollowUser(userId: string) {
    const token = localStorage.getItem('token');

    if (token) {
      const url = `${this.url}/api/follows/unfollow/${userId}`;
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${token}`
      });

      console.log('👤 Intentando dejar de seguir, URL:', url);

      this.http.delete(url, { headers }).subscribe(
        async (response: any) => {
          console.log("✅ Respuesta de unfollow:", response);
          const alert = await this.alertController.create({
            header: 'Unfollow',
            message: 'Has dejado de seguir al usuario con éxito.',
            buttons: ['Aceptar']
          });
          await alert.present();
          this.loadFollowing();
          this.loadFollowers();
        },
        async (error) => {
          console.error("❌ Error al dejar de seguir:", error);
          console.error("❌ Detalles:", error.error);
          
          let errorMessage = 'Ocurrió un error al intentar dejar de seguir al usuario.';
          if (error.error?.message) {
            errorMessage = error.error.message;
          }
          
          const alert = await this.alertController.create({
            header: 'Error',
            message: errorMessage,
            buttons: ['Aceptar']
          });
          await alert.present();
        }
      );
    } else {
      console.error("No se encontró el token en localStorage");
    }
  }

  loadFollowing() {
    const currentUserId = localStorage.getItem('id');
    const token = localStorage.getItem('token');

    if (currentUserId && token) {
      const url = `${this.url}/api/follows/getFollowsByFollowerId`;
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      });
      const body = { userId: currentUserId }; // CAMBIO: usar userId

      this.http.post(url, body, { headers }).subscribe(
        (response: any) => {
          console.log("✅ Respuesta completa de following:", response);
          
          if (response && Array.isArray(response.follows)) {
            this.following = response.follows;
          } else if (Array.isArray(response)) {
            this.following = response;
          } else {
            console.warn("La respuesta de following no es un array:", response);
            this.following = [];
          }
          
          console.log("Following asignado:", this.following);
        },
        (error) => {
          console.error("❌ Error al cargar los following:", error);
          this.following = [];
        }
      );
    } else {
      console.error("No se encontró el id o token en localStorage");
      this.following = [];
    }
  }

  loadFollowers() {
    const userId = localStorage.getItem('id');
    const token = localStorage.getItem('token');

    if (userId && token) {
      const url = `${this.url}/api/follows/followers/${userId}`;
      const headers = new HttpHeaders({
        'Authorization': `Bearer ${token}`
      });

      this.http.get(url, { headers }).subscribe(
        (response: any) => {
          console.log("✅ Respuesta completa de followers:", response);
          
          if (response && Array.isArray(response.followers)) {
            this.followers = response.followers;
          } else if (Array.isArray(response)) {
            this.followers = response;
          } else {
            console.warn("La respuesta de followers no es un array:", response);
            this.followers = [];
          }
          
          console.log("Followers asignado:", this.followers);
        },
        (error) => {
          console.error("❌ Error al cargar los followers:", error);
          this.followers = [];
        }
      );
    } else {
      console.error("No se encontró el id o token en localStorage");
      this.followers = [];
    }
  }
  
}