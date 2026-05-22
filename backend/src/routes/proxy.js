const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const router = express.Router();
const { requestStore, mockRules } = require('../middleware/logger');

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

  // 檢查是否有 mock 規則
  const mockKey = `${req.method}:${targetUrl}`;
  const mockRule = mockRules.get(mockKey) || mockRules.get(`*:${targetUrl}`);

  if (mockRule && mockRule.enabled) {
    console.log(`🎭 Using mock rule: ${mockKey}`);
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
      // 記錄即將發送的請求
      console.log(`📤 Proxying ${req.method} request to: ${targetUrl}`);
    },
    onProxyRes: (proxyRes, req, res) => {
      // 記錄響應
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
