import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private adminUrl = 'http://localhost:8080/gateway/admin';
  private authUrl = 'http://localhost:8080/gateway/auth';

  constructor(private http: HttpClient) {}

  getDashboard(): Observable<any> {
    return this.http.get<any>(`${this.adminUrl}/dashboard`);
  }

  getAllOrders(): Observable<any[]> {
    // Use order-service directly to bypass any admin-service caching
    return this.http.get<any[]>('http://localhost:8080/gateway/order/order/all');
  }

  updateOrderStatus(orderId: number, status: string): Observable<any> {
    return this.http.put<any>(`${this.adminUrl}/order/status/${orderId}`, null, {
      params: { status }
    });
  }

  getReports(): Observable<any> {
    return this.http.get<any>(`${this.adminUrl}/reports`);
  }

  getAllUsers(): Observable<any[]> {
    return this.http.get<any[]>(`${this.authUrl}/allUsers`);
  }
}
