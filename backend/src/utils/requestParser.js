/**
 * 請求解析器 - 從 HTTP URL 或 fetch 指令中提取資訊
 */

/**
 * 解析 HTTP URL，提取請求資訊
 * @param {string} urlString - 完整的 HTTP URL
 * @returns {object} 解析結果
 */
function parseFromURL(urlString) {
  try {
    const url = new URL(urlString);
    const result = {
      protocol: url.protocol.replace(':', ''),
      host: url.hostname,
      port: url.port || (url.protocol === 'https:' ? '443' : '80'),
      path: url.pathname,
      method: 'GET',
      queryParams: {},
      parsedXML: null
    };

    // 解析 query parameters
    url.searchParams.forEach((value, key) => {
      result.queryParams[key] = value;
    });

    // 嘗試解析 XML 格式的 query string (如 TxnData=<ROWSET>...)
    for (const [key, value] of Object.entries(result.queryParams)) {
      if (value.includes('<ROWSET>') || value.includes('<row>') || value.includes('<ROW>')) {
        result.parsedXML = parseXMLQueryString(value);
        result.xmlParamKey = key;
        break;
      }
    }

    return result;
  } catch (error) {
    throw new Error(`Invalid URL: ${error.message}`);
  }
}

/**
 * 解析 XML query string
 * @param {string} xmlString - XML 格式的字串
 * @returns {object} 解析後的物件
 */
function parseXMLQueryString(xmlString) {
  try {
    // 解碼 URL 編碼的字串
    const decoded = decodeURIComponent(xmlString);

    // 簡單的 XML 標籤解析
    const result = {};
    const tagRegex = /<([^>]+)>([^<]*)<\/\1>/g;
    let match;

    while ((match = tagRegex.exec(decoded)) !== null) {
      const [, tag, content] = match;
      result[tag] = content;
    }

    // 如果有巢狀結構，嘗試解析 ROWSET
    if (decoded.includes('<ROWSET>')) {
      result.rows = [];
      const rowRegex = /<ROW>([\s\S]*?)<\/ROW>/g;
      let rowMatch;

      while ((rowMatch = rowRegex.exec(decoded)) !== null) {
        const rowContent = rowMatch[1];
        const row = {};
        let fieldMatch;

        const fieldRegex = /<([^>]+)>([^<]*)<\/\1>/g;
        while ((fieldMatch = fieldRegex.exec(rowContent)) !== null) {
          row[fieldMatch[1]] = fieldMatch[2];
        }

        if (Object.keys(row).length > 0) {
          result.rows.push(row);
        }
      }
    }

    return result;
  } catch (error) {
    return { raw: xmlString, error: error.message };
  }
}

/**
 * 解析 fetch 指令字串
 * @param {string} fetchCode - fetch 指令字串
 * @returns {object} 解析結果
 */
function parseFromFetch(fetchCode) {
  const result = {
    url: null,
    method: 'GET',
    headers: {},
    body: null,
    error: null
  };

  try {
    // 提取 URL
    const urlMatch = fetchCode.match(/(?:const url = ["']([^"']+)["']|fetch\(["']([^"']+)["']|fetch\((\w+))/);
    if (urlMatch) {
      result.url = urlMatch[1] || urlMatch[2] || null;
    }

    // 提取 method
    const methodMatch = fetchCode.match(/method:\s*["'](\w+)["']/);
    if (methodMatch) {
      result.method = methodMatch[1].toUpperCase();
    }

    // 提取 Content-Type
    const contentTypeMatch = fetchCode.match(/['"]Content-Type['"]:\s*["']([^"']+)["']/);
    if (contentTypeMatch) {
      result.headers['Content-Type'] = contentTypeMatch[1];
    }

    // 提取 Authorization
    const authMatch = fetchCode.match(/['"]Authorization['"]:\s*["`]Bearer\s+([^"`]+)["`]/);
    if (authMatch) {
      result.headers['Authorization'] = `Bearer ${authMatch[1]}`;
    }

    // 提取 body
    const bodyMatch = fetchCode.match(/body:\s*JSON\.stringify\(([\s\S]*?)\)/);
    if (bodyMatch) {
      try {
        // 嘗試解析 body 物件
        const bodyContent = bodyMatch[1].trim();
        // 簡單的物件解析（假設是標準的 JS 物件格式）
        const objMatch = bodyContent.match(/\{[\s\S]*\}/);
        if (objMatch) {
          result.body = parseJSObject(objMatch[0]);
        }
      } catch (e) {
        result.body = { raw: bodyMatch[1] };
      }
    }

    // 檢查是否有必要的 URL
    if (!result.url) {
      result.error = 'Could not extract URL from fetch code';
    }

    return result;
  } catch (error) {
    result.error = error.message;
    return result;
  }
}

/**
 * 簡單的 JS 物件字串解析
 * @param {string} objStr - 物件字串
 * @returns {object} 解析後的物件
 */
function parseJSObject(objStr) {
  try {
    // 移除註解和換行
    const cleaned = objStr
      .replace(/\/\/.*$/gm, '')
      .replace(/\n/g, '')
      .trim();

    // 使用 Function 建構式安全解析
    return new Function(`return (${cleaned})`)();
  } catch (error) {
    return { _parseError: error.message, _raw: objStr };
  }
}

/**
 * 從解析結果生成 Mock 規則
 * @param {object} parsedRequest - 解析後的請求資訊
 * @param {object} options - 額外選項
 * @returns {object} Mock 規則
 */
function generateMockRule(parsedRequest, options = {}) {
  const { method = 'GET', url, queryParams, headers, body, parsedXML } = parsedRequest;

  return {
    id: options.id || generateId(),
    method: method,
    url: url || (options.baseUrl || '') + (options.path || ''),
    enabled: options.enabled !== undefined ? options.enabled : true,
    statusCode: options.statusCode || 200,
    response: options.response || generateDefaultResponse(parsedRequest),
    headers: options.headers || { 'Content-Type': 'application/json' },
    delay: options.delay || 0,
    description: options.description || generateDescription(parsedRequest),
    metadata: {
      queryParams: queryParams || {},
      parsedXML: parsedXML || null,
      requestBody: body || null,
      originalHeaders: headers || {}
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

/**
 * 生成預設響應
 */
function generateDefaultResponse(parsedRequest) {
  if (parsedRequest.parsedXML) {
    return {
      status: 'success',
      message: 'Mock response for XML request',
      data: parsedRequest.parsedXML
    };
  }

  if (parsedRequest.body) {
    return {
      status: 'success',
      message: 'Request processed successfully',
      data: {
        ...parsedRequest.body,
        _mock: true,
        _timestamp: new Date().toISOString()
      }
    };
  }

  return {
    status: 'success',
    message: 'Mock response',
    data: {}
  };
}

/**
 * 生成描述
 */
function generateDescription(parsedRequest) {
  const parts = [];
  if (parsedRequest.method) parts.push(parsedRequest.method);
  if (parsedRequest.path) parts.push(parsedRequest.path);
  if (parsedRequest.parsedXML) parts.push('(XML)');
  return parts.join(' ') || 'Mock Rule';
}

/**
 * 生成唯一 ID
 */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

module.exports = {
  parseFromURL,
  parseFromFetch,
  parseXMLQueryString,
  generateMockRule,
  generateId
};
