import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent } from '@ionic/angular/standalone';
import { Auth } from '../../services/auth';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [IonContent, FormsModule, CommonModule]
})
export class LoginPage implements OnInit, OnDestroy {

  email = ''; password = ''; name = ''; username = ''; isRegister = false; error = '';
  currentTime = '';
  private clockInterval: any;

  constructor(private auth: Auth, private router: Router) {}

  ngOnInit() {
    this.updateClock();
    this.clockInterval = setInterval(() => this.updateClock(), 1000);
  }

  ngOnDestroy() { if (this.clockInterval) clearInterval(this.clockInterval); }

  updateClock() {
    const now = new Date();
    this.currentTime = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;
  }

  submit() {
    this.error = '';
    if (this.isRegister) {
      this.auth.register({
        name: this.name,
        email: this.email,
        password: this.password,
        username: this.username
      }).subscribe({
        next: res => { this.auth.setToken(res.token); this.router.navigateByUrl('/feed'); },
        error: _ => this.error = 'No se pudo registrar'
      });
    } else {
      this.auth.login(this.email, this.password).subscribe({
        next: res => { this.auth.setToken(res.token); this.router.navigateByUrl('/feed'); },
        error: _ => this.error = 'Credenciales inválidas'
      });
    }
  }
}
