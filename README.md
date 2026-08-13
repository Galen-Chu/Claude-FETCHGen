<div align="center">

# Claude-FETCHGen

**API 串接測試工具 — 攔截請求、模擬響應、驗證規格**
**An API integration testing tool — intercept requests, mock responses, validate specs.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Node](https://img.shields.io/badge/Node.js-%3E%3D20.19-green.svg)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-4.x-000000.svg)](https://expressjs.com)
[![React](https://img.shields.io/badge/React-19-61DAFB.svg)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF.svg)](https://vite.dev)
[![Tests](https://img.shields.io/badge/tests-20%20passed-brightgreen.svg)](./backend/test)

[Features](#-功能特色--features) · [Architecture](#-系統架構--architecture) · [Project Structure](#-專案結構--project-structure) · [Quick Start](#-快速開始--quick-start) · [API](#-api-文件--api-reference) · [Security](#-安全性--security)

</div>

---

> **🌐 語言 / Language：** [繁體中文](#-功能特色--features) ｜ [English](#features-1)
> 本文件為繁體中文／英文雙語版本，每個段落皆提供兩種語言。
> This README is bilingual (Traditional Chinese / English); each section is provided in both languages.

---

## ✨ 功能特色 / Features

**中文** · Claude-FETCHGen 是一套專為前後端聯調測試設計的工具，能攔截請求、模擬回應，並自動從真實 HTTP URL 或 `fetch` 指令生成 Mock 規則。

**English** · Claude-FETCHGen is a tool built for front-end / back-end integration testing. It intercepts requests, mocks responses, and auto-generates mock rules from real HTTP URLs or `fetch` snippets.

### 🔥 核心功能 / Core

| | 中文 | English |
|---|------|---------|
| 🎭 **自動生成 Mock** | 從 HTTP URL 或 fetch 指令自動生成 Mock 規則 | Auto-generate mock rules from an HTTP URL or a `fetch` snippet |
| 🔁 **類推生成** | 從現有規則推導相似 API 的 Mock 規則 | Derive mock rules for similar APIs from an existing rule |
| 📋 **Schema 驗證** | JSON / XML Schema 驗證請求與回應格式 | Validate request/response shapes with JSON / XML schemas |
| ▶️ **測試執行** | 組織��試套件並實際發送請求、比對結果 | Organize test suites that make real requests and assert results |
| 📨 **請求歷史** | 自動攔截並記錄所有經過代理的請求與回應 | Automatically record every proxied request/response for later review |

### 📱 多介面 / Interfaces

- **Web 介面 / Web UI** — 現代化的 React 前端，可視化操作 · A modern React frontend for visual operation.
- **CLI 工具 / CLI** — 命令列介面，方便腳本化與 CI/CD 整合 · A command-line tool for scripting and CI/CD integration.
- **REST API** — 所有功能皆可透過 HTTP API 取用 · Every feature is available over HTTP.

---

## 🏗️ 系統架構 / Architecture

**中文** · 瀏覽器或 CLI 透過 REST API 與後端（Express）溝通；開發時前端經由 Vite proxy 將 `/api` 轉發至後端。代理路由會先比對 Mock 規則，命中則直接回傳 Mock；未命中則經 SSRF 防護檢查後轉發至目標 API。所有請求／回應皆由 Logger 記錄為「請求歷史」。

**English** · The browser or CLI talks to the Express backend over REST; in development the Vite dev server proxies `/api` to the backend. The proxy route first matches against mock rules — on a hit it returns the mock directly; on a miss it runs the SSRF guard and forwards to the target API. Every request/response is recorded by the logger as "request history".

```mermaid
flowchart TD
    Client(["🖥️ Browser · CLI · curl<br/>客戶端 Client"])

    subgraph FE["🎨 Frontend — Vite + React · :5173"]
        UI["Web UI<br/>Dashboard / Mock / Requests / Schema / Test"]
    end

    subgraph BE["⚙️ Backend — Express · :3001"]
        MW["📝 Request Logger<br/>請求記錄 → 請求歷史 Request history"]
        Router["🔀 API Router<br/>/api/proxy · /api/mock · /api/test"]
        Proxy["🛡️ Proxy + SSRF Guard<br/>代理 + SSRF 防護"]
        Match{"🎭 Mock 規則符合?<br/>rule match?"}
        Store[("🗄️ Mock Rules<br/>記憶體 in-memory")]
        Gen["🪄 Mock Generator<br/>from-url / from-fetch (safe AST) / similar"]
        Test["▶️ Test Runner<br/>發送請求 + 狀態碼/Schema 驗證"]
    end

    Upstream[("🌐 Target API<br/>目標 API")]

    Client -->|"REST /api"| UI
    UI -->|"Vite proxy"| Router
    Client -->|"CLI / curl"| Router
    Router --> MW
    Router --> Proxy
    Proxy --> Match
    Match -->|"Yes 是"| Store
    Store -->|"return mock 回傳 Mock"| Client
    Match -->|"No 否"| Upstream
    Upstream -->|"response 回應"| Proxy
    Proxy --> MW
    Router --> Gen
    Gen --> Store
    Router --> Test
    Test --> Upstream
```

**請求流程 / Request flow：**

1. **客戶端** 發送請求 → **API Router** 依路徑分派。 / A **client** sends a request → the **API Router** dispatches by path.
2. **Request Logger** 記錄請求與回應（供「請求歷史」查詢）。 / The **Request Logger** records the request and response (queryable as "request history").
3. **Proxy** 以 `method + url` 比對 Mock 規則：命中 → 回傳 Mock（可含延遲與自訂標頭）。 / The **Proxy** matches mock rules by `method + url`: a hit returns the mock (with optional delay & custom headers).
4. 未命中 → **SSRF 防護** 檢查目標 → 轉發至 **目標 API**。 / A miss runs the **SSRF guard** check and forwards to the **Target API**.

---

## 📁 專案結構 / Project Structure

**中文** · 採用 monorepo，分為 `backend`（Express API）、`frontend`（React + Vite）、`cli`（命令列工具）。
**English** · A monorepo split into `backend` (Express API), `frontend` (React + Vite), and `cli` (command-line tool).

```
Claude-FETCHGen/
├── .github/
│   └── workflows/
│       └── ci.yml                  # CI pipeline · install + test + build / CI 流程
├── backend/                        # Express API server / 後端 API
│   ├── src/
│   │   ├── index.js                # App entry & route mounting / 應用進入點與路由掛載
│   │   ├── middleware/
│   │   │   ├── logger.js           # Request logging + mock-rule store + findMockRule
│   │   │   └── validator.js        # AJV schema validation & schema store
│   │   ├── routes/
│   │   │   ├── proxy.js            # Proxy + SSRF guard + request history
│   │   │   ├── mock.js             # Mock rule CRUD + auto-generation
│   │   │   └── test.js             # Schema CRUD + real test execution
│   │   └── utils/
│   │       ├── requestParser.js    # URL/fetch parsing + safe AST evaluator
│   │       └── mockGenerator.js    # Similar-rule generation + suggestions
│   └── test/                       # Vitest unit tests / 單元測試
│       ├── parser.test.js          # Safe-parser & RCE regression tests
│       ├── mockGenerator.test.js   # Literal-replace & ReDoS regression tests
│       └── store.test.js           # findMockRule (mock-lookup) regression tests
├── frontend/                       # React + Vite + TypeScript UI / 前端
│   └── src/
│       ├── main.tsx · App.tsx      # Entry & routing / 進入點與路由
│       ├── components/
│       │   └── Layout.tsx          # Sidebar layout / 側欄版型
│       ├── pages/                  # Dashboard · MockList · MockEditor ·
│       │                           # Requests · SchemaList · TestRunner
│       ├── services/
│       │   └── api.ts              # Axios API clients / API 客戶端
│       └── types/
│           └── api.ts              # TypeScript type definitions / 型別定義
├── cli/                            # Node.js CLI / 命令列工具
│   ├── bin/fetchgen.js             # CLI entry / 進入點
│   └── commands/                   # mock · proxy · test commands / 命令實作
├── .env.example                    # Sample environment config / 環境變數範本
├── LICENSE                         # MIT License / 授權條款
└── package.json                    # Root scripts: install:all · dev · test · build
```

> 鎖檔（`package-lock.json`）已提交於各 workspace，為求精簡未列於上圖。
> Lockfiles (`package-lock.json`) are committed in each workspace but omitted above for clarity.

---

## 🚀 快速開始 / Quick Start

> **需求 / Requirements：** Node.js **>= 20.19**（前端使用 Vite 7）。後端本身僅需 Node >= 18。
> Node.js **>= 20.19** (the frontend uses Vite 7). The backend alone only needs Node >= 18.

### 安裝 / Install

```bash
# 安裝所有依賴（根目錄 + 後端 + 前端 + CLI）
# Install all dependencies (root + backend + frontend + CLI)
npm run install:all
```

### 啟動 / Run

```bash
# 同時啟動後端與前端 / Start backend + frontend together
npm run dev

# 或分別啟動 / Or start them separately
npm run backend   # http://localhost:3001
npm run frontend  # http://localhost:5173
```

### 環境變數 / Environment Variables

建立 `.env`（參考 `.env.example`）／ Create a `.env` (see `.env.example`):

| 變數 / Variable | 預設 / Default | 說明 / Description |
|------|------|------|
| `PORT` | `3001` | 後端服務埠號 · Backend server port |
| `FETCHGEN_ALLOW_PRIVATE_TARGETS` | `false` | 允許代理指向私網／保留網段（本機連內網服務時設 `true`）· Allow proxying to private/reserved targets (set `true` for local internal services) |
| `FETCHGEN_CORS_ORIGIN` | `*` | CORS 允許來源（逗號分隔）；留空或 `*` 代表允許全部 · Allowed CORS origins (comma-separated); blank or `*` = all |
| `FETCHGEN_API_URL` | `/api` | （CLI）後端 API 位址 · (CLI) backend API base URL |

---

## 📖 使用範例 / Usage Examples

### 從 HTTP URL 生成 Mock / Generate a mock from a URL

```bash
curl -X POST http://localhost:3001/api/mock/generate/from-url \
  -H "Content-Type: application/json" \
  -d '{ "url": "https://api.example.com/users?page=1&limit=10", "method": "GET" }'
```

### 從 Fetch 指令生成 Mock / Generate a mock from a `fetch` snippet

```bash
curl -X POST http://localhost:3001/api/mock/generate/from-fetch \
  -H "Content-Type: application/json" \
  -d '{ "code": "fetch(\"https://api.example.com/users\", { method: \"POST\", body: JSON.stringify({name: \"test\"}) })" }'
```

### 透過代理發送請求 / Send a request through the proxy

```bash
# 命中 Mock 規則時回傳 Mock；否則轉發至目標 API
# Returns a mock if a rule matches; otherwise forwards to the target API
curl "http://localhost:3001/api/proxy/?target=https://api.example.com/users"
```

### CLI 工具 / CLI

```bash
cd cli

node bin/fetchgen.js mock list                                  # 列出所有規則 / list rules
node bin/fetchgen.js mock generate-from-url "https://api.example.com/users"
node bin/fetchgen.js mock add "https://api.example.com/users" -X GET
node bin/fetchgen.js mock remove <rule-id>                       # 刪除規則 / remove a rule
node bin/fetchgen.js test run <suite-id>                         # 執行測試套件 / run a suite
```

---

## 📚 API 文件 / API Reference

### Mock 規則管理 / Mock Rule Management

| 方法 / Method | 端點 / Endpoint | 說明 / Description |
|------|------|------|
| GET | `/api/mock/rules` | 取得所有規則 · List all rules |
| POST | `/api/mock/rules` | 建立新規則 · Create a rule |
| PUT | `/api/mock/rules/:id` | 更新規則 · Update a rule |
| DELETE | `/api/mock/rules/:id` | 刪除規�� · Delete a rule |
| DELETE | `/api/mock/rules` | 清除所有規則 · Clear all rules |
| PATCH | `/api/mock/rules/:id/toggle` | 啟用／停用規則 · Enable/disable a rule |
| GET | `/api/mock/export` · POST `/api/mock/import` | 匯出／匯入規則 · Export/import rules |

### 自動生成 / Auto-Generation

| 方法 / Method | 端點 / Endpoint | 說明 / Description |
|------|------|------|
| POST | `/api/mock/generate/from-url` | 從 HTTP URL 生成 · Generate from an HTTP URL |
| POST | `/api/mock/generate/from-fetch` | 從 `fetch` 指令生成（安全 AST 解析）· Generate from a `fetch` snippet (safe AST parsing) |
| POST | `/api/mock/generate/similar` | 類推生成相似規則 · Generate similar rules by analogy |

### 代理與請求歷史 / Proxy & Request History

| 方法 / Method | 端點 / Endpoint | 說明 / Description |
|------|------|------|
| ALL | `/api/proxy/?target=<url>` | 代理轉發（含 SSRF 防護）· Proxy forward (with SSRF guard) |
| GET | `/api/proxy/requests` | 取得請求歷史 · List request history |
| GET | `/api/proxy/requests/:id` | 取得單一請求紀錄 · Get a single request record |
| DELETE | `/api/proxy/requests` | 清除請求歷史 · Clear request history |

### Schema 驗證與測試 / Schema Validation & Testing

| 方法 / Method | 端點 / Endpoint | 說明 / Description |
|------|------|------|
| GET · POST | `/api/test/schemas` · `/api/test/schemas/:id` | Schema CRUD |
| POST | `/api/test/validate` | 驗證資料是否符合 Schema · Validate data against a schema |
| POST | `/api/test/infer-schema` | 從 JSON 資料推斷 Schema · Infer a schema from sample data |
| GET · POST | `/api/test/suites` · `/api/test/suites/:id/run` | 測試套件管理與執行 · Test suite management & execution |
| GET | `/api/test/reports` · `/api/test/reports/:id` | 測試報告 · Test reports |

---

## 🔐 安全性 / Security

- **安全的 fetch 解析 / Safe fetch parsing** — `generate/from-fetch` 以 AST（acorn）解析物件字面量，只允許純資料節點（物件／陣列／字面量／負數），任何成員存取、函式呼叫或識別字都會被拒絕，避免任意程式碼執行（RCE）。
  The `generate/from-fetch` endpoint parses object literals via an AST (acorn). Only data nodes (objects / arrays / literals / negative numbers) are allowed; member access, calls and identifiers are rejected, preventing arbitrary code execution (RCE).
- **SSRF 防護 / SSRF protection** — 代理預設拒絕指向私網／保留網段（RFC1918、link-local、雲端 metadata 端點、localhost 等）的目標。本機開發連內網服務時設定 `FETCHGEN_ALLOW_PRIVATE_TARGETS=true`。
  The proxy rejects private/reserved targets (RFC1918, link-local, cloud metadata endpoints, localhost) by default. Set `FETCHGEN_ALLOW_PRIVATE_TARGETS=true` for local internal services.
- **可設定 CORS / Configurable CORS** — 透過 `FETCHGEN_CORS_ORIGIN` 限制允許的來源。 Restrict allowed origins via `FETCHGEN_CORS_ORIGIN`.
- **嚴格 Schema 驗證 / Strict schema validation** — AJV 採 `coerceTypes: false`，不自動轉換型別以反映真實結果。 AJV runs with `coerceTypes: false` so validation reflects the real data without silent coercion.

---

## 🛠️ 開發與測試 / Development & Testing

```bash
# 後端開發（熱重載）/ Backend dev (hot reload)
cd backend && npm run dev

# 前端開發（熱重載）/ Frontend dev (hot reload)
cd frontend && npm run dev

# 建構前端（含 TypeScript 型別檢查）/ Build the frontend (with TS type-check)
cd frontend && npm run build
```

### 測試 / Tests

```bash
# 後端單元測試（Vitest）— 含安全回歸測試（RCE / ReDoS / mock 查找）
# Backend unit tests (Vitest) — incl. security regressions (RCE / ReDoS / mock lookup)
npm test

# 前端建構 / Frontend build
npm run build
```

---

## 🤝 技術棧 / Tech Stack

| 層級 / Layer | 技術 / Technology |
|------|------|
| Backend | Express 4 · AJV · http-proxy-middleware · acorn · uuid |
| Frontend | React 19 · Vite 7 · TypeScript · TanStack Query 5 · React Router 7 · Tailwind CSS 3 · Zustand |
| CLI | Node.js · Commander · Axios · Chalk · Ora |
| Testing / CI | Vitest 4 · GitHub Actions |

---

## 📝 授權 / License

本專案以 **MIT License** 授權 — 詳見 [LICENSE](./LICENSE)。
This project is licensed under the **MIT License** — see [LICENSE](./LICENSE).

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

---

## 👤 作者 / Author

**Galen-Chu**

---

<div align="center">

Made with ❤️ for API testing · 用 ❤️ 為 API 測試而造

</div>
