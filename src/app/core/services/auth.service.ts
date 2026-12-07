import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { ENVIRONMENTS, LOGIN_PATH } from '../config/environments';
import { EnvironmentKey, LoginResponse } from '../models/environment.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  login(envKey: EnvironmentKey, email: string, password: string): Observable<string> {
    const env = ENVIRONMENTS[envKey];
    if (!env.authBase) {
      throw new Error(`Environment ${envKey} does not support login`);
    }

    return this.http
      .post<LoginResponse>(
        `${env.authBase}${LOGIN_PATH}`,
        { email, password },
        { headers: { 'Content-Type': 'application/json' } }
      )
      .pipe(
        map(response => {
          const token = response.body.id_token;
          sessionStorage.setItem(this.tokenKey(envKey), token);
          return token;
        })
      );
  }

  getToken(envKey: EnvironmentKey): string | null {
    return sessionStorage.getItem(this.tokenKey(envKey));
  }

  hasToken(envKey: EnvironmentKey): boolean {
    return !!this.getToken(envKey);
  }

  logout(envKey: EnvironmentKey): void {
    sessionStorage.removeItem(this.tokenKey(envKey));
  }

  private tokenKey(envKey: EnvironmentKey): string {
    return `GB_ID_TOKEN_${envKey.toUpperCase()}`;
  }
}