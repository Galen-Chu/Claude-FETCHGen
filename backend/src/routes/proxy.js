const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const router = express.Router();
const { requestStore, findMockRule, getRequestStore } = require('../middleware/logger');

/**
 * 判斷目標 URL 是否指向內部/保留網段（SSRF 防護）
 * 可透過環境變數 FETCHGEN_ALLOW_PRIVATE_TARGETS=true 關閉（僅限本地開發）
 */
function isDisallowedTarget(urlString) {
  let parsed;
  try {
    parsed = new URL(urlString);
  } catch {
    return true;
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|]$/g, '');

  // 雲端 metadata 端點與本機
  if (host === '169.254.169.254' || host === 'metadata.google.internal' ||
      host === 'localhost' || host === '::1') {
    return true;
  }

  // IPv4 保留���段
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = +ipv4[1];
    const b = +ipv4[2];
    if (a === 0 || a === 10 || a === 127) return true;          // 本機/私網
    if (a === 169 && b === 254) return true;                      // link-local / metadata
    if (a === 172 && b >= 16 && b <= 31) return true;            // 私網
    if (a === 192 && b === 168) return true;                      // 私網
    if (a >= 224) return true;                                    // multicast / reserved
  }

  // 內部主機名稱
  if (/\.local$|\.internal$|\.corp$/i.test(host)) return true;

  return false;
}

const ALLOW_PRIVATE = process.env.FETCHGEN_ALLOW_PRIVATE_TARGETS === 'true';

// ========== 請求歷史紀錄（須註冊在 catch-all 之前）==========

/**
 * GET /api/proxy/requests
 * 獲取已記錄的請求歷史
 */
router.get('/requests', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 100, 1000);
  const requests = getRequestStore().slice(0, limit);

  res.json({
    success: true,
    count: requests.length,
    data: requests
  });
});

/**
 * GET /api/proxy/requests/:id
 * 獲取單一請求紀錄
 */
router.get('/requests/:id', (req, res) => {
  const record = requestStore.get(req.params.id);
  if (!record) {
    return res.status(404).json({ success: false, error: 'Request not found' });
  }
  res.json({ success: true, data: record });
});

/**
 * DELETE /api/proxy/requests
 * 清除所有請求紀錄
 */
router.delete('/requests', (req, res) => {
  const count = requestStore.size;
  requestStore.clear();
  res.json({ success: true, message: `Cleared ${count} request records` });
});

// ========== 通用代理（catch-all，須放在最後）==========

/**
 * 通用代理路由
 * 將請求轉發到目標 API 並記錄
 */
router.all('*', async (req, res, next) => {
  const targetUrl = req.query.target || req.headers['x-target-url'];

  if (!targetUrl) {
    return res.status(400).json({
      error: 'Missing target URL',
      message: 'Please provide target URL via query parameter "?target=" or header "X-Target-Url"'
    });
  }

  // SSRF 防護
  if (!ALLOW_PRIVATE && isDisallowedTarget(targetUrl)) {
    return res.status(403).json({
      error: 'Blocked target',
      message: `Target "${targetUrl}" resolves to a private/reserved address. Set FETCHGEN_ALLOW_PRIVATE_TARGETS=true to override (local dev only).`,
      target: targetUrl
    });
  }

  // 檢查是否有符合的 mock 規則（遍歷比對 method + url）
  const mockRule = findMockRule(req.method, targetUrl);

  if (mockRule) {
    console.log(`🎭 Using mock rule: ${mockRule.id} for ${req.method} ${targetUrl}`);

    // 模��延遲
    if (mockRule.delay && mockRule.delay > 0) {
      await new Promise((resolve) => setTimeout(resolve, mockRule.delay));
    }

    // 套用自訂 headers
    if (mockRule.headers) {
      Object.entries(mockRule.headers).forEach(([k, v]) => res.set(k, v));
    }

    return res.status(mockRule.statusCode || 200).json(mockRule.response);
  }

  // 使用 proxy middleware
  const proxy = createProxyMiddleware({
    target: targetUrl,
    changeOrigin: true,
    pathRewrite: {
      [`^/api/proxy`]: ''
    },
    onProxyReq: (proxyReq, req) => {
      console.log(`📤 Proxying ${req.method} request to: ${targetUrl}`);
    },
    onProxyRes: (proxyRes, req, res) => {
      console.log(`📥 Received response: ${proxyRes.statusCode} from: ${targetUrl}`);
    },
    onError: (err, req, res) => {
      console.error(`❌ Proxy error:`, err.message);
      res.status(500).json({
        error: 'Proxy error',
        message: err.message,
        target: targetUrl
      });
    }
  });

  proxy(req, res, next);
});

module.exports = router;
