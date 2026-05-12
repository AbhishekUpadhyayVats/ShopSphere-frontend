import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { CatalogService } from '../../services/catalog.service';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.css'
})
export class ProductDetailComponent implements OnInit {
  route = inject(ActivatedRoute);
  router = inject(Router);
  catalogService = inject(CatalogService);
  cartService = inject(CartService);
  authService = inject(AuthService);

  product: any;
  adding = false;

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if(id) {
      this.catalogService.getProductById(+id).subscribe({
        next: (res) => this.product = res,
        error: (err) => console.error(err)
      });
    }
  }

  addToCart() {
    if (!this.authService.isLoggedIn()) {
      alert('Please login to add items to cart.');
      this.router.navigate(['/login']);
      return;
    }
    this.adding = true;
    this.cartService.addToCart(this.product.id, 1).subscribe({
      next: (res) => {
        this.adding = false;
        alert('Item added to cart!');
        window.location.reload(); // Quick way to update cart count in navbar
      },
      error: (err) => {
        this.adding = false;
        alert('Failed to add item to cart.');
      }
    });
  }

  buyNow() {
    this.addToCart();
    setTimeout(() => {
       this.router.navigate(['/cart']);
    }, 500);
  }
}
