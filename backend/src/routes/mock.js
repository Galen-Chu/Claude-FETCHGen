/**
 * Mock 規則管理路由
 * 提供 Mock 規則的 CRUD 操作及自動生成功能
 */

const express = require('express');
const router = express.Router();
const { mockRules } = require('../middleware/logger');
const {
  parseFromURL,
  parseFromFetch,
  generateMockRule,
  generateId
} = require('../utils/requestParser');
const {
  generateSimilar,
  suggestVariations,
  validateVariation
} = require('../utils/mockGenerator');

// ========== Mock 規則 CRUD ==========

/**
 * GET /api/mock/rules
 * 獲取所有 mock 規則
 */
router.get('/rules', (req, res) => {
  const rules = Array.from(mockRules.values()).map(rule => ({
    ...rule,
    // 不返回完整的響應內容以減少payload
    responsePreview: rule.response ?
      (typeof rule.response === 'string' ? rule.response.substring(0, 100) : JSON.stringify(rule.response).substring(0, 100)) :
      null
  }));

  res.json({
    success: true,
    count: rules.length,
    data: rules
  });
});

/**
 * GET /api/mock/rules/:id
 * 獲取單一 mock 規則
 */
router.get('/rules/:id', (req, res) => {
  const rule = mockRules.get(req.params.id);

  if (!rule) {
    return res.status(404).json({
      success: false,
      error: 'Mock rule not found'
    });
  }

  res.json({
    success: true,
    data: rule
  });
});

/**
 * POST /api/mock/rules
 * 創建新的 mock 規則
 */
router.post('/rules', (req, res) => {
  const { method, url, statusCode, response, headers, delay, description, enabled } = req.body;

  // 驗證必填欄位
  if (!method || !url) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields: method, url'
    });
  }

  const rule = {
    id: generateId(),
    method: method.toUpperCase(),
    url,
    enabled: enabled !== undefined ? enabled : true,
    statusCode: statusCode || 200,
    response: response || {},
    headers: headers || {},
    delay: delay || 0,
    description: description || `${method.toUpperCase()} ${url}`,
    metadata: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  mockRules.set(rule.id, rule);

  res.status(201).json({
    success: true,
    data: rule
  });
});

/**
 * PUT /api/mock/rules/:id
 * 更新 mock 規則
 */
router.put('/rules/:id', (req, res) => {
  const rule = mockRules.get(req.params.id);

  if (!rule) {
    return res.status(404).json({
      success: false,
      error: 'Mock rule not found'
    });
  }

  // 更新規則
  const updated = {
    ...rule,
    ...req.body,
    id: rule.id, // 保持 ID 不變
    method: req.body.method ? req.body.method.toUpperCase() : rule.method,
    updatedAt: new Date().toISOString()
  };

  mockRules.set(req.params.id, updated);

  res.json({
    success: true,
    data: updated
  });
});

/**
 * PATCH /api/mock/rules/:id/toggle
 * 啟用/停用 mock 規則
 */
router.patch('/rules/:id/toggle', (req, res) => {
  const rule = mockRules.get(req.params.id);

  if (!rule) {
    return res.status(404).json({
      success: false,
      error: 'Mock rule not found'
    });
  }

  rule.enabled = !rule.enabled;
  rule.updatedAt = new Date().toISOString();

  mockRules.set(req.params.id, rule);

  res.json({
    success: true,
    data: rule
  });
});

/**
 * DELETE /api/mock/rules/:id
 * 刪除 mock 規則
 */
router.delete('/rules/:id', (req, res) => {
  if (!mockRules.has(req.params.id)) {
    return res.status(404).json({
      success: false,
      error: 'Mock rule not found'
    });
  }

  mockRules.delete(req.params.id);

  res.json({
    success: true,
    message: 'Mock rule deleted'
  });
});

/**
 * DELETE /api/mock/rules
 * 清除所有 mock 規則
 */
router.delete('/rules', (req, res) => {
  const count = mockRules.size;
  mockRules.clear();

  res.json({
    success: true,
    message: `Cleared ${count} mock rules`
  });
});

// ========== Mock 規則導入/導出 ==========

/**
 * POST /api/mock/import
 * 批量導入 mock 規則
 */
router.post('/import', (req, res) => {
  const { rules } = req.body;

  if (!Array.isArray(rules)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid input: rules must be an array'
    });
  }

  let imported = 0;
  let skipped = 0;

  for (const rule of rules) {
    if (rule.method && rule.url) {
      const newRule = {
        ...rule,
        id: generateId(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      mockRules.set(newRule.id, newRule);
      imported++;
    } else {
      skipped++;
    }
  }

  res.json({
    success: true,
    message: `Imported ${imported} rules, skipped ${skipped}`,
    imported,
    skipped
  });
});

/**
 * GET /api/mock/export
 * 導出所有 mock 規則
 */
router.get('/export', (req, res) => {
  const rules = Array.from(mockRules.values());

  res.json({
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    count: rules.length,
    rules
  });
});

// ========== 🔥 自動生成功能 ==========

/**
 * POST /api/mock/generate/from-url
 * 從 HTTP URL 生成 mock 規則
 */
router.post('/generate/from-url', (req, res) => {
  const { url, method = 'GET', options = {} } = req.body;

  if (!url) {
    return res.status(400).json({
      success: false,
      error: 'URL is required'
    });
  }

  try {
    const parsed = parseFromURL(url);

    // 構建完整的 URL（包含 host）
    const fullUrl = `${parsed.protocol || 'https'}://${parsed.host}${parsed.path}`;

    const mockRule = generateMockRule({
      method: method.toUpperCase(),
      url: fullUrl,
      path: parsed.path,
      queryParams: parsed.queryParams,
      parsedXML: parsed.parsedXML
    }, {
      description: `Generated from URL: ${parsed.path}`,
      ...options
    });

    mockRules.set(mockRule.id, mockRule);

    res.json({
      success: true,
      data: mockRule,
      parsed: {
        host: parsed.host,
        path: parsed.path,
        queryParams: parsed.queryParams,
        parsedXML: parsed.parsedXML
      }
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/mock/generate/from-fetch
 * 從 fetch 指令生成 mock 規則
 */
router.post('/generate/from-fetch', (req, res) => {
  const { code, options = {} } = req.body;

  if (!code) {
    return res.status(400).json({
      success: false,
      error: 'Fetch code is required'
    });
  }

  try {
    const parsed = parseFromFetch(code);

    if (parsed.error) {
      return res.status(400).json({
        success: false,
        error: parsed.error,
        parsed
      });
    }

    const mockRule = generateMockRule({
      method: parsed.method,
      url: parsed.url,
      headers: parsed.headers,
      body: parsed.body
    }, {
      description: `Generated from fetch: ${parsed.url}`,
      ...options
    });

    // 保存原始的 headers 資訊（特別是 Authorization）
    mockRule.metadata.originalHeaders = parsed.headers;
    if (parsed.headers.Authorization) {
      mockRule.metadata.hasAuth = true;
    }

    mockRules.set(mockRule.id, mockRule);

    res.json({
      success: true,
      data: mockRule,
      parsed
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/mock/generate/similar
 * 類推生成相似的 mock 規則
 */
router.post('/generate/similar', (req, res) => {
  const { baseRuleId, variations } = req.body;

  if (!baseRuleId) {
    return res.status(400).json({
      success: false,
      error: 'baseRuleId is required'
    });
  }

  const baseRule = mockRules.get(baseRuleId);
  if (!baseRule) {
    return res.status(404).json({
      success: false,
      error: 'Base rule not found'
    });
  }

  if (!Array.isArray(variations) || variations.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'variations must be a non-empty array'
    });
  }

  // 驗證變化
  const validationResults = variations.map(v => validateVariation(baseRule, v));
  const hasErrors = validationResults.some(v => !v.valid);

  if (hasErrors) {
    return res.status(400).json({
      success: false,
      error: 'Invalid variations',
      validations: validationResults
    });
  }

  // 生成新規則
  const newRules = generateSimilar(baseRule, variations);

  // 保存新規則
  for (const rule of newRules) {
    mockRules.set(rule.id, rule);
  }

  res.json({
    success: true,
    count: newRules.length,
    data: newRules
  });
});

/**
 * GET /api/mock/generate/suggestions/:ruleId
 * 獲取規則的變化建議
 */
router.get('/generate/suggestions/:ruleId', (req, res) => {
  const rule = mockRules.get(req.params.ruleId);

  if (!rule) {
    return res.status(404).json({
      success: false,
      error: 'Mock rule not found'
    });
  }

  const suggestions = suggestVariations(rule.url);

  res.json({
    success: true,
    data: suggestions
  });
});

/**
 * GET /api/mock/templates
 * 獲取常用的響應模板
 */
router.get('/templates', (req, res) => {
  const templates = {
    success: {
      name: 'Success Response',
      statusCode: 200,
      response: {
        status: 'success',
        message: 'Operation completed successfully',
        data: {}
      }
    },
    error: {
      name: 'Error Response',
      statusCode: 400,
      response: {
        status: 'error',
        message: 'An error occurred',
        errorCode: 'ERROR_CODE'
      }
    },
    notFound: {
      name: 'Not Found Response',
      statusCode: 404,
      response: {
        status: 'error',
        message: 'Resource not found'
      }
    },
    list: {
      name: 'List Response',
      statusCode: 200,
      response: {
        status: 'success',
        data: [],
        total: 0,
        page: 1,
        pageSize: 10
      }
    },
    xmlResponse: {
      name: 'XML Format Response',
      statusCode: 200,
      response: {
        status: 'success',
        message: 'Processed',
        TxnData: '<ROWSET><ROW>...</ROW></ROWSET>'
      }
    }
  };

  res.json({
    success: true,
    data: templates
  });
});

module.exports = router;
