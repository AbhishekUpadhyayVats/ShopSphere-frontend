import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private apiUrl = 'http://localhost:8080/gateway/order/cart';
  public cartCount = new BehaviorSubject<number>(0);

  constructor(private http: HttpClient) {}

  getCart(): Observable<any> {
    return this.http.get<any>(this.apiUrl).pipe(
      tap((res) => {
        if (res && res.items) {
          const count = res.items.reduce((sum: number, item: any) => sum + item.quantity, 0);
          this.cartCount.next(count);
        } else {
          this.cartCount.next(0);
        }
      })
    );
  }

  addToCart(productId: number, quantity: number): Observable<any> {
    return this.http.post<any>(this.apiUrl, { productId, quantity }).pipe(
      tap((res) => {
        if (res && res.items) {
          const count = res.items.reduce((sum: number, item: any) => sum + item.quantity, 0);
          this.cartCount.next(count);
        }
      })
    );
  }

  updateCartItem(itemId: number, quantity: number): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/item/${itemId}`, null, {
      params: { quantity: quantity.toString() }
    }).pipe(
      tap((res) => {
        if (res && res.items) {
          const count = res.items.reduce((sum: number, item: any) => sum + item.quantity, 0);
          this.cartCount.next(count);
        }
      })
    );
  }

  removeCartItem(itemId: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/item/${itemId}`).pipe(
      tap((res) => {
        if (res && res.items) {
          const count = res.items.reduce((sum: number, item: any) => sum + item.quantity, 0);
          this.cartCount.next(count);
        }
      })
    );
  }

  deleteCart(cartId?: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}`, { responseType: 'text' }).pipe(
      tap(() => this.cartCount.next(0))
    );
  }

  clearCount() {
    this.cartCount.next(0);
  }
}
