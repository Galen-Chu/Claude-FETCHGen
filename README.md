# Claude-FETCHGen

**API 串接測試工具** - 攔截請求、模擬響應、驗證規格

一個專為前後端聯調測試設計的 API 測試工具，支持從真實 HTTP 請求和 fetch 指令自動生成 Mock 規則。

## ✨ 功能特色

### 🔥 核心功能
- **自動生成 Mock** - 從 HTTP URL 或 fetch 指令自動生成 Mock 規則
- **類推生成** - 從現有規則推導相似 API 的 Mock 規則
- **Schema 驗證** - JSON/XML Schema 驗證請求和響應格式
- **測試執行** - 組織測試套件並自動執行

### 📱 多介面支持
- **Web 介面** - 現代化的 React 前端，可視化操作
- **CLI 工具** - 命令列介面，方便腳本化和 CI/CD 整合

## 🚀 快速開始

### 安裝依賴

```bash
# 安裝所有依賴（根目錄 + 後端 + 前端 + CLI）
npm run install:all
```

### 啟動服務

```bash
# 同時啟動後端和前端
npm run dev

# 或分別啟動
npm run backend  # http://localhost:3001
npm run frontend # http://localhost:5173
```

## 📖 使用範例

### 從 HTTP URL 生成 Mock

```bash
curl -X POST http://localhost:3001/api/mock/generate/from-url \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://api.example.com/users?page=1&limit=10",
    "method": "GET"
  }'
```

### 從 Fetch 指令生成 Mock

```bash
curl -X POST http://localhost:3001/api/mock/generate/from-fetch \
  -H "Content-Type: application/json" \
  -d '{
    "code": "fetch(url, { method: \"POST\", headers: {\"Content-Type\": \"application/json\"}, body: JSON.stringify({name: \"test\"}) })"
  }'
```

### CLI 工具使用

```bash
cd cli

# 列出所有 Mock 規則
node bin/fetchgen.js mock list

# 從 URL 生成 Mock
node bin/fetchgen.js mock generate-from-url "https://api.example.com/users"

# 添加新規則
node bin/fetchgen.js mock add "https://api.example.com/users" -X GET

# 刪除規則
node bin/fetchgen.js mock remove <rule-id>
```

## 🏗️ 專案結構

```
Claude-FETCHGen/
├── backend/              # Express.js 後端 API
│   └── src/
│       ├── routes/       # API 路由 (proxy, mock, test)
│       ├── middleware/   # 中間件 (logger, validator)
│       └── utils/        # 工具函數 (requestParser, mockGenerator)
├── frontend/             # React + Vite 前端
│   └── src/
│       ├── pages/        # 頁面���件
│       ├── components/   # 共用組件
│       ├── services/     # API 客戶端
│       └── types/        # TypeScript 類型
├── cli/                  # 命令列工具
│   ├── bin/             # CLI 入口
│   └── commands/        # CLI 命令實作
└── package.json         # 根目錄配置
```

## 📚 API 文檔

### Mock 規則管理

| 方法 | 端點 | 說明 |
|------|------|------|
| GET | `/api/mock/rules` | 獲取所有規則 |
| POST | `/api/mock/rules` | 創建新規則 |
| PUT | `/api/mock/rules/:id` | 更新規則 |
| DELETE | `/api/mock/rules/:id` | 刪除規則 |
| PATCH | `/api/mock/rules/:id/toggle` | 啟用/停用規則 |

### 自動生成

| 方法 | 端點 | 說明 |
|------|------|------|
| POST | `/api/mock/generate/from-url` | 從 HTTP URL 生成 |
| POST | `/api/mock/generate/from-fetch` | 從 fetch 指令生成 |
| POST | `/api/mock/generate/similar` | 類推生成相似規則 |

### Schema 驗證

| 方法 | 端點 | 說明 |
|------|------|------|
| GET | `/api/test/schemas` | 獲取所有 Schema |
| POST | `/api/test/schemas` | 創建 Schema |
| POST | `/api/test/validate` | 驗證資料符合 Schema |

## 🛠️ 開發

```bash
# 後端開發（熱重載）
cd backend && npm run dev

# 前端開發（熱重載）
cd frontend && npm run dev

# 建構前端
cd frontend && npm run build
```

## 📝 License

MIT

## 👤 作者

Galen-Chu

---

Made with ❤️ for API testing
