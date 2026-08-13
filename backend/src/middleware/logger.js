const { v4: uuidv4 } = require('uuid');

// 請求記錄存儲（生產環境應使用資料庫）
const requestStore = new Map();
const mockRules = new Map();

function requestLogger(req, res, next) {
  const requestId = uuidv4();
  const startTime = Date.now();

  // 記錄請求
  const requestData = {
    id: requestId,
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.originalUrl,
    headers: { ...req.headers },
    query: { ...req.query },
    body: req.body ? JSON.parse(JSON.stringify(req.body)) : null,
    contentType: req.get('content-type'),
    ip: req.ip
  };

  // 攔截響應
  const originalSend = res.send;
  res.send = function(data) {
    const duration = Date.now() - startTime;

    requestData.response = {
      statusCode: res.statusCode,
      headers: res.getHeaders(),
      body: typeof data === 'string' ? tryParseJSON(data) : data,
      duration: duration
    };

    // 儲存到記憶體
    requestStore.set(requestId, requestData);

    // 限制存儲數量（最多保留最近1000筆）
    if (requestStore.size > 1000) {
      const oldestKey = requestStore.keys().next().value;
      requestStore.delete(oldestKey);
    }

    return originalSend.call(this, data);
  };

  req.requestId = requestId;
  next();
}

function tryParseJSON(str) {
  try {
    return JSON.parse(str);
  } catch {
    return str;
  }
}

function getRequestStore() {
  return Array.from(requestStore.values()).reverse();
}

function getRequestById(id) {
  return requestStore.get(id);
}

function clearRequestStore() {
  requestStore.clear();
}

/**
 * 依 method + url 查找已啟用的 mock 規則
 * 規則以 id 為 key 儲存，因此代理需遍歷比對而非直接 get('METHOD:url')
 * method 可使用 '*' 萬用字元；url 採精確比對
 * @param {string} method - HTTP 方法
 * @param {string} url - 完整目標 URL
 * @returns {object|null} 符合的 mock 規則
 */
function findMockRule(method, url) {
  const upper = method.toUpperCase();
  for (const rule of mockRules.values()) {
    if (!rule.enabled) continue;
    if (rule.method !== '*' && rule.method !== upper) continue;
    if (rule.url === url) return rule;
  }
  return null;
}

module.exports = {
  requestLogger,
  getRequestStore,
  getRequestById,
  clearRequestStore,
  requestStore,
  mockRules,
  findMockRule
};
