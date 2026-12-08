import { AppEnvironment, EnvironmentKey } from '../models/environment.model';

export const ENVIRONMENTS: Record<EnvironmentKey, AppEnvironment> = {
  local: {
    key: 'local',
    label: 'Local',
    requiresAuth: false,
    consumerBase: '/local-api',
    aiSummaryBase: '/local-ai'
  },
  dev: {
    key: 'dev',
    label: 'Dev',
    requiresAuth: true,
    consumerBase: '/dev-api/api/consumer-service',
    authBase: '/dev-api/api/authentication-service',
    aiSummaryBase: '/dev-ai/api/ai-summary-service'
  },
  uat: {
    key: 'uat',
    label: 'UAT',
    requiresAuth: true,
    consumerBase: '/uat-api/api/consumer-service',
    authBase: '/uat-api/api/authentication-service',
    aiSummaryBase: '/uat-ai/api/ai-summary-service'
  },
  prod: {
    key: 'prod',
    label: 'Production',
    requiresAuth: true,
    consumerBase: '/prod-api/api/consumer-service',
    authBase: '/prod-api/api/authentication-service',
    aiSummaryBase: '/prod-ai/api/ai-summary-service'
  }
};

export const CLINICAL_QUERY_PATH = '/api/v1/consumer/aisummary/clinical-query';
export const CLINICAL_QUERY_DEBUG_PATH = '/api/v1/consumer/aisummary/clinical-query-debug';
export const LOGIN_PATH = '/api/v1/auth/PROVIDER/sign-in';
export const CLINICAL_DATA_QUERY_PATH = '/api/v1/clinical-data-query';
export const MEDGAMMA_PAYLOAD_PATH = '/api/v1/clinical-data-query/payload';


export const DEFAULT_SIMPL_ID = 'bbfd3443-98a7-4d87-9a79-9f5edc67c6c8';
export const DEFAULT_PROFESSIONAL_SIMPL_ID = '70dbb0bf-6d3c-445d-96a1-ac65aed416fb';
export const HF_MEDGAMMA_PROXY_PATH = '/hf-medgamma/v1/chat/completions';
export const HF_TOKEN = '<hardcoded>';