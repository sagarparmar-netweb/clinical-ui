import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { EnvironmentService } from '../../core/services/environment.service';
import { AuthService } from '../../core/services/auth.service';
import { EnvironmentKey } from '../../core/models/environment.model';

@Component({
  selector: 'app-home',
  standalone: true,
  template: `
    <main class="container">
      <h1>Select Environment</h1>
      <div class="env-grid">
        @for (env of envService.environments; track env.key) {
          <button class="env-card" (click)="choose(env.key)">
            <strong>{{ env.label }}</strong>
            <span>{{ env.requiresAuth ? 'Login required' : 'No token needed' }}</span>
          </button>
        }
      </div>
    </main>
  `,
  styles: [`
    .container { max-width: 640px; margin: 60px auto; font-family: system-ui, sans-serif; }
    .env-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .env-card {
      display: flex; flex-direction: column; gap: 6px; padding: 20px;
      border: 1px solid #ccc; border-radius: 8px; background: #fff; cursor: pointer;
    }
    .env-card:hover { border-color: #3366ff; }
  `]
})
export class HomeComponent {
  readonly envService = inject(EnvironmentService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  choose(key: EnvironmentKey): void {
    this.envService.select(key);

    const env = this.envService.environment();
    if (env?.requiresAuth && !this.authService.hasToken(key)) {
      this.router.navigate(['/login']);
    } else {
      this.router.navigate(['/query']);
    }
  }
}