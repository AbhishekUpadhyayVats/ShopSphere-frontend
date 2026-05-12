import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:8080/gateway/auth';

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<string> {
    const params = new HttpParams()
      .set('email', email)
      .set('password', password);
    
    return this.http.post(`${this.apiUrl}/login`, null, { params, responseType: 'text' }).pipe(
      tap(token => {
        localStorage.setItem('token', token);
        // decode token to get userId and role
        try {
          const payloadBase64 = token.split('.')[1];
          const payload = JSON.parse(atob(payloadBase64));
          
          if (payload.userId) {
             localStorage.setItem('userId', payload.userId);
          } else if (payload.sub) {
             localStorage.setItem('userId', payload.sub); 
          }
          
          if (payload.role) {
             localStorage.setItem('role', payload.role);
          }
        } catch (e) {}
      })
    );
  }

  signup(user: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/signup`, user);
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('role');
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('token');
  }

  getRole(): string | null {
    return localStorage.getItem('role');
  }
}
