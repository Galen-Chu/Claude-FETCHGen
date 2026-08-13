/**
 * Schema 驗證中間件
 * 使用 AJV 進行 JSON Schema 驗證
 */

const Ajv = require('ajv');
const addFormats = require('ajv-formats');

// 初始化 AJV（嚴格模式：不自動轉換型別，避免掩蓋真實的驗證錯誤）
const ajv = new Ajv({
  allErrors: true,
  verbose: true,
  coerceTypes: false
});

// 添加常用格式驗證
addFormats(ajv);

// Schema 存儲
const schemaStore = new Map();

/**
 * 驗證 JSON 資料是否符合 Schema
 * @param {object} schema - JSON Schema
 * @param {object} data - 要驗證的資料
 * @returns {object} 驗證結果
 */
function validateJSONSchema(schema, data) {
  try {
    const validate = ajv.compile(schema);
    const valid = validate(data);

    return {
      valid,
      errors: validate.errors || [],
      schema: schema.$id || 'unknown'
    };
  } catch (error) {
    return {
      valid: false,
      errors: [{
        message: error.message,
        keyword: 'schema-error'
      }],
      schema: schema.$id || 'unknown'
    };
  }
}

/**
 * 創建驗證中間件
 * @param {object} schema - JSON Schema
 * @param {string} property - 要驗證的屬性 (body, query, params)
 * @returns {function} Express 中間件
 */
function validateSchema(schema, property = 'body') {
  return (req, res, next) => {
    const data = req[property];
    const result = validateJSONSchema(schema, data);

    if (!result.valid) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        validation: {
          valid: false,
          errors: formatErrors(result.errors)
        }
      });
    }

    req.validated = req.validated || {};
    req.validated[property] = data;
    next();
  };
}

/**
 * 格式化 AJV 錯誤訊息
 */
function formatErrors(errors) {
  if (!errors || errors.length === 0) return [];

  return errors.map(err => ({
    field: err.instancePath || err.schemaPath,
    message: err.message,
    keyword: err.keyword,
    params: err.params
  }));
}

/**
 * 驗證 XML 結構（簡化版）
 * @param {object} xmlSchema - XML 結構定義
 * @param {string} xmlString - XML 字串
 * @returns {object} 驗證結果
 */
function validateXML(xmlSchema, xmlString) {
  try {
    const decoded = decodeURIComponent(xmlString);
    const errors = [];

    // 檢查必需的標籤
    if (xmlSchema.requiredTags) {
      for (const tag of xmlSchema.requiredTags) {
        if (!decoded.includes(`<${tag}>`) && !decoded.includes(`<${tag} `)) {
          errors.push({
            field: tag,
            message: `Required tag missing: ${tag}`,
            keyword: 'required-tag'
          });
        }
      }
    }

    // 檢查 ROWSET 結構
    if (xmlSchema.expectRowset && !decoded.includes('<ROWSET>')) {
      errors.push({
        field: 'ROWSET',
        message: 'Expected ROWSET element not found',
        keyword: 'expected-rowset'
      });
    }

    // 檢查 ROW 結構
    if (xmlSchema.expectRow && !decoded.includes('<ROW>')) {
      errors.push({
        field: 'ROW',
        message: 'Expected ROW element not found',
        keyword: 'expected-row'
      });
    }

    return {
      valid: errors.length === 0,
      errors
    };
  } catch (error) {
    return {
      valid: false,
      errors: [{
        message: error.message,
        keyword: 'parse-error'
      }]
    };
  }
}

/**
 * 保存 Schema
 * @param {string} id - Schema ID
 * @param {object} schema - Schema 定義（包含 name/type 等中繼資料）
 */
function saveSchema(id, schema) {
  const existing = schemaStore.get(id);
  const type = schema.type || (schema.format === 'xml' ? 'xml' : 'json');
  schemaStore.set(id, {
    id,
    schema,
    name: schema.name || (existing && existing.name) || id,
    type,
    createdAt: existing ? existing.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
}

/**
 * 獲取 Schema
 * @param {string} id - Schema ID
 * @returns {object|null} Schema 定義
 */
function getSchema(id) {
  const stored = schemaStore.get(id);
  return stored ? stored.schema : null;
}

/**
 * 獲取所有 Schema
 * @returns {array} Schema 列表
 */
function getAllSchemas() {
  return Array.from(schemaStore.values()).map(s => ({
    id: s.id,
    name: s.name,
    type: s.type,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt
  }));
}

/**
 * 刪除 Schema
 * @param {string} id - Schema ID
 * @returns {boolean} 是否成功刪除
 */
function deleteSchema(id) {
  return schemaStore.delete(id);
}

/**
 * 從 JSON 資料推斷 Schema
 * @param {object} data - JSON 資料
 * @param {string} name - Schema 名稱
 * @returns {object} 推斷的 Schema
 */
function inferSchema(data, name = 'inferred') {
  function inferType(value) {
    if (value === null) return ['null'];
    if (Array.isArray(value)) return 'array';
    return typeof value;
  }

  function inferProperties(obj) {
    const properties = {};
    const required = [];

    for (const [key, val] of Object.entries(obj)) {
      const type = inferType(val);

      if (type === 'array' && val.length > 0) {
        properties[key] = {
          type: 'array',
          items: inferType(val[0]) === 'object' ?
            { properties: inferProperties(val[0]), type: 'object' } :
            { type: inferType(val[0]) }
        };
      } else if (type === 'object') {
        properties[key] = {
          type: 'object',
          properties: inferProperties(val)
        };
      } else {
        properties[key] = {
          type: Array.isArray(type) ? type : [type]
        };
      }

      required.push(key);
    }

    return { properties, required };
  }

  const { properties, required } = inferProperties(data);

  return {
    $id: name,
    $schema: 'http://json-schema.org/draft-07/schema#',
    type: 'object',
    properties,
    required
  };
}

module.exports = {
  validateJSONSchema,
  validateSchema,
  validateXML,
  saveSchema,
  getSchema,
  getAllSchemas,
  deleteSchema,
  inferSchema,
  schemaStore
};
