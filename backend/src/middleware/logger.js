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

module.exports = {
  requestLogger,
  getRequestStore,
  getRequestById,
  clearRequestStore,
  requestStore,
  mockRules
};
