import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent } from '@ionic/angular/standalone';
import { Api } from '../../services/api';
import { Router } from '@angular/router';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

@Component({
  selector: 'app-new-post',
  templateUrl: './new-post.page.html',
  styleUrls: ['./new-post.page.scss'],
  standalone: true,
  imports: [IonContent, FormsModule, CommonModule]
})
export class NewPostPage implements OnInit, OnDestroy {

  caption = '';
  file?: File;
  preview?: string;
  currentTime = '';
  private clockInterval: any;

  constructor(private api: Api, private router: Router) {}

  ngOnInit() {
    this.updateClock();
    this.clockInterval = setInterval(() => this.updateClock(), 1000);
  }

  ngOnDestroy() { if (this.clockInterval) clearInterval(this.clockInterval); }

  updateClock() {
    const now = new Date();
    this.currentTime = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;
  }

  onFileChange(ev: any) {
    const f = ev.target.files[0];
    if (f) this.file = f;
    this.preview = URL.createObjectURL(f);
  }

  upload() {
    if (!this.file) return;
    this.api.createPost(this.file, this.caption).subscribe(() => {
      this.router.navigateByUrl('/feed');
    });
  }

  async takePhoto() {
    const photo = await Camera.getPhoto({
      quality: 80,
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Camera
    });

    this.preview = photo.dataUrl || undefined;
    if (photo.dataUrl) {
      this.file = this.dataUrlToFile(photo.dataUrl, 'photo.jpg');
    }
  }

  goBack() {
    this.router.navigateByUrl('/feed');
  }

  private dataUrlToFile(dataUrl: string, filename: string): File {
    const arr = dataUrl.split(',');
    const mime = arr[0].match(/:(.*?);/)![1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);
    return new File([u8arr], filename, { type: mime });
  }
}
