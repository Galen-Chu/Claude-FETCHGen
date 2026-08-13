import axios from 'axios';
import type {
  MockRule,
  CreateMockRuleRequest,
  GenerateFromURLRequest,
  GenerateFromFetchRequest,
  GenerateSimilarRequest,
  Schema,
  TestSuite,
  TestReport,
  ValidationResult,
  RequestRecord,
  HealthStatus
} from '../types/api';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000
});

// Health check（後端同時提供 /health 與 /api/health）
export const healthApi = {
  check: async (): Promise<HealthStatus> => {
    const { data } = await api.get('/health', { timeout: 5000 });
    return data;
  }
};

// Mock Rules API
export const mockRulesApi = {
  list: async (): Promise<MockRule[]> => {
    const { data } = await api.get('/mock/rules');
    return data.data;
  },

  get: async (id: string): Promise<MockRule> => {
    const { data } = await api.get(`/mock/rules/${id}`);
    return data.data;
  },

  create: async (rule: CreateMockRuleRequest): Promise<MockRule> => {
    const { data } = await api.post('/mock/rules', rule);
    return data.data;
  },

  update: async (id: string, rule: Partial<CreateMockRuleRequest>): Promise<MockRule> => {
    const { data } = await api.put(`/mock/rules/${id}`, rule);
    return data.data;
  },

  toggle: async (id: string): Promise<MockRule> => {
    const { data } = await api.patch(`/mock/rules/${id}/toggle`);
    return data.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/mock/rules/${id}`);
  },

  clearAll: async (): Promise<void> => {
    await api.delete('/mock/rules');
  },

  // 自動生成功能
  generateFromURL: async (request: GenerateFromURLRequest): Promise<MockRule> => {
    const { data } = await api.post('/mock/generate/from-url', request);
    return data.data;
  },

  generateFromFetch: async (request: GenerateFromFetchRequest): Promise<MockRule> => {
    const { data } = await api.post('/mock/generate/from-fetch', request);
    return data.data;
  },

  generateSimilar: async (request: GenerateSimilarRequest): Promise<MockRule[]> => {
    const { data } = await api.post('/mock/generate/similar', request);
    return data.data;
  },

  getSuggestions: async (ruleId: string): Promise<any[]> => {
    const { data } = await api.get(`/mock/generate/suggestions/${ruleId}`);
    return data.data;
  },

  getTemplates: async (): Promise<any> => {
    const { data } = await api.get('/mock/templates');
    return data.data;
  },

  export: async (): Promise<any> => {
    const { data } = await api.get('/mock/export');
    return data;
  },

  import: async (rules: MockRule[]): Promise<any> => {
    const { data } = await api.post('/mock/import', { rules });
    return data;
  }
};

// Schema API
export const schemaApi = {
  list: async (): Promise<Schema[]> => {
    const { data } = await api.get('/test/schemas');
    return data.data;
  },

  get: async (id: string): Promise<Schema> => {
    const { data } = await api.get(`/test/schemas/${id}`);
    return data.data;
  },

  create: async (input: {
    name: string;
    type?: 'json' | 'xml';
    schema: Record<string, unknown>;
  }): Promise<{ id: string; name: string; type: string }> => {
    const { data } = await api.post('/test/schemas', input);
    return data.data;
  },

  update: async (id: string, schema: Partial<Schema>): Promise<void> => {
    await api.put(`/test/schemas/${id}`, { schema });
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/test/schemas/${id}`);
  },

  validate: async (schemaId: string, data: any, type?: 'json' | 'xml'): Promise<ValidationResult> => {
    const { data: response } = await api.post('/test/validate', { schemaId, data, type });
    return response.validation;
  },

  inferSchema: async (data: any, name?: string): Promise<Schema> => {
    const { data: response } = await api.post('/test/infer-schema', { data, name });
    return response.data;
  }
};

// Test Suite API
export const testApi = {
  listSuites: async (): Promise<TestSuite[]> => {
    const { data } = await api.get('/test/suites');
    return data.data;
  },

  getSuite: async (id: string): Promise<TestSuite> => {
    const { data } = await api.get(`/test/suites/${id}`);
    return data.data;
  },

  createSuite: async (suite: Omit<TestSuite, 'id' | 'createdAt' | 'updatedAt'>): Promise<TestSuite> => {
    const { data } = await api.post('/test/suites', suite);
    return data.data;
  },

  deleteSuite: async (id: string): Promise<void> => {
    await api.delete(`/test/suites/${id}`);
  },

  runSuite: async (id: string): Promise<TestReport> => {
    const { data } = await api.post(`/test/suites/${id}/run`);
    return data.data;
  },

  listReports: async (): Promise<TestReport[]> => {
    const { data } = await api.get('/test/reports');
    return data.data;
  },

  getReport: async (id: string): Promise<TestReport> => {
    const { data } = await api.get(`/test/reports/${id}`);
    return data.data;
  }
};

// Request History API
export const requestsApi = {
  list: async (limit = 100): Promise<RequestRecord[]> => {
    const { data } = await api.get('/proxy/requests', { params: { limit } });
    return data.data;
  },

  get: async (id: string): Promise<RequestRecord> => {
    const { data } = await api.get(`/proxy/requests/${id}`);
    return data.data;
  },

  clearAll: async (): Promise<void> => {
    await api.delete('/proxy/requests');
  }
};

export default api;
