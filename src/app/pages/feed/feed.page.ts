import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, AlertController } from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { Api } from '../../services/api';
import { Auth } from '../../services/auth';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-feed',
  templateUrl: './feed.page.html',
  styleUrls: ['./feed.page.scss'],
  standalone: true,
  imports: [IonContent, FormsModule, CommonModule]
})
export class FeedPage implements OnInit, OnDestroy {

  posts: any[] = [];
  stories: any[] = [];
  base = `${environment.storageUrl}/`;

  selectedPost: any = null;
  newComment = '';
  comments: any[] = [];
  showComments = false;
  friendUsername: string = '';
  currentTime: string = '';
  currentUser: any = null;
  private clockInterval: any;
  storyFileInput: any;

  constructor(
    private api: Api,
    private router: Router,
    private auth: Auth,
    private alertCtrl: AlertController
  ) {}

  ngOnInit() {
    this.load();
    this.updateClock();
    this.clockInterval = setInterval(() => this.updateClock(), 1000);
  }

  ngOnDestroy() {
    if (this.clockInterval) clearInterval(this.clockInterval);
  }

  updateClock() {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes().toString().padStart(2, '0');
    this.currentTime = `${h}:${m}`;
  }

  load() {
    this.api.getProfile().subscribe(res => this.currentUser = res);
    this.api.getFeed().subscribe(res => {
      const raw = res.data ?? res;
      const seen = new Set();
      this.posts = raw.filter((p: any) => {
        if (seen.has(p.id)) return false;
        seen.add(p.id);
        return true;
      });
    });
    this.api.getFriends().subscribe(res => this.stories = res.data ?? res);
  }

  async openPostOptions(p: any) {
    if (!this.currentUser || p.user_id !== this.currentUser.id) return;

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

  confirmDelete(id: number) {
    this.api.deletePost(id).subscribe(() => this.load());
  }

  like(p: any) {
    p.liked = !p.liked;
    if (p.liked) {
      p.likes = p.likes || [];
      p.likes.push({ id: Date.now() });
    } else if (p.likes) {
      p.likes.pop();
    }
    this.api.likePost(p.id).subscribe({
      error: () => {
        p.liked = !p.liked;
        if (p.likes) p.likes.pop();
      }
    });
  }

  goNewPost() { this.router.navigateByUrl('/new-post'); }
  goFriends() { this.router.navigateByUrl('/friends'); }
  goProfile() { this.router.navigateByUrl('/profile'); }

  imgUrl(p: any) {
    // Use the full URL returned by the backend if available
    if (p.image_url) return p.image_url;
    // Fallback: build URL from path
    if (p.image) return this.base + p.image;
    return 'https://placehold.co/600x600/111/444?text=Sin+imagen';
  }

  openComments(p: any) {
    this.selectedPost = p;
    this.showComments = true;
    this.api.getComments(p.id).subscribe(res => this.comments = res);
  }

  sendComment() {
    if (!this.selectedPost || !this.newComment.trim()) return;
    this.api.commentPost(this.selectedPost.id, this.newComment).subscribe(res => {
      this.comments.unshift(res);
      this.newComment = '';
    });
  }

  addFriend() {
    const username = this.friendUsername.trim();
    if (!username) return;
    // Search by username, then send request
    this.api.searchUserByUsername(username).subscribe({
      next: (user: any) => {
        if (user && user.id) {
          this.api.sendFriendRequest(user.id).subscribe(_ => {
            this.friendUsername = '';
          });
        }
      },
      error: () => {
        // fallback: try direct if api not available
        this.friendUsername = '';
      }
    });
  }

  closeComments() {
    this.showComments = false;
    this.selectedPost = null;
    this.comments = [];
    this.newComment = '';
  }

  logout() {
    this.auth.logoutRemote()?.subscribe({
      next: () => {
        this.auth.logout();
        this.router.navigateByUrl('/login', { replaceUrl: true });
      },
      error: () => {
        this.auth.logout();
        this.router.navigateByUrl('/login', { replaceUrl: true });
      }
    });
  }

  openUserProfile(user: any) {
    if (!user) {
      return;
    }

    const username = user.profile?.username || user.username || user.name;
    const identifier = username ? encodeURIComponent(username) : user.id;
    if (!identifier) {
      return;
    }

    this.router.navigateByUrl(`/profile/${identifier}`);
  }

  uploadStory() {
    if (!this.storyFileInput) {
      this.storyFileInput = document.createElement('input');
      this.storyFileInput.type = 'file';
      this.storyFileInput.accept = 'image/*';
      this.storyFileInput.addEventListener('change', (e: any) => this.onStorySelected(e));
    }
    this.storyFileInput.click();
  }

  onStorySelected(event: any) {
    const file = event.target.files?.[0];
    if (!file) return;

    this.api.createStory(file).subscribe({
      next: (res: any) => {
        const newStory = res.user || this.currentUser;
        if (newStory) {
          this.stories.unshift(newStory);
        }
      },
      error: (err) => console.error('Error al subir historia:', err)
    });
  }
}
