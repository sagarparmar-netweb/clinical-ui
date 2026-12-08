export type EnvironmentKey = 'local' | 'dev' | 'uat' | 'prod';

export interface AppEnvironment {
  key: EnvironmentKey;
  label: string;
  requiresAuth: boolean;
  /** Base for the consumer service (SSE clinical query) */
  consumerBase: string;
  /** Base for the authentication service (login) */
  authBase?: string;
  aiSummaryBase: string;
}

export interface ClinicalQueryRequest {
  simpl_id: string;
  professional_simpl_id: string;
  prompt: string;
}

export interface LoginResponse {
  body: {
    id_token: string;
  };
}