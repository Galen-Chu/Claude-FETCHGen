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
- **請求歷史** - 自動攔截並記錄所有經過代理的請求與回應，供事後檢視

## 🚀 快速開始

> 需求：Node.js >= 20.19（前端使用 Vite 7）。後端本身僅需 Node >= 18。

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

### 環境變數

可建立 `.env`（參考 `.env.example`）：

| 變數 | 預設 | 說明 |
|------|------|------|
| `PORT` | `3001` | 後端服務埠號 |
| `FETCHGEN_ALLOW_PRIVATE_TARGETS` | `false` | 是否允許代理指向私網／保留網段（本機開發連內網服務時設 `true`） |
| `FETCHGEN_CORS_ORIGIN` | `*` | CORS 允許的來源，逗號分隔；留空或 `*` 代表允許全部 |
| `FETCHGEN_API_URL` | `/api` | （CLI）後端 API 位址 |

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
│       ├── pages/        # 頁面元組件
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

## 🔐 安全性

- **安全的 fetch 解析**：`generate/from-fetch` �� AST（acorn）解析物件字面量，只允許純資料節點（物件／陣列／字面量／負數），任何成員存取、函式呼叫或識別字都會被拒絕，避免任意程式碼執行（RCE）。
- **SSRF 防護**：代理預設拒絕指向私網／保留網段（RFC1918、link-local、雲端 metadata 端點、localhost 等）的目標。本機開發需要連內網服務時，設定 `FETCHGEN_ALLOW_PRIVATE_TARGETS=true`。
- **可設定 CORS**：透過 `FETCHGEN_CORS_ORIGIN` 限制允許的來源。
- **嚴格 Schema 驗證**：AJV 採 `coerceTypes: false`，不自動轉換型別以反映真實的驗證結果。

## 🛠️ 開發

```bash
# 後端開發（熱重載）
cd backend && npm run dev

# 前端開發（熱重載）
cd frontend && npm run dev

# 建構前端
cd frontend && npm run build
```

### 測試

```bash
# 後端單元測試（Vitest）— 包含安全回歸測試（RCE / ReDoS / mock 查找）
npm test

# 前端建構（含 TypeScript 型別檢查）
npm run build
```

## 📝 License

MIT

## 👤 作者

Galen-Chu

---

Made with ❤️ for API testing
