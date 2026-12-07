import { Injectable, inject } from '@angular/core';
import { CLINICAL_QUERY_PATH, CLINICAL_QUERY_DEBUG_PATH  } from '../config/environments';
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
}