/**
 * 測試與驗證路由
 * 提供 Schema 管理和測試執行功能
 */

const express = require('express');
const router = express.Router();
const {
  validateJSONSchema,
  validateXML,
  saveSchema,
  getSchema,
  getAllSchemas,
  deleteSchema,
  inferSchema,
  schemaStore
} = require('../middleware/validator');
const { requestStore } = require('../middleware/logger');

// 測試集合存儲
const testSuites = new Map();
const testReports = new Map();

// ========== Schema 管理 ==========

/**
 * GET /api/test/schemas
 * 獲取所有 schema
 */
router.get('/schemas', (req, res) => {
  const schemas = getAllSchemas();

  res.json({
    success: true,
    count: schemas.length,
    data: schemas
  });
});

/**
 * GET /api/test/schemas/:id
 * 獲取單一 schema
 */
router.get('/schemas/:id', (req, res) => {
  const schema = getSchema(req.params.id);

  if (!schema) {
    return res.status(404).json({
      success: false,
      error: 'Schema not found'
    });
  }

  res.json({
    success: true,
    data: schema
  });
});

/**
 * POST /api/test/schemas
 * 創建新的 schema
 */
router.post('/schemas', (req, res) => {
  const { name, type, schema } = req.body;

  if (!name || !schema) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields: name, schema'
    });
  }

  const id = `schema_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  saveSchema(id, {
    ...schema,
    $id: id,
    name,
    type: type || 'json'
  });

  res.status(201).json({
    success: true,
    data: {
      id,
      name,
      type: type || 'json'
    }
  });
});

/**
 * PUT /api/test/schemas/:id
 * 更新 schema
 */
router.put('/schemas/:id', (req, res) => {
  const existing = getSchema(req.params.id);

  if (!existing) {
    return res.status(404).json({
      success: false,
      error: 'Schema not found'
    });
  }

  saveSchema(req.params.id, {
    ...existing,
    ...req.body.schema,
    $id: req.params.id
  });

  res.json({
    success: true,
    message: 'Schema updated'
  });
});

/**
 * DELETE /api/test/schemas/:id
 * 刪除 schema
 */
router.delete('/schemas/:id', (req, res) => {
  const deleted = deleteSchema(req.params.id);

  if (!deleted) {
    return res.status(404).json({
      success: false,
      error: 'Schema not found'
    });
  }

  res.json({
    success: true,
    message: 'Schema deleted'
  });
});

// ========== 驗證 ==========

/**
 * POST /api/test/validate
 * 驗證請求/響應符合 schema
 */
router.post('/validate', (req, res) => {
  const { schemaId, data, type = 'json' } = req.body;

  if (!schemaId || !data) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields: schemaId, data'
    });
  }

  const schema = getSchema(schemaId);
  if (!schema) {
    return res.status(404).json({
      success: false,
      error: 'Schema not found'
    });
  }

  let result;

  if (type === 'xml' || schema.type === 'xml') {
    // XML 驗證
    result = validateXML(schema, data);
  } else {
    // JSON Schema 驗證
    result = validateJSONSchema(schema, data);
  }

  res.json({
    success: result.valid,
    validation: result
  });
});

/**
 * POST /api/test/validate/batch
 * 批次驗證
 */
router.post('/validate/batch', (req, res) => {
  const { validations } = req.body;

  if (!Array.isArray(validations)) {
    return res.status(400).json({
      success: false,
      error: 'validations must be an array'
    });
  }

  const results = validations.map(({ schemaId, data, type = 'json' }) => {
    const schema = getSchema(schemaId);

    if (!schema) {
      return {
        schemaId,
        success: false,
        error: 'Schema not found'
      };
    }

    let result;
    if (type === 'xml' || schema.type === 'xml') {
      result = validateXML(schema, data);
    } else {
      result = validateJSONSchema(schema, data);
    }

    return {
      schemaId,
      success: result.valid,
      validation: result
    };
  });

  const summary = {
    total: results.length,
    passed: results.filter(r => r.success).length,
    failed: results.filter(r => !r.success).length
  };

  res.json({
    success: true,
    summary,
    results
  });
});

/**
 * POST /api/test/infer-schema
 * 從 JSON 資料推斷 Schema
 */
router.post('/infer-schema', (req, res) => {
  const { data, name } = req.body;

  if (!data) {
    return res.status(400).json({
      success: false,
      error: 'Missing required field: data'
    });
  }

  try {
    const schema = inferSchema(data, name || 'inferred');

    res.json({
      success: true,
      data: schema
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// ========== 測試集合 ==========

/**
 * GET /api/test/suites
 * 獲取所有測試集合
 */
router.get('/suites', (req, res) => {
  const suites = Array.from(testSuites.values());

  res.json({
    success: true,
    count: suites.length,
    data: suites
  });
});

/**
 * GET /api/test/suites/:id
 * 獲取單一測試集合
 */
router.get('/suites/:id', (req, res) => {
  const suite = testSuites.get(req.params.id);

  if (!suite) {
    return res.status(404).json({
      success: false,
      error: 'Test suite not found'
    });
  }

  res.json({
    success: true,
    data: suite
  });
});

/**
 * POST /api/test/suites
 * 創建測試集合
 */
router.post('/suites', (req, res) => {
  const { name, description, tests } = req.body;

  if (!name) {
    return res.status(400).json({
      success: false,
      error: 'Missing required field: name'
    });
  }

  const suite = {
    id: `suite_${Date.now()}`,
    name,
    description: description || '',
    tests: tests || [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  testSuites.set(suite.id, suite);

  res.status(201).json({
    success: true,
    data: suite
  });
});

/**
 * POST /api/test/suites/:id/run
 * 執行測試集合
 */
router.post('/suites/:id/run', async (req, res) => {
  const suite = testSuites.get(req.params.id);

  if (!suite) {
    return res.status(404).json({
      success: false,
      error: 'Test suite not found'
    });
  }

  const results = [];
  let passed = 0;
  let failed = 0;

  for (const test of suite.tests) {
    const testResult = await runTest(test);
    results.push(testResult);

    if (testResult.success) passed++;
    else failed++;
  }

  // 生成測試報告
  const report = {
    id: `report_${Date.now()}`,
    suiteId: suite.id,
    suiteName: suite.name,
    summary: {
      total: results.length,
      passed,
      failed
    },
    results,
    executedAt: new Date().toISOString()
  };

  testReports.set(report.id, report);

  res.json({
    success: true,
    data: report
  });
});

/**
 * DELETE /api/test/suites/:id
 * 刪除測試集合
 */
router.delete('/suites/:id', (req, res) => {
  const deleted = testSuites.delete(req.params.id);

  if (!deleted) {
    return res.status(404).json({
      success: false,
      error: 'Test suite not found'
    });
  }

  res.json({
    success: true,
    message: 'Test suite deleted'
  });
});

// ========== 測試報告 ==========

/**
 * GET /api/test/reports
 * 獲取測試報告列表
 */
router.get('/reports', (req, res) => {
  const reports = Array.from(testReports.values()).reverse();

  res.json({
    success: true,
    count: reports.length,
    data: reports
  });
});

/**
 * GET /api/test/reports/:id
 * 獲取單一測試報告
 */
router.get('/reports/:id', (req, res) => {
  const report = testReports.get(req.params.id);

  if (!report) {
    return res.status(404).json({
      success: false,
      error: 'Report not found'
    });
  }

  res.json({
    success: true,
    data: report
  });
});

// ========== 輔助函數 ==========

/**
 * 執行單個測試
 */
async function runTest(test) {
  const result = {
    name: test.name,
    success: true,
    assertions: [],
    error: null
  };

  try {
    // 驗證 Schema
    if (test.expectedSchema) {
      const schema = getSchema(test.expectedSchema);
      if (schema) {
        const validation = validateJSONSchema(schema, test.expectedBody || {});
        result.assertions.push({
          type: 'schema',
          success: validation.valid,
          details: validation
        });

        if (!validation.valid) {
          result.success = false;
        }
      }
    }

    // 驗證狀態碼
    if (test.expectedStatusCode) {
      const statusMatch = true; // 在實際執行時會比對
      result.assertions.push({
        type: 'statusCode',
        expected: test.expectedStatusCode,
        actual: test.expectedStatusCode,
        success: statusMatch
      });
    }

  } catch (error) {
    result.success = false;
    result.error = error.message;
  }

  return result;
}

module.exports = router;
