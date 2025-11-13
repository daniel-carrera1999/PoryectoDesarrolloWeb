import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { CurrentUserService } from './services/current_user/current-user.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
})
export class AppComponent implements OnInit {
  isLoggedIn = false;
  authMode = 'login'; // Controla si estamos en login o registro
  
  // Datos de login
  email: string = '';
  password: string = '';

  // Datos de registro
  registerData = {
    name: '',
    surname: '',
    nick: '',
    email: '',
    password: '',
    genero: 1,
    nacionalidad: 1,
    descripcion: ''
  };

  constructor(
    private http: HttpClient,
    private router: Router,
    public currentUser: CurrentUserService,
    private alertController: AlertController
  ) {
    this.setCurrentUser();
  }

  ngOnInit() {
    this.isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
  }

  async onLogin() {
    this.http
      .post<any>('http://localhost:4000/api/user/login', {
        email: this.email,
        password: this.password,
      })
      .subscribe(
        async (response) => {
          if (response.status == 'success') {
            localStorage.setItem('isLoggedIn', 'true');
            localStorage.setItem('id', response.user.id);
            localStorage.setItem('name', response.user.name);
            localStorage.setItem('nick', response.user.nick);
            localStorage.setItem('email', response.user.email);
            localStorage.setItem('descripcion', response.user.descripcion);
            localStorage.setItem('token', response.token);

            this.setCurrentUser();
            this.isLoggedIn = true;
            this.router.navigate(['/tabs/tab1']);

            await this.showAlert('Inicio de sesión exitoso', 'Bienvenido a la aplicación');
          } else {
            await this.showAlert('Error de inicio de sesión', 'Verifique sus credenciales');
          }
        },
        async (error) => {
          console.error('Error en el inicio de sesión:', error);
          await this.showAlert('Error', 'Error al intentar iniciar sesión');
        }
      );
  }

  // 🆕 Método para registrar nuevo usuario
  async onRegister() {
    // Validación básica
    if (!this.registerData.name || !this.registerData.surname || 
        !this.registerData.nick || !this.registerData.email || 
        !this.registerData.password) {
      await this.showAlert('Campos incompletos', 'Por favor complete todos los campos obligatorios');
      return;
    }

    this.http
      .post<any>('http://localhost:4000/api/user/register', this.registerData)
      .subscribe(
        async (response) => {
          if (response.status == 'success') {
            await this.showAlert(
              'Registro exitoso', 
              'Tu cuenta ha sido creada. Ahora puedes iniciar sesión'
            );
            
            // Cambiar a modo login y prellenar el email
            this.authMode = 'login';
            this.email = this.registerData.email;
            
            // Limpiar datos de registro
            this.registerData = {
              name: '',
              surname: '',
              nick: '',
              email: '',
              password: '',
              genero: 1,
              nacionalidad: 1,
              descripcion: ''
            };
          } else {
            await this.showAlert(
              'Error en el registro', 
              response.message || 'No se pudo completar el registro'
            );
          }
        },
        async (error) => {
          console.error('Error en el registro:', error);
          let errorMessage = 'Error al intentar registrar';
          
          if (error.error && error.error.message) {
            errorMessage = error.error.message;
          }
          
          await this.showAlert('Error', errorMessage);
        }
      );
  }

  onLogout() {
    localStorage.clear();
    this.isLoggedIn = false;
    this.email = '';
    this.password = '';

    this.currentUser.current_user = {
      id: null,
      name: null,
      nick: null,
      email: null,
    };

    window.location.reload();
  }

  setCurrentUser() {
    this.currentUser.current_user = {
      id: localStorage.getItem('id'),
      name: localStorage.getItem('name'),
      nick: localStorage.getItem('nick'),
      email: localStorage.getItem('email'),
      descripcion: localStorage.getItem('descripcion'),
      token: localStorage.getItem('token')
    };
  }

  async showAlert(header: string, message: string) {
    const alert = await this.alertController.create({
      header,
      message,
      buttons: ['OK'],
    });

    await alert.present();
  }
}