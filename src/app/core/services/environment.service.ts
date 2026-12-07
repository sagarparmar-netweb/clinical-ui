import { Injectable, signal, computed } from '@angular/core';
import { ENVIRONMENTS } from '../config/environments';
import { AppEnvironment, EnvironmentKey } from '../models/environment.model';

const STORAGE_KEY = 'SELECTED_ENV';

@Injectable({ providedIn: 'root' })
export class EnvironmentService {
  private readonly selectedKey = signal<EnvironmentKey | null>(
    (localStorage.getItem(STORAGE_KEY) as EnvironmentKey | null) ?? null
  );

  readonly environment = computed<AppEnvironment | null>(() => {
    const key = this.selectedKey();
    return key ? ENVIRONMENTS[key] : null;
  });

  readonly environments = Object.values(ENVIRONMENTS);

  select(key: EnvironmentKey): void {
    localStorage.setItem(STORAGE_KEY, key);
    this.selectedKey.set(key);
  }
}