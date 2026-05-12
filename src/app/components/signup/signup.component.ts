import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './signup.component.html',
  styleUrl: './signup.component.css'
})
export class SignupComponent {
  authService = inject(AuthService);
  router = inject(Router);

  user = {
    name: '',
    email: '',
    password: '',
    role: 'CUSTOMER'
  };

  loading = false;
  errorMsg = '';

  onSubmit() {
    if (!this.user.name || !this.user.email || !this.user.password) return;
    this.loading = true;
    this.errorMsg = '';

    this.authService.signup(this.user).subscribe({
      next: (res) => {
        alert('Account created successfully! Please login.');
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = 'Failed to create account. Email might be in use.';
      }
    });
  }
}
