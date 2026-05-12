import { Component, inject } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, CommonModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent {
  authService = inject(AuthService);
  cartService = inject(CartService);
  router = inject(Router);
  cartCount = 0;

  ngOnInit() {
    if (this.authService.isLoggedIn()) {
      // Subscribe to the behavior subject
      this.cartService.cartCount.subscribe(count => {
        this.cartCount = count;
      });
      // Trigger initial fetch
      this.cartService.getCart().subscribe();
    }
  }

  logout() {
    this.authService.logout();
    this.cartService.cartCount.next(0);
    this.router.navigate(['/']);
  }
}
