// API 類型定義

export interface MockRule {
  id: string;
  method: string;
  url: string;
  enabled: boolean;
  statusCode: number;
  response: any;
  headers: Record<string, string>;
  delay: number;
  description: string;
  metadata: {
    queryParams?: Record<string, string>;
    parsedXML?: any;
    requestBody?: any;
    originalHeaders?: Record<string, string>;
    hasAuth?: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface CreateMockRuleRequest {
  method: string;
  url: string;
  statusCode?: number;
  response?: any;
  headers?: Record<string, string>;
  delay?: number;
  description?: string;
  enabled?: boolean;
}

export interface GenerateFromURLRequest {
  url: string;
  method?: string;
  options?: Partial<CreateMockRuleRequest>;
}

export interface GenerateFromFetchRequest {
  code: string;
  options?: Partial<CreateMockRuleRequest>;
}

export interface GenerateSimilarRequest {
  baseRuleId: string;
  variations: Array<{
    replace?: string;
    with?: string;
    method?: string;
    responseOverride?: any;
    statusCode?: number;
  }>;
}

export interface Schema {
  $id?: string;
  $schema?: string;
  name?: string;
  type?: 'json' | 'xml';
  [key: string]: any;
}

export interface TestSuite {
  id: string;
  name: string;
  description: string;
  tests: TestCase[];
  createdAt: string;
  updatedAt: string;
}

export interface TestCase {
  name: string;
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: any;
  expectedSchema?: string;
  expectedStatusCode?: number;
}

export interface TestReport {
  id: string;
  suiteId: string;
  suiteName: string;
  summary: {
    total: number;
    passed: number;
    failed: number;
  };
  results: TestResult[];
  executedAt: string;
}

export interface TestResult {
  name: string;
  success: boolean;
  assertions: any[];
  error?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Array<{
    field: string;
    message: string;
    keyword: string;
  }>;
}

export interface RequestRecord {
  id: string;
  timestamp: string;
  method: string;
  url: string;
  headers?: Record<string, string>;
  query?: Record<string, string>;
  body?: unknown;
  contentType?: string;
  ip?: string;
  response?: {
    statusCode: number;
    headers?: Record<string, string>;
    body?: unknown;
    duration?: number;
  };
}

export interface HealthStatus {
  status: string;
  timestamp: string;
}
