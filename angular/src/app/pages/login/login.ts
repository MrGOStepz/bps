import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);

  username = signal('');
  password = signal('');
  error = signal<string | null>(null);
  loading = signal(false);

  submit(): void {
    if (!this.username().trim() || !this.password()) {
      return;
    }
    this.error.set(null);
    this.loading.set(true);
    this.auth.login(this.username().trim(), this.password()).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.success && res.token) {
          this.router.navigate(['/dashboard']);
        } else {
          this.error.set('Invalid username or password');
        }
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Invalid username or password');
      }
    });
  }

  guestLogin(): void {
    this.error.set(null);
    this.loading.set(true);
    this.auth.guestLogin().subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.success && res.token) {
          this.router.navigate(['/dashboard']);
        } else {
          this.error.set('Guest login failed');
        }
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Unable to start a guest session. Please try again.');
      }
    });
  }
}
