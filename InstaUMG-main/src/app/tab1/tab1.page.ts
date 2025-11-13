import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AlertController, ToastController } from '@ionic/angular';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss']
})
export class Tab1Page implements OnInit {
  
  publications: any[] = [];
  url: string = 'http://localhost:4000/';
  url_posts: string = `${this.url}api/images/publications`;
  url_images: string = `${this.url}api/images/publications/`;
  url_avatars: string = `${this.url}uploads/avatars/`;
  
  // Modal de comentarios
  isCommentsModalOpen: boolean = false;
  selectedPost: any = null;
  newCommentText: string = '';

  // Stories demo
  stories: any[] = [
    { username: 'Tu historia', avatar: 'assets/default-avatar.png' },
    { username: 'usuario1', avatar: 'https://randomuser.me/api/portraits/women/1.jpg' },
    { username: 'usuario2', avatar: 'https://randomuser.me/api/portraits/men/2.jpg' },
    { username: 'usuario3', avatar: 'https://randomuser.me/api/portraits/women/3.jpg' },
    { username: 'usuario4', avatar: 'https://randomuser.me/api/portraits/men/4.jpg' },
    { username: 'usuario5', avatar: 'https://randomuser.me/api/portraits/women/5.jpg' },
  ];

  constructor(
    private http: HttpClient,
    private alertController: AlertController,
    private toastController: ToastController
  ) {}

  ngOnInit() {
    this.loadPublications();
  }

  ionViewWillEnter() {
    this.loadPublications();
  }

  loadPublications() {
    const token = localStorage.getItem('token');

    if (!token) {
      console.error('No se encontró token en localStorage');
      return;
    }

    const headers = new HttpHeaders({
      'Authorization': token.startsWith('Bearer ') ? token : `Bearer ${token}`
    });

    this.http.get<any>(this.url_posts, { headers })
      .subscribe({
        next: (response) => {
          console.log('📥 Respuesta del servidor:', response);
          
          const publicationsArray = response.publications || [];
          
          this.publications = publicationsArray.map((post: any) => {
            return {
              _id: post._id,
              text: post.text || 'Sin descripción',
              image: post.image,
              imageUrl: `${this.url_images}${post.image}`,
              created_at: post.created_at,
              // Estado de la publicación
              isLiked: false,
              isSaved: false,
              likesCount: Math.floor(Math.random() * 1000), // Demo
              commentsCount: Math.floor(Math.random() * 50), // Demo
              newComment: '',
              comments: [],
              // Información del usuario
              user: {
                id: post.user_id?._id || post.user_id,
                name: post.user_id?.name || 'Usuario',
                surname: post.user_id?.surname || '',
                nick: post.user_id?.nick || 'desconocido',
                image: post.user_id?.image || null,
                avatarUrl: post.user_id?.image 
                  ? `${this.url_avatars}${post.user_id.image}`
                  : 'assets/default-avatar.png'
              }
            };
          });
          
          console.log('✅ Publicaciones procesadas:', this.publications);
          
          if (this.publications.length === 0) {
            console.log('ℹ️ No hay publicaciones aún');
          }
        },
        error: (error) => {
          console.error('❌ Error al obtener las publicaciones:', error);
          
          if (error.status === 0) {
            console.error('🔴 No se puede conectar al servidor');
          } else if (error.status === 401 || error.status === 403) {
            console.error('🔴 Token inválido o expirado');
          }
        }
      });
  }

  toggleLike(post: any) {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({
      'Authorization': token?.startsWith('Bearer ') ? token : `Bearer ${token}`
    });

    this.http.post(`${this.url}api/publication/like/${post._id}`, {}, { headers })
      .subscribe({
        next: (response: any) => {
          post.isLiked = response.isLiked;
          post.likesCount = response.likesCount;
          console.log(`${post.isLiked ? '❤️ Like' : '💔 Unlike'} en publicación ${post._id}`);
        },
        error: (error) => {
          console.error('Error al dar like:', error);
        }
      });
  }

  toggleSave(post: any) {
    post.isSaved = !post.isSaved;
    console.log(`${post.isSaved ? '🔖 Guardado' : '📌 No guardado'} publicación ${post._id}`);
    // Aquí puedes agregar la lógica para guardar en el backend
  }

  openComments(post: any) {
    this.selectedPost = post;
    this.isCommentsModalOpen = true;
    
    // Cargar comentarios del backend
    this.loadComments(post._id);
  }

  loadComments(publicationId: string) {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders({
      'Authorization': token?.startsWith('Bearer ') ? token : `Bearer ${token}`
    });

    this.http.get(`${this.url}api/publication/comments/${publicationId}`, { headers })
      .subscribe({
        next: (response: any) => {
          if (this.selectedPost) {
            this.selectedPost.comments = response.comments.map((comment: any) => ({
              username: comment.user_id?.nick || 'Usuario',
              userAvatar: comment.user_id?.image 
                ? `${this.url_avatars}${comment.user_id.image}` 
                : 'assets/default-avatar.png',
              text: comment.text,
              timestamp: comment.created_at
            }));
          }
        },
        error: (error) => {
          console.error('Error al cargar comentarios:', error);
        }
      });
  }

  closeCommentsModal() {
    this.isCommentsModalOpen = false;
    this.selectedPost = null;
    this.newCommentText = '';
  }

  async addComment(post: any) {
    if (!post.newComment || post.newComment.trim() === '') {
      return;
    }

    // Agregar comentario localmente
    const comment = {
      username: localStorage.getItem('nick') || 'Tú',
      userAvatar: `${this.url_avatars}${localStorage.getItem('image') || 'default.png'}`,
      text: post.newComment.trim(),
      timestamp: new Date()
    };

    if (!post.comments) {
      post.comments = [];
    }

    post.comments.unshift(comment);
    post.commentsCount++;
    post.newComment = '';

    console.log('💬 Comentario agregado:', comment);

    // Mostrar toast
    const toast = await this.toastController.create({
      message: '✓ Comentario publicado',
      duration: 2000,
      position: 'bottom',
      color: 'dark'
    });
    await toast.present();

    // Aquí puedes agregar la lógica para enviar el comentario al backend
  }

  async submitComment() {
    if (!this.selectedPost || !this.newCommentText || this.newCommentText.trim() === '') {
      return;
    }

    const comment = {
      username: localStorage.getItem('nick') || 'Tú',
      userAvatar: `${this.url_avatars}${localStorage.getItem('image') || 'default.png'}`,
      text: this.newCommentText.trim(),
      timestamp: new Date()
    };

    if (!this.selectedPost.comments) {
      this.selectedPost.comments = [];
    }

    this.selectedPost.comments.unshift(comment);
    this.selectedPost.commentsCount++;
    this.newCommentText = '';

    console.log('💬 Comentario agregado desde modal:', comment);

    // Aquí puedes agregar la lógica para enviar el comentario al backend
  }

  getUserFullName(publication: any): string {
    if (!publication.user) return 'Usuario';
    return `${publication.user.name} ${publication.user.surname}`.trim();
  }

  getUserNick(publication: any): string {
    return publication.user?.nick || 'desconocido';
  }

  getTimeAgo(date: any): string {
    if (!date) return 'Hace un momento';

    const now = new Date();
    const posted = new Date(date);
    const diffMs = now.getTime() - posted.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    const diffWeeks = Math.floor(diffDays / 7);

    if (diffMins < 1) return 'Ahora';
    if (diffMins < 60) return `Hace ${diffMins} min`;
    if (diffHours < 24) return `Hace ${diffHours} h`;
    if (diffDays < 7) return `Hace ${diffDays} d`;
    if (diffWeeks < 4) return `Hace ${diffWeeks} sem`;
    
    return posted.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  }
}