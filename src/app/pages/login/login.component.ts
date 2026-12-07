import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EnvironmentService } from '../../core/services/environment.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  template: `
    <main class="container">
      <h1>Sign in to {{ envService.environment()?.label }}</h1>

      <form (ngSubmit)="submit()">
        <label>
          Email
          <input type="email" name="email" [(ngModel)]="email" required />
        </label>

        <label>
          Password
          <input type="password" name="password" [(ngModel)]="password" required />
        </label>

        <button type="submit" [disabled]="loading()">
          {{ loading() ? 'Signing in...' : 'Sign in' }}
        </button>

        @if (error()) {
          <p class="error">{{ error() }}</p>
        }
      </form>

      <button class="back" (click)="router.navigate(['/'])">Change environment</button>
    </main>
  `,
  styles: [`
    .container { max-width: 360px; margin: 60px auto; font-family: system-ui, sans-serif; }
    form { display: flex; flex-direction: column; gap: 12px; }
    label { display: flex; flex-direction: column; gap: 4px; }
    input { padding: 8px; }
    button { padding: 10px; cursor: pointer; }
    .error { color: #c00; }
    .back { margin-top: 16px; background: none; border: none; color: #3366ff; }
  `]
})
export class LoginComponent {
  readonly envService = inject(EnvironmentService);
  readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  email = '';
  password = '';
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  submit(): void {
    const env = this.envService.environment();
    if (!env || !env.requiresAuth) {
      this.router.navigate(['/']);
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.authService.login(env.key, this.email, this.password).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/query']);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Login failed. Check your credentials.');
      }
    });
  }
}