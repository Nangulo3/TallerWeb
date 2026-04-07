import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { mergeMap, map, catchError } from 'rxjs/operators';
import { of, forkJoin } from 'rxjs';
import { User } from './models/user';
import { Post } from './models/post';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  title = 'Red Social';

  usernameInput: string = '';

  // Data for children
  user: User | null = null;
  posts: Post[] = [];

  // States
  errorMessage: string = '';
  isLoading: boolean = false;

  constructor(private http: HttpClient) { }

  buscarUsuario() {
    if (!this.usernameInput || this.usernameInput.trim() === '') {
      this.errorMessage = 'Por favor ingresa un nombre de usuario válido.';
      this.user = null;
      this.posts = [];
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.user = null;
    this.posts = [];

    // Query 1: Obtener usuario por username
    this.http.get<any>(`https://dummyjson.com/users/filter?key=username&value=${this.usernameInput}`)
      .pipe(
        mergeMap(userRes => {
          if (userRes.users && userRes.users.length > 0) {
            this.user = userRes.users[0];
            // Query 2: Obtener posts del usuario (RETORNA UN SEGUNDO OBSERVABLE)
            return this.http.get<any>(`https://dummyjson.com/posts/user/${this.user?.id}`);
          } else {
            this.errorMessage = 'El usuario no existe.';
            return of(null);
          }
        }),
        mergeMap(postsRes => {
          if (postsRes && postsRes.posts && postsRes.posts.length > 0) {
            const userPosts: Post[] = postsRes.posts;

            // Query 3: Obtener comentarios de ALGUNOS O TODOS los posts usando forkJoin
            const commentObservables = userPosts.map(post =>
              this.http.get<any>(`https://dummyjson.com/comments/post/${post.id}`).pipe(
                map(commentsRes => {
                  post.comments = commentsRes.comments;
                  return post;
                })
              )
            );

            return forkJoin(commentObservables);
          } else {
            return of([]);
          }
        }),
        catchError(err => {
          console.error(err);
          this.errorMessage = 'Hubo un error al conectar con el servidor.';
          return of([]);
        })
      )
      .subscribe({
        next: (postsWithComments) => {
          if (postsWithComments && postsWithComments.length > 0) {
            this.posts = postsWithComments;
          }
          this.isLoading = false;
        },
        error: (err) => {
          console.error(err);
          this.isLoading = false;
        }
      });
  }
}
