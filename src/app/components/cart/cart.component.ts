import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { CartService } from '../../services/cart.service';
import { CatalogService } from '../../services/catalog.service';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, RouterLink, DecimalPipe],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.css'
})
export class CartComponent implements OnInit {
  cartService = inject(CartService);
  catalogService = inject(CatalogService);
  router = inject(Router);

  cart: any = null;

  ngOnInit() {
    this.loadCart();
  }

  loadCart() {
    this.cartService.getCart().subscribe({
      next: (res) => {
        this.cart = res;
        if (this.cart && this.cart.items) {
          this.cart.items.forEach((item: any) => {
            this.catalogService.getProductById(item.productId).subscribe({
              next: (product: any) => {
                item.price = product.price;
                item.name = product.name;
                item.image = product.imageUrl;
                item.categoryName = product.categoryName;
              }
            });
          });
        }
      },
      error: () => { this.cart = null; }
    });
  }

  increaseQty(item: any) {
    item.updating = true;
    this.cartService.updateCartItem(item.id, item.quantity + 1).subscribe({
      next: (res) => { this.refreshCartItems(res); item.updating = false; },
      error: () => { item.updating = false; }
    });
  }

  decreaseQty(item: any) {
    if (item.quantity <= 1) return;
    item.updating = true;
    this.cartService.updateCartItem(item.id, item.quantity - 1).subscribe({
      next: (res) => { this.refreshCartItems(res); item.updating = false; },
      error: () => { item.updating = false; }
    });
  }

  removeItem(item: any) {
    item.updating = true;
    this.cartService.removeCartItem(item.id).subscribe({
      next: (res) => { this.refreshCartItems(res); },
      error: () => { item.updating = false; }
    });
  }

  clearCart() {
    if (!this.cart) return;
    if (confirm('Are you sure you want to clear your cart?')) {
      this.cartService.deleteCart().subscribe({
        next: () => { this.cart = null; },
        error: () => alert('Failed to clear cart')
      });
    }
  }

  private refreshCartItems(newCart: any) {
    // Preserve product details already fetched
    const oldItems: any[] = this.cart?.items || [];
    this.cart = newCart;
    if (this.cart && this.cart.items) {
      this.cart.items.forEach((item: any) => {
        const old = oldItems.find((o: any) => o.id === item.id);
        if (old) {
          item.price = old.price;
          item.name = old.name;
          item.image = old.image;
          item.categoryName = old.categoryName;
        } else {
          this.catalogService.getProductById(item.productId).subscribe({
            next: (product: any) => {
              item.price = product.price;
              item.name = product.name;
              item.image = product.imageUrl;
              item.categoryName = product.categoryName;
            }
          });
        }
      });
    }
  }

  getTotalQuantity(): number {
    if (!this.cart || !this.cart.items) return 0;
    return this.cart.items.reduce((acc: number, item: any) => acc + item.quantity, 0);
  }

  getEstimatedTotal(): number {
    if (!this.cart || !this.cart.items) return 0;
    return this.cart.items.reduce((acc: number, item: any) => acc + ((item.price || 0) * item.quantity), 0);
  }
}
