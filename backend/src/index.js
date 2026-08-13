const express = require('express');
const cors = require('cors');
const proxyRoutes = require('./routes/proxy');
const mockRoutes = require('./routes/mock');
const testRoutes = require('./routes/test');
const { requestLogger } = require('./middleware/logger');

const app = express();
const PORT = process.env.PORT || 3001;

// CORS：可透過 FETCHGEN_CORS_ORIGIN 設定允許的來源（逗號分隔），預設允許全部（本機開發）
const corsOrigin = process.env.FETCHGEN_CORS_ORIGIN;
const corsOptions = corsOrigin && corsOrigin !== '*'
  ? { origin: corsOrigin.split(',').map((s) => s.trim()) }
  : {};
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// API 路由
app.use('/api/proxy', proxyRoutes);
app.use('/api/mock', mockRoutes);
app.use('/api/test', testRoutes);

// 健康檢查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 給前端（經過 /api 前綴）使用的健康檢查別名
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 首頁
app.get('/', (req, res) => {
  res.json({
    name: 'Claude-FETCHGen API Test Tool',
    version: '1.0.0',
    endpoints: {
      proxy: '/api/proxy/* - 攔截並轉發請求',
      mock: '/api/mock/* - 模擬響應',
      test: '/api/test/* - 測試相關功能'
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📝 API Docs: http://localhost:${PORT}/`);
});
