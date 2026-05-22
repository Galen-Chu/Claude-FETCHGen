/**
 * Mock 規則生成器 - 類推生成相似的 Mock 規則
 */

const { generateId } = require('./requestParser');

/**
 * 根據現有規則生成相似的規則
 * @param {object} baseRule - 基礎規則
 * @param {array} variations - 變化規則
 * @returns {array} 生成的規則列表
 */
function generateSimilar(baseRule, variations) {
  const results = [];

  for (const variation of variations) {
    const newRule = cloneRule(baseRule);

    // URL 替換
    if (variation.replace && variation.with) {
      newRule.url = newRule.url.replace(
        new RegExp(variation.replace, 'g'),
        variation.with
      );
      newRule.description = newRule.description.replace(
        new RegExp(variation.replace, 'g'),
        variation.with
      );
    }

    // 路徑替換
    if (variation.pathReplace && variation.pathWith) {
      newRule.url = newRule.url.replace(
        variation.pathReplace,
        variation.pathWith
      );
    }

    // Method 替換
    if (variation.method) {
      newRule.method = variation.method.toUpperCase();
    }

    // 響應覆蓋
    if (variation.responseOverride) {
      newRule.response = {
        ...deepClone(newRule.response),
        ...variation.responseOverride
      };
    }

    // 狀態碼覆蓋
    if (variation.statusCode !== undefined) {
      newRule.statusCode = variation.statusCode;
    }

    // 更新 ID 和時間戳
    newRule.id = generateId();
    newRule.createdAt = new Date().toISOString();
    newRule.updatedAt = new Date().toISOString();
    newRule.description = `${newRule.description} (derived from ${baseRule.id})`;

    results.push(newRule);
  }

  return results;
}

/**
 * 常見的 API 變化模式
 */
const commonPatterns = {
  // 狀態變化
  arrivalDeparture: {
    replace: 'arrival',
    with: 'departure'
  },
  departureArrival: {
    replace: 'departure',
    with: 'arrival'
  },

  // 動作變化
  createUpdate: {
    replace: 'create',
    with: 'update'
  },
  updateDelete: {
    replace: 'update',
    with: 'delete'
  },

  // 確認類 API
  syncConfirm: {
    replace: 'sync-data',
    with: 'sync-data-confirm'
  },

  // CRUD 變化
  listToDetail: {
    replace: '/list',
    with: '/:id'
  },
  detailToList: {
    replace: '/:id',
    with: '/list'
  }
};

/**
 * 根據 URL 模式推薦變化
 * @param {string} url - 基礎 URL
 * @returns {array} 建議的變化列表
 */
function suggestVariations(url) {
  const suggestions = [];
  const lowerUrl = url.toLowerCase();

  // 根據 URL 關鍵字推薦變化
  if (lowerUrl.includes('arrival')) {
    suggestions.push({
      name: '生成 departure 版本',
      variation: commonPatterns.arrivalDeparture
    });
  }

  if (lowerUrl.includes('departure')) {
    suggestions.push({
      name: '生成 arrival 版本',
      variation: commonPatterns.departureArrival
    });
  }

  if (lowerUrl.includes('create')) {
    suggestions.push({
      name: '生成 update 版本',
      variation: commonPatterns.createUpdate
    });
  }

  if (lowerUrl.includes('sync-data') && !lowerUrl.includes('confirm')) {
    suggestions.push({
      name: '生成 confirm 版本',
      variation: commonPatterns.syncConfirm
    });
  }

  // HTTP 方法變化
  if (!lowerUrl.includes(':id')) {
    suggestions.push({
      name: '變更為 POST 方法',
      variation: { method: 'POST' }
    });
  }

  return suggestions;
}

/**
 * 從請求歷史生成 Mock 規則建議
 * @param {array} requestHistory - 請求歷史記錄
 * @returns {array} 建議的 Mock 規則
 */
function suggestFromHistory(requestHistory) {
  const suggestions = [];

  for (const request of requestHistory) {
    const { method, url, response } = request;

    // 只建議成功的請求
    if (response && response.statusCode >= 200 && response.statusCode < 300) {
      suggestions.push({
        method,
        url,
        statusCode: response.statusCode,
        response: response.body,
        description: `${method} ${url}`,
        suggestedFrom: 'history'
      });
    }
  }

  return suggestions;
}

/**
 * 克隆規則（深拷貝）
 */
function cloneRule(rule) {
  return deepClone(rule);
}

/**
 * 深拷貝物件
 */
function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj);
  if (obj instanceof Array) return obj.map(item => deepClone(item));

  const cloned = {};
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      cloned[key] = deepClone(obj[key]);
    }
  }
  return cloned;
}

/**
 * 驗證規則變化的有效性
 * @param {object} baseRule - 基礎規則
 * @param {object} variation - 變化規則
 * @returns {object} 驗證結果
 */
function validateVariation(baseRule, variation) {
  const errors = [];

  // 檢查替換字串是否存在
  if (variation.replace && !baseRule.url.includes(variation.replace)) {
    errors.push(`Replacement string "${variation.replace}" not found in URL`);
  }

  // 檢查方法是否有效
  if (variation.method && !['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].includes(variation.method.toUpperCase())) {
    errors.push(`Invalid HTTP method: ${variation.method}`);
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

module.exports = {
  generateSimilar,
  suggestVariations,
  suggestFromHistory,
  validateVariation,
  cloneRule,
  commonPatterns
};
