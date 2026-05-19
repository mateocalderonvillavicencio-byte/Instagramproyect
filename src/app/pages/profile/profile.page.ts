import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, AlertController } from '@ionic/angular/standalone';
import { Router, ActivatedRoute } from '@angular/router';
import { Api } from '../../services/api';
import { environment } from '../../../environments/environment';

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
  base = `${environment.storageUrl}/`;
  activeTab = 'grid';
  currentTime = '';
  private clockInterval: any;
  private avatarFileInput: any;

  constructor(
    private api: Api,
    private router: Router,
    private route: ActivatedRoute,
    private alertCtrl: AlertController
  ) {}

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      const identifier = params.get('identifier');
      if (identifier) {
        this.loadUserProfile(identifier);
      } else {
        this.loadProfile();
      }
    });

    this.updateClock();
    this.clockInterval = setInterval(() => this.updateClock(), 1000);
  }

  ngOnDestroy() {
    if (this.clockInterval) clearInterval(this.clockInterval);
  }

  updateClock() {
    const now = new Date();
    this.currentTime = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;
  }

  loadProfile() {
    this.api.getProfile().subscribe(res => {
      this.profile = res;
      this.posts = res.posts ?? [];
      this.normalizeCounts();
    });
  }

  loadUserProfile(identifier: string) {
    this.posts = [];
    const decoded = decodeURIComponent(identifier);

    if (/^[0-9]+$/.test(decoded)) {
      this.loadUserById(Number(decoded));
    } else {
      this.loadUserByUsername(decoded);
    }
  }

  private loadUserByUsername(username: string) {
    this.api.searchUserByUsername(username).subscribe({
      next: data => {
        const user = Array.isArray(data) ? data[0] : data;
        if (!user) {
          this.loadProfileFallback({ username });
          return;
        }

        this.profile = this.normalizeUserProfile(user);
        this.loadUserPosts(user.id || this.profile.id);
      },
      error: () => this.loadProfileFallback({ username })
    });
  }

  private loadUserById(userId: number) {
    this.api.getUserProfile(userId).subscribe({
      next: user => {
        this.profile = this.normalizeUserProfile(user);
        this.loadUserPosts(user.id || userId);
      },
      error: () => this.loadProfileFallback({ id: userId })
    });
  }

  private normalizeUserProfile(user: any) {
    const profile = user.profile ? { ...user.profile } : { ...user };
    if (!profile.username && user.username) {
      profile.username = user.username;
    }
    if (!profile.name && user.name) {
      profile.name = user.name;
    }
    if (!profile.id && user.id) {
      profile.id = user.id;
    }
    return profile;
  }

  private loadUserPosts(userId: number) {
    this.api.getUserPosts(userId).subscribe({
      next: res => {
        const posts = res.data ?? res;
        this.posts = Array.isArray(posts) ? posts : [];
        this.normalizeCounts();
      },
      error: () => this.loadPostsFallbackByUserId(userId)
    });
  }

  private loadProfileFallback(query: { username?: string; id?: number }) {
    this.api.getFeed().subscribe({
      next: res => {
        const all = res.data ?? res;
        const posts = Array.isArray(all) ? all.filter((p: any) => {
          if (query.id != null) {
            return p.user?.id === query.id;
          }
          const username = query.username?.toLowerCase();
          const userUsername = (p.user?.profile?.username || p.user?.username || p.user?.name || '').toLowerCase();
          return userUsername === username;
        }) : [];

        this.posts = posts;
        if (posts.length > 0) {
          this.profile = this.normalizeUserProfile(posts[0].user);
          this.normalizeCounts();
        }
      },
      error: err => {
        console.error('No se pudo cargar el perfil de usuario.', err);
      }
    });
  }

  private loadPostsFallbackByUserId(userId: number) {
    this.api.getFeed().subscribe({
      next: res => {
        const all = res.data ?? res;
        this.posts = Array.isArray(all) ? all.filter((p: any) => p.user?.id === userId) : [];
        if (this.posts.length > 0) {
          this.profile = this.normalizeUserProfile(this.posts[0].user);
          this.normalizeCounts();
        }
      },
      error: err => console.error('No se pudo cargar publicaciones de usuario.', err)
    });
  }

  private normalizeCounts() {
    if (!this.profile) {
      return;
    }
    this.profile.posts_count = this.profile.posts_count ?? this.posts.length;
    this.profile.followers_count = this.profile.followers_count ?? 0;
    this.profile.following_count = this.profile.following_count ?? 0;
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

  uploadAvatar() {
    const isOwnProfile = !this.route.snapshot.paramMap.get('identifier');
    if (!isOwnProfile) return;

    if (!this.avatarFileInput) {
      this.avatarFileInput = document.createElement('input');
      this.avatarFileInput.type = 'file';
      this.avatarFileInput.accept = 'image/*';
      this.avatarFileInput.addEventListener('change', (e: any) => this.onAvatarSelected(e));
    }
    this.avatarFileInput.click();
  }

  onAvatarSelected(event: any) {
    const file = event.target.files?.[0];
    if (!file) return;

    this.api.updateAvatar(file).subscribe({
      next: (res: any) => {
        if (this.profile && res.avatar) {
          this.profile.avatar = res.avatar;
        }
      },
      error: (err) => console.error('Error al subir avatar:', err)
    });
  }
}
