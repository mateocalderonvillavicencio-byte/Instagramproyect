import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, AlertController } from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { Api } from '../../services/api';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: true,
  imports: [IonContent, FormsModule, CommonModule]
})
export class ProfilePage implements OnInit, OnDestroy {

  profile: any = null;
  posts: any[] = [];
  base = 'http://127.0.0.1:8000/storage/';
  activeTab = 'grid';
  currentTime = '';
  private clockInterval: any;

  constructor(
    private api: Api, 
    private router: Router,
    private alertCtrl: AlertController
  ) {}

  ngOnInit() {
    this.loadProfile();
    this.updateClock();
    this.clockInterval = setInterval(() => this.updateClock(), 1000);
  }

  ngOnDestroy() { if (this.clockInterval) clearInterval(this.clockInterval); }

  updateClock() {
    const now = new Date();
    this.currentTime = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;
  }

  loadProfile() {
    this.api.getProfile().subscribe(res => {
      this.profile = res;
      this.posts = res.posts ?? [];
    });
  }

  async openPost(p: any) {
    const alert = await this.alertCtrl.create({
      header: 'Opciones de publicación',
      buttons: [
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => this.confirmDelete(p.id)
        },
        {
          text: 'Cancelar',
          role: 'cancel'
        }
      ]
    });
    await alert.present();
  }

  async confirmDelete(id: number) {
    this.api.deletePost(id).subscribe({
      next: () => {
        this.posts = this.posts.filter(p => p.id !== id);
        if (this.profile) this.profile.posts_count--;
      },
      error: (err) => console.error('Error al eliminar:', err)
    });
  }

  goFeed() { this.router.navigateByUrl('/feed'); }
  goNewPost() { this.router.navigateByUrl('/new-post'); }
  goFriends() { this.router.navigateByUrl('/friends'); }
}
