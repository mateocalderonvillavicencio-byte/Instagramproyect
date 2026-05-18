import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonContent } from '@ionic/angular/standalone';
import { NgFor } from '@angular/common';
import { Api } from '../../services/api';
import { Router } from '@angular/router';

@Component({
  selector: 'app-friends',
  templateUrl: './friends.page.html',
  styleUrls: ['./friends.page.scss'],
  standalone: true,
  imports: [IonContent, NgFor, CommonModule]
})
export class FriendsPage implements OnInit, OnDestroy {

  friends: any[] = [];
  pending: any[] = [];
  currentTime = '';
  private clockInterval: any;

  constructor(private api: Api, private router: Router) {}

  ngOnInit() {
    this.load();
    this.updateClock();
    this.clockInterval = setInterval(() => this.updateClock(), 1000);
  }

  ngOnDestroy() { if (this.clockInterval) clearInterval(this.clockInterval); }

  updateClock() {
    const now = new Date();
    this.currentTime = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}`;
  }

  load() {
    this.api.getFriends().subscribe(res => this.friends = res);
    this.api.getPendingFriendRequests().subscribe(res => this.pending = res);
  }

  accept(req: any) {
    this.api.acceptFriendship(req.id).subscribe(_ => this.load());
  }

  goBack() {
    this.router.navigateByUrl('/feed');
  }
}
