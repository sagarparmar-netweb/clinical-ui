import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ClinicalQueryService } from '../../core/services/clinical-query.service';
import { EnvironmentService } from '../../core/services/environment.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-clinical-query',
  standalone: true,
  imports: [FormsModule],
  template: `
    <main class="container">
      <header>
        <h1>Clinical Query ({{ envService.environment()?.label }})</h1>
        <div class="actions">
          @if (envService.environment()?.requiresAuth) {
            <button (click)="logout()">Logout</button>
          }
          <button (click)="router.navigate(['/'])">Change environment</button>
        </div>
      </header>

      <div class="field">
        <label>
          SIMPL ID
          <input type="text" name="simplId" [(ngModel)]="simplId" />
        </label>
        <label>
          Professional SIMPL ID
          <input type="text" name="professionalSimplId" [(ngModel)]="professionalSimplId" />
        </label>
      </div>

      <textarea
        [(ngModel)]="prompt"
        name="prompt"
        rows="3"
        placeholder="Ask a clinical question..."
      ></textarea>

      <div class="buttons">
        <button
          (click)="send()"
          [disabled]="loading() || !prompt.trim() || !simplId.trim() || !professionalSimplId.trim()"
        >
          {{ loading() ? 'Streaming...' : 'Send' }}
        </button>

        <button (click)="runDebug()" [disabled]="debugLoading() || !prompt.trim()">
          {{ debugLoading() ? 'Running...' : 'Generate Payload' }}
        </button>
        @if (loading()) {
          <button (click)="stop()">Stop</button>
        }
      </div>

      @if (showBody()) {
        <pre class="body-preview">{{ requestBodyJson() }}</pre>
      }

      @if (error()) {
        <p class="error">{{ error() }}</p>
      }

      @if (response()) {
        <section class="response">
          <pre>{{ response() }}</pre>
        </section>
      }

      @if (debugError()) {
        <p class="error">{{ debugError() }}</p>
      }

      @if (debugResponse()) {
        <section class="debug">
          <div class="debug-header">
            <h3>Generated Payload</h3>
            <h5>POST: ai_summary_service_url /api/v1/clinical-data-query</h5>
            <p>This is the payload that will be sent to the above clinical query endpoint.</p>
            <button (click)="copyDebugResponse()">
              {{ debugCopied() ? 'Copied' : 'Copy Payload' }}
            </button>
            <button (click)="sendGeneratedPayload()" [disabled]="payloadLoading()">
              {{ payloadLoading() ? 'Sending...' : 'Send Payload' }}
            </button>
            <button (click)="generateMedgamma()" [disabled]="medgammaLoading()">
              {{ medgammaLoading() ? 'Generating...' : 'Generate MedGamma Payload' }}
            </button>
          </div>

          <h4 class="json-label">Payload</h4>
          <pre class="json-view" [innerHTML]="highlightJson(debugResponse())"></pre>

          @if (payloadError()) {
            <p class="error">{{ payloadError() }}</p>
          }

          @if (payloadResult()) {
            <h4 class="json-label">Payload Response</h4>
            <pre class="json-view" [innerHTML]="highlightJson(payloadResult())"></pre>
          }

          @if (medgammaError()) {
            <p class="error">{{ medgammaError() }}</p>
          }

          @if (medgammaResult()) {
            <h4 class="json-label">MedGamma Payload Response</h4>
            <pre class="json-view" [innerHTML]="highlightJson(medgammaResult())"></pre>
          }
        </section>
      }
    </main>
  `,
  styles: [`
    .container { max-width: 800px; margin: 40px auto; font-family: system-ui, sans-serif; }
    header { display: flex; justify-content: space-between; align-items: center; }
    .actions { display: flex; gap: 8px; }
    .field { display: flex; gap: 12px; margin: 12px 0; }
    .field label { display: flex; flex-direction: column; gap: 4px; flex: 1; }
    input, textarea { padding: 8px; box-sizing: border-box; }
    textarea { width: 100%; }
    .buttons { display: flex; gap: 8px; margin: 12px 0; }
    button { padding: 8px 14px; cursor: pointer; }
    .response {
      min-height: 200px; border: 1px solid #ddd; border-radius: 8px;
      padding: 16px; background: #fafafa;
    }
    pre { white-space: pre-wrap; word-break: break-word; margin: 0; font-family: inherit; }
    .error { color: #c00; }
    .body-preview {
      background: #1e1e1e; color: #d4d4d4; padding: 12px;
      border-radius: 8px; font-size: 13px; overflow-x: auto;
    }
    .json-label { margin: 16px 0 6px; font-size: 14px; color: #555; }
    .json-view {
      background: #1e1e2e; color: #cdd6f4; padding: 16px;
      border-radius: 10px; font-family: Consolas, 'Fira Code', monospace;
      font-size: 13px; line-height: 1.6; margin: 0;
      border: 1px solid #313244;
      max-height: 320px; overflow: auto;
      white-space: pre-wrap; word-break: break-all;
    }
    .json-key { color: #89b4fa; }
    .json-string { color: #a6e3a1; }
    .json-number { color: #fab387; }
    .json-boolean { color: #cba6f7; }
    .json-null { color: #f38ba8; font-style: italic; }
    .debug { margin-top: 20px; }
    .debug-header {
      display: flex; justify-content: space-between; align-items: center;
      flex-wrap: wrap; gap: 8px; margin-bottom: 8px;
    }
    .debug-header h3 { margin: 0; font-size: 16px; }
    .debug-header p, .debug-header h5 { margin: 0; width: 100%; }
  `]
})
export class ClinicalQueryComponent {
  readonly envService = inject(EnvironmentService);
  readonly router = inject(Router);
  private readonly queryService = inject(ClinicalQueryService);
  private readonly authService = inject(AuthService);

  simplId = 'bbfd3443-98a7-4d87-9a79-9f5edc67c6c8';
  professionalSimplId = '70dbb0bf-6d3c-445d-96a1-ac65aed416fb';
  prompt = 'What are the cda details ?';
  readonly response = signal('');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly debugLoading = signal(false);
  readonly debugError = signal<string | null>(null);
  readonly debugResponse = signal('');
  readonly debugCopied = signal(false);

  readonly payloadLoading = signal(false);
  readonly payloadError = signal<string | null>(null);
  readonly payloadResult = signal('');

  readonly medgammaLoading = signal(false);
  readonly medgammaError = signal<string | null>(null);
  readonly medgammaResult = signal('');

  readonly showBody = signal(false);
  readonly copied = signal(false);

  private generatedPayload: unknown = null;
  private abortController: AbortController | null = null;

  requestBodyJson(): string {
    const body = this.queryService.buildRequestBody(
      this.simplId.trim(),
      this.professionalSimplId.trim(),
      this.prompt.trim()
    );
    return JSON.stringify(body, null, 2);
  }

  toggleBody(): void {
    this.showBody.update(value => !value);
  }

  async copyBody(): Promise<void> {
    await navigator.clipboard.writeText(this.requestBodyJson());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1500);
  }

  async runDebug(): Promise<void> {
    this.debugLoading.set(true);
    this.debugError.set(null);
    this.debugResponse.set('');
    this.payloadResult.set('');
    this.payloadError.set(null);
    this.medgammaResult.set('');
    this.medgammaError.set(null);

    try {
      const result = await this.queryService.debugQuery(
        this.simplId.trim(),
        this.professionalSimplId.trim(),
        this.prompt.trim()
      );
      const body = (result as { body?: unknown })?.body ?? result;
      this.generatedPayload = body;
      this.debugResponse.set(JSON.stringify(body, null, 2));
    } catch (err) {
      this.debugError.set((err as Error).message);
    } finally {
      this.debugLoading.set(false);
    }
  }

  async copyDebugResponse(): Promise<void> {
    await navigator.clipboard.writeText(this.debugResponse());
    this.debugCopied.set(true);
    setTimeout(() => this.debugCopied.set(false), 1500);
  }

  async sendGeneratedPayload(): Promise<void> {
    if (!this.generatedPayload) {
      this.payloadError.set('Generate the payload first.');
      return;
    }

    this.payloadLoading.set(true);
    this.payloadError.set(null);
    this.payloadResult.set('');

    try {
      const result = await this.queryService.sendPayload(this.generatedPayload);
      this.payloadResult.set(
        typeof result === 'string' ? result : JSON.stringify(result, null, 2)
      );
    } catch (err) {
      this.payloadError.set((err as Error).message);
    } finally {
      this.payloadLoading.set(false);
    }
  }

  async generateMedgamma(): Promise<void> {
    this.medgammaLoading.set(true);
    this.medgammaError.set(null);
    this.medgammaResult.set('');

    try {
      const payload = this.generatedPayload
        ?? this.queryService.buildRequestBody(
          this.simplId.trim(),
          this.professionalSimplId.trim(),
          this.prompt.trim()
        );
      const result = await this.queryService.generateMedgammaPayload(payload);
      this.medgammaResult.set(
        typeof result === 'string' ? result : JSON.stringify(result, null, 2)
      );
    } catch (err) {
      this.medgammaError.set((err as Error).message);
    } finally {
      this.medgammaLoading.set(false);
    }
  }

  async send(): Promise<void> {
    this.response.set('');
    this.error.set(null);
    this.loading.set(true);
    this.abortController = new AbortController();

    try {
      await this.queryService.stream(
        this.simplId.trim(),
        this.professionalSimplId.trim(),
        this.prompt.trim(),
        chunk => this.response.update(current => current + chunk),
        this.abortController.signal
      );
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        this.error.set((err as Error).message);
      }
    } finally {
      this.loading.set(false);
      this.abortController = null;
    }
  }

  stop(): void {
    this.abortController?.abort();
  }

  logout(): void {
    const env = this.envService.environment();
    if (env) {
      this.authService.logout(env.key);
    }
    this.router.navigate(['/']);
  }

  highlightJson(json: string): string {
    const escaped = json
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    return escaped.replace(
      /("(\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
      match => {
        let cls = 'json-number';
        if (match.startsWith('"')) {
          cls = match.endsWith(':') ? 'json-key' : 'json-string';
        } else if (/true|false/.test(match)) {
          cls = 'json-boolean';
        } else if (/null/.test(match)) {
          cls = 'json-null';
        }
        return `<span class="${cls}">${match}</span>`;
      }
    );
  }
}