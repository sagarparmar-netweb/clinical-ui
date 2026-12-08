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
      <header class="page-header">
        <h1>Clinical Query ({{ envService.environment()?.label }})</h1>
        <div class="actions">
          @if (envService.environment()?.requiresAuth) {
            <button (click)="logout()">Logout</button>
          }
          <button (click)="router.navigate(['/'])">Change environment</button>
        </div>
      </header>

      <section class="card inputs">
        <div class="field-row">
          <label>
            SIMPL ID
            <input type="text" name="simplId" [(ngModel)]="simplId" />
          </label>
          <label>
            Professional SIMPL ID
            <input type="text" name="professionalSimplId" [(ngModel)]="professionalSimplId" />
          </label>
        </div>

        <label class="block-label">
          Prompt
          <textarea
            [(ngModel)]="prompt"
            name="prompt"
            rows="3"
            placeholder="Ask a clinical question..."
          ></textarea>
        </label>
      </section>

      <div class="panels">
        <!-- 1. AI Summary Service Payload -->
        <section class="panel">
          <div class="panel-header">
            <h3>AI Summary Payload</h3>
            <div class="buttons">
              <button
                class="primary"
                (click)="runDebug()"
                [disabled]="!canGenerateAiSummary()"
              >
                {{ debugLoading() ? 'Generating...' : 'Generate AI Summary Payload' }}
              </button>
              <button (click)="copyDebugResponse()" [disabled]="!debugResponse()">
                {{ debugCopied() ? 'Copied' : 'Copy' }}
              </button>
            </div>
          </div>
          <p class="hint">POST: ai_summary_service_url /api/v1/clinical-data-query</p>

          @if (debugError()) {
            <p class="error">{{ debugError() }}</p>
          }

          @if (debugResponse()) {
            <h4 class="json-label">Payload</h4>
            <pre class="json-view" [innerHTML]="highlightJson(debugResponse())"></pre>

            <div class="buttons">
              <button (click)="sendGeneratedPayload()" [disabled]="payloadLoading()">
                {{ payloadLoading() ? 'Sending...' : 'Send Payload' }}
              </button>
            </div>
          } @else {
            <p class="empty">No payload generated yet.</p>
          }

          @if (payloadError()) {
            <p class="error">{{ payloadError() }}</p>
          }

          @if (payloadResult()) {
            <h4 class="json-label">Payload Response</h4>
            <pre class="json-view" [innerHTML]="highlightJson(payloadResult())"></pre>
          }
        </section>

        <!-- 2. MedGemma Payload -->
        <section class="panel">
          <div class="panel-header">
            <h3>MedGemma Payload</h3>
            <div class="buttons">
              <button
                class="primary"
                (click)="generateMedgamma()"
                [disabled]="!canGenerateMedgamma()"
              >
                {{ medgammaLoading() ? 'Generating...' : 'Generate MedGemma Payload' }}
              </button>
              <button (click)="copyMedgammaResponse()" [disabled]="!medgammaResult()">
                {{ medgammaCopied() ? 'Copied' : 'Copy' }}
              </button>
            </div>
          </div>
          <p class="hint">Payload sent to the Hugging Face MedGemma endpoint</p>

          @if (medgammaError()) {
            <p class="error">{{ medgammaError() }}</p>
          }

          @if (medgammaResult()) {
            <h4 class="json-label">Payload</h4>
            <pre class="json-view" [innerHTML]="highlightJson(medgammaResult())"></pre>

            <div class="hf-box">
              <label class="block-label">
                Hugging Face Token
                <input
                  type="password"
                  name="hfToken"
                  [(ngModel)]="hfToken"
                  placeholder="hf_xxxxxxx"
                  autocomplete="off"
                />
              </label>

              <label class="checkbox-label">
                <input type="checkbox" name="hfStream" [(ngModel)]="hfStream" />
                stream
              </label>

              <div class="buttons">
                <button (click)="sendToHuggingFace()" [disabled]="hfLoading()">
                  {{ hfLoading() ? 'Sending to HF...' : 'Send to Hugging Face' }}
                </button>
              </div>
            </div>
          } @else {
            <p class="empty">No payload generated yet.</p>
          }

          @if (hfError()) {
            <p class="error">{{ hfError() }}</p>
          }

          @if (hfResult()) {
            <h4 class="json-label">Hugging Face Response</h4>
            @if (hfStream) {
              <pre class="response-text">{{ hfResult() }}</pre>
            } @else {
              <pre class="json-view" [innerHTML]="highlightJson(hfResult())"></pre>
            }
          }
        </section>
      </div>
    </main>
  `,
  styles: [`
    .container {
      max-width: 1400px; margin: 32px auto; padding: 0 16px;
      font-family: system-ui, sans-serif;
    }
    .page-header {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 16px;
    }
    h1 { font-size: 22px; margin: 0; }
    .actions, .buttons { display: flex; flex-wrap: wrap; gap: 8px; }

    .card {
      border: 1px solid #e2e2e2; border-radius: 10px; padding: 16px;
      background: #fff; margin-bottom: 16px;
      display: flex; flex-direction: column; gap: 12px;
    }
    .field-row { display: flex; gap: 12px; }
    label {
      display: flex; flex-direction: column; gap: 4px;
      flex: 1; font-size: 14px; color: #333;
    }
    .block-label { flex: none; }
    .checkbox-label { flex-direction: row; align-items: center; gap: 8px; flex: none; }

    input, textarea {
      padding: 8px; box-sizing: border-box; font: inherit;
      border: 1px solid #ccc; border-radius: 6px;
    }
    textarea { width: 100%; resize: vertical; }

    button {
      padding: 8px 14px; cursor: pointer; border: 1px solid #ccc;
      border-radius: 6px; background: #f7f7f7; font: inherit;
    }
    button:hover:not(:disabled) { background: #eee; }
    button.primary { background: #2f6feb; border-color: #2f6feb; color: #fff; }
    button.primary:hover:not(:disabled) { background: #2559c4; }
    button:disabled { opacity: 0.6; cursor: not-allowed; }

    /* Side-by-side layout */
    .panels {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
      align-items: start;
    }
    .panel {
      min-width: 0;
      border: 1px solid #e2e2e2; border-radius: 10px; padding: 16px;
      background: #fff; display: flex; flex-direction: column; gap: 10px;
    }
    .panel-header {
      display: flex; flex-direction: column; gap: 10px;
      padding-bottom: 10px; border-bottom: 1px solid #eee;
    }
    .panel-header h3 { margin: 0; font-size: 16px; }

    .hint { margin: 0; font-size: 13px; color: #666; }
    .empty {
      margin: 0; padding: 24px 0; text-align: center;
      font-size: 14px; color: #999;
    }
    .error { color: #c00; font-size: 14px; margin: 0; }

    .hf-box {
      display: flex; flex-direction: column; gap: 12px;
      border: 1px solid #e8e8e8; border-radius: 8px;
      padding: 12px; background: #fafafa;
    }

    .json-label { margin: 8px 0 0; font-size: 14px; color: #555; }
    pre { white-space: pre-wrap; word-break: break-word; margin: 0; font-family: inherit; }
    .json-view {
      background: #1e1e2e; color: #cdd6f4; padding: 16px;
      border-radius: 10px; font-family: Consolas, 'Fira Code', monospace;
      font-size: 13px; line-height: 1.6; margin: 0;
      border: 1px solid #313244;
      white-space: pre-wrap; word-break: break-all;
      height: 140px; max-height: 140px; overflow: auto;
      resize: vertical;
    }
    .response-text {
      background: #fafafa; border: 1px solid #ddd; border-radius: 8px;
      padding: 16px; white-space: pre-wrap; font-size: 14px; line-height: 1.6;
      height: 140px; max-height: 140px; overflow: auto;
      resize: vertical;
    }
    .json-key { color: #89b4fa; }
    .json-string { color: #a6e3a1; }
    .json-number { color: #fab387; }
    .json-boolean { color: #cba6f7; }
    .json-null { color: #f38ba8; font-style: italic; }

    @media (max-width: 960px) {
      .panels { grid-template-columns: minmax(0, 1fr); }
      .field-row { flex-direction: column; }
    }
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
  hfToken = '';
  hfStream = true;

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
  readonly medgammaCopied = signal(false);

  readonly hfLoading = signal(false);
  readonly hfError = signal<string | null>(null);
  readonly hfResult = signal('');

  private generatedPayload: unknown = null;
  private medgammaPayload: unknown = null;

  canGenerateAiSummary(): boolean {
    return !this.debugLoading() && !!this.prompt.trim();
  }

  canGenerateMedgamma(): boolean {
    return this.canGenerateAiSummary()
      && !!this.debugResponse()
      && !this.medgammaLoading();
  }

  async runDebug(): Promise<void> {
    this.debugLoading.set(true);
    this.debugError.set(null);
    this.debugResponse.set('');
    this.payloadResult.set('');
    this.payloadError.set(null);
    this.generatedPayload = null;

    // A new AI Summary payload makes any MedGemma output stale
    this.medgammaResult.set('');
    this.medgammaError.set(null);
    this.hfResult.set('');
    this.hfError.set(null);
    this.medgammaPayload = null;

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
    if (!this.generatedPayload) {
      this.medgammaError.set('Generate the AI Summary payload first.');
      return;
    }

    this.medgammaLoading.set(true);
    this.medgammaError.set(null);
    this.medgammaResult.set('');
    this.hfResult.set('');
    this.hfError.set(null);
    this.medgammaPayload = null;

    try {
      const result = await this.queryService.generateMedgammaPayload(this.generatedPayload);
      this.medgammaPayload = result;
      this.medgammaResult.set(
        typeof result === 'string' ? result : JSON.stringify(result, null, 2)
      );
    } catch (err) {
      this.medgammaError.set((err as Error).message);
    } finally {
      this.medgammaLoading.set(false);
    }
  }

  async copyMedgammaResponse(): Promise<void> {
    await navigator.clipboard.writeText(this.medgammaResult());
    this.medgammaCopied.set(true);
    setTimeout(() => this.medgammaCopied.set(false), 1500);
  }

  async sendToHuggingFace(): Promise<void> {
    if (!this.medgammaPayload || typeof this.medgammaPayload !== 'object') {
      this.hfError.set('Generate the MedGemma payload first.');
      return;
    }

    const body = { ...(this.medgammaPayload as Record<string, unknown>), stream: this.hfStream };

    this.hfLoading.set(true);
    this.hfError.set(null);
    this.hfResult.set('');

    try {
      const result = await this.queryService.sendToHuggingFace(
        body,
        this.hfToken,
        chunk => this.hfResult.update(current => current + chunk)
      );

      if (typeof result !== 'string') {
        this.hfResult.set(JSON.stringify(result, null, 2));
      }
    } catch (err) {
      this.hfError.set((err as Error).message);
    } finally {
      this.hfLoading.set(false);
    }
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