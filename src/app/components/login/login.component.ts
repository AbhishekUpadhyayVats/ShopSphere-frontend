import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  authService = inject(AuthService);
  router = inject(Router);

  email = '';
  password = '';
  loading = false;
  errorMsg = '';

  onSubmit() {
    if(!this.email || !this.password) return;
    this.loading = true;
    this.errorMsg = '';

    this.authService.login(this.email, this.password).subscribe({
      next: (res) => {
        const role = this.authService.getRole();
        const route = role === 'ADMIN' ? '/admin' : '/';
        
        this.router.navigate([route]).then(() => {
           window.location.reload(); 
        });
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = 'Invalid credentials. Please try again.';
      }
    });
  }
}
