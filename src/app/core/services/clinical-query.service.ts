import { Injectable, inject } from '@angular/core';
import {
  CLINICAL_QUERY_PATH,
  CLINICAL_QUERY_DEBUG_PATH,
  CLINICAL_DATA_QUERY_PATH,
  MEDGAMMA_PAYLOAD_PATH,
  HF_MEDGAMMA_PROXY_PATH
} from '../config/environments';
import { ClinicalQueryRequest } from '../models/environment.model';
import { EnvironmentService } from './environment.service';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ClinicalQueryService {
  private readonly envService = inject(EnvironmentService);
  private readonly authService = inject(AuthService);

  async stream(
    simplId: string,
    professionalSimplId: string,
    prompt: string,
    onChunk: (text: string) => void,
    signal?: AbortSignal
  ): Promise<void> {
    const env = this.envService.environment();
    if (!env) {
      throw new Error('No environment selected');
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream'
    };

    if (env.requiresAuth) {
      const token = this.authService.getToken(env.key);
      if (!token) {
        throw new Error('Not authenticated for this environment');
      }
      headers['Authorization'] = `Bearer ${token}`;
    }

    const body = this.buildRequestBody(simplId, professionalSimplId, prompt);

    const response = await fetch(`${env.consumerBase}${CLINICAL_QUERY_PATH}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal
    });

    if (!response.ok || !response.body) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += value.replace(/\r\n/g, '\n');
      const events = buffer.split('\n\n');
      buffer = events.pop() ?? '';

      for (const event of events) {
        this.emitEvent(event, onChunk);
      }
    }

    this.emitEvent(buffer, onChunk);
  }

  private emitEvent(event: string, onChunk: (text: string) => void): void {
    const dataLines = event
      .split('\n')
      .filter(line => line.startsWith('data:'))
      .map(line => line.slice(5));

    if (dataLines.length > 0) {
      onChunk(dataLines.join('\n'));
    }
  }

  buildRequestBody(
    simplId: string,
    professionalSimplId: string,
    prompt: string
  ): ClinicalQueryRequest {
    return {
      simpl_id: simplId,
      professional_simpl_id: professionalSimplId,
      prompt
    };
  }

  async debugQuery(
    simplId: string,
    professionalSimplId: string,
    prompt: string
  ): Promise<unknown> {
    const env = this.envService.environment();
    if (!env) {
      throw new Error('No environment selected');
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    };

    if (env.requiresAuth) {
      const token = this.authService.getToken(env.key);
      if (!token) {
        throw new Error('Not authenticated for this environment');
      }
      headers['Authorization'] = `Bearer ${token}`;
    }

    const body = this.buildRequestBody(simplId, professionalSimplId, prompt);

    const response = await fetch(`${env.consumerBase}${CLINICAL_QUERY_DEBUG_PATH}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      throw new Error(`Debug request failed with status ${response.status}`);
    }

    return response.json();
  }

  async generateMedgammaPayload(payload: unknown): Promise<unknown> {
    const env = this.envService.environment();
    if (!env) {
      throw new Error('No environment selected');
    }

    const url = `${env.aiSummaryBase}${MEDGAMMA_PAYLOAD_PATH}`;

    console.group('[MedGamma Payload]');
    console.log('Environment:', env.label);
    console.log('URL:', url);
    console.log('Request body:', payload);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const text = await response.text();
      console.log('Status:', response.status, response.statusText);
      console.log('Response body:', text);

      if (!response.ok) {
        throw new Error(`MedGamma request failed with status ${response.status}: ${text}`);
      }

      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    } finally {
      console.groupEnd();
    }
  }

  async sendPayload(payload: unknown): Promise<unknown> {
    const env = this.envService.environment();
    if (!env) {
      throw new Error('No environment selected');
    }

    const url = `${env.aiSummaryBase}${CLINICAL_DATA_QUERY_PATH}`;

    console.group('[Send Payload]');
    console.log('Environment:', env.label);
    console.log('URL:', url);
    console.log('Request body:', payload);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const text = await response.text();
      console.log('Status:', response.status, response.statusText);
      console.log('Content-Type:', response.headers.get('content-type'));
      console.log('Response body:', text);

      if (!response.ok) {
        throw new Error(`Payload request failed with status ${response.status}: ${text}`);
      }

      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    } catch (err) {
      console.error('Send Payload failed:', err);
      throw err;
    } finally {
      console.groupEnd();
    }
  }

  async sendToHuggingFace(
    payload: Record<string, unknown>,
    token: string,
    onChunk?: (text: string) => void
  ): Promise<unknown> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token.trim()) {
      headers['Authorization'] = `Bearer ${token.trim()}`;
    }

    const response = await fetch(HF_MEDGAMMA_PROXY_PATH, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Hugging Face request failed with status ${response.status}: ${text}`);
    }

    if (payload['stream'] !== true || !response.body || !onChunk) {
      const text = await response.text();
      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    }

    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    let full = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += value.replace(/\r\n/g, '\n');
      const events = buffer.split('\n\n');
      buffer = events.pop() ?? '';

      for (const event of events) {
        const delta = this.extractDelta(event);
        if (delta) {
          full += delta;
          onChunk(delta);
        }
      }
    }

    const tail = this.extractDelta(buffer);
    if (tail) {
      full += tail;
      onChunk(tail);
    }

    return full;
  }

  private extractDelta(event: string): string {
    let text = '';

    for (const line of event.split('\n')) {
      if (!line.startsWith('data:')) continue;

      const data = line.slice(5).trim();
      if (!data || data === '[DONE]') continue;

      try {
        const chunk = JSON.parse(data) as {
          choices?: { delta?: { content?: string } }[];
        };
        text += chunk.choices?.[0]?.delta?.content ?? '';
      } catch {
        // Ignore incomplete JSON fragments
      }
    }

    return text;
  }
}