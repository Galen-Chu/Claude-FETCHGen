const express = require('express');
const cors = require('cors');
const proxyRoutes = require('./routes/proxy');
const mockRoutes = require('./routes/mock');
const testRoutes = require('./routes/test');
const { requestLogger } = require('./middleware/logger');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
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
