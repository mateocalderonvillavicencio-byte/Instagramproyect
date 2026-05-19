import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Auth } from './auth';
import { environment } from '../../environments/environment';


@Injectable({
  providedIn: 'root',
})
export class Api {

  private apiUrl = `${environment.apiUrl}/`;

  constructor(private http: HttpClient, private auth: Auth) {}

  private authHeaders() {
    const token = this.auth.getToken();
    let headers = new HttpHeaders();
    if (token) headers = headers.set('Authorization', `Bearer ${token}`);
    return { headers };
  }

  getFeed() {
    return this.http.get<any>(this.apiUrl + 'posts', this.authHeaders());
  }

  getFriends() {
    return this.http.get<any>(this.apiUrl + 'friends', this.authHeaders());
  }

  likePost(id: number) {
    return this.http.post(this.apiUrl + `posts/${id}/like`, {}, this.authHeaders());
  }

  createPost(file: File, caption: string) {
    const fd = new FormData();
    fd.append('image', file);
    fd.append('caption', caption);
    return this.http.post(this.apiUrl + 'posts', fd, this.authHeaders());
  }

  commentPost(postId: number, content: string) {
    return this.http.post(
      this.apiUrl + `posts/${postId}/comments`,
      { content },
      this.authHeaders()
    );
  }

  getComments(postId: number) {
    return this.http.get<any[]>(
      this.apiUrl + `posts/${postId}/comments`,
      this.authHeaders()
    );
  }

  sendFriendRequest(userId: number) {
    return this.http.post(this.apiUrl + `users/${userId}/friend`, {}, this.authHeaders());
  }

  getPendingFriendRequests() {
    return this.http.get<any>(this.apiUrl + `friendships/pending`, this.authHeaders());
  }

  acceptFriendship(friendshipId: number) {
    return this.http.post(this.apiUrl + `friendships/${friendshipId}/accept`, {}, this.authHeaders());
  }

  /** Search user by username to allow sending friend request by name */
  searchUserByUsername(username: string) {
    return this.http.get<any>(
      this.apiUrl + `users/search?username=${encodeURIComponent(username)}`,
      this.authHeaders()
    );
  }

  getUserProfile(userId: number) {
    return this.http.get<any>(this.apiUrl + `users/${userId}`, this.authHeaders());
  }

  getUserPosts(userId: number) {
    return this.http.get<any>(this.apiUrl + `users/${userId}/posts`, this.authHeaders());
  }

  getProfile() {
    return this.http.get<any>(this.apiUrl + 'profile/me', this.authHeaders());
  }

  deletePost(id: number) {
    return this.http.delete(this.apiUrl + `posts/${id}`, this.authHeaders());
  }

  createStory(file: File) {
    const fd = new FormData();
    fd.append('image', file);
    return this.http.post(this.apiUrl + 'stories', fd, this.authHeaders());
  }

  updateAvatar(file: File) {
    const fd = new FormData();
    fd.append('avatar', file);
    return this.http.post(this.apiUrl + 'profile/avatar', fd, this.authHeaders());
  }
}
