import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CatalogService {
  private productUrl = 'http://localhost:8080/gateway/catalog/product';
  private categoryUrl = 'http://localhost:8080/gateway/catalog/category';

  // Keep old apiUrl for backward compat
  private apiUrl = this.productUrl;

  constructor(private http: HttpClient) {}

  getAllProducts(keyword: string = '', page: number = 0, size: number = 20): Observable<any> {
    const params = new HttpParams()
      .set('keyword', keyword)
      .set('page', page)
      .set('size', size);
    return this.http.get<any>(this.productUrl, { params });
  }

  getProductById(id: number): Observable<any> {
    return this.http.get<any>(`${this.productUrl}/gettingProduct/${id}`);
  }

  // Admin - Products
  addProduct(product: any): Observable<any> {
    return this.http.post<any>(`${this.productUrl}/add`, product);
  }

  updateProduct(id: number, product: any): Observable<any> {
    return this.http.put<any>(`${this.productUrl}/${id}`, product);
  }

  deleteProduct(id: number): Observable<any> {
    return this.http.delete(`${this.productUrl}/deletingProduct/${id}`, { responseType: 'text' });
  }

  increaseStock(productId: number, quantity: number): Observable<any> {
    return this.http.put(`${this.productUrl}/increaseStock/${productId}`, null, {
      params: { quantity: quantity.toString() },
      responseType: 'text'
    });
  }

  // Admin - Categories
  getAllCategories(): Observable<any[]> {
    // fetch up to 200 categories so the dropdown is always fully populated
    const params = new HttpParams().set('page', '0').set('size', '200');
    return this.http.get<any[]>(this.categoryUrl, { params });
  }

  getCategoryById(id: number): Observable<any> {
    return this.http.get<any>(`${this.categoryUrl}/${id}`);
  }

  addCategory(category: any): Observable<any> {
    return this.http.post<any>(this.categoryUrl, category);
  }

  updateCategory(id: number, category: any): Observable<any> {
    return this.http.put<any>(`${this.categoryUrl}/${id}`, category);
  }

  deleteCategory(id: number): Observable<any> {
    return this.http.delete(`${this.categoryUrl}/${id}`, { responseType: 'text' });
  }
}
