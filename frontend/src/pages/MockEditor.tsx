import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { mockRulesApi } from '../services/api';
import type { CreateMockRuleRequest } from '../types/api';

const MockEditor = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const fromType = searchParams.get('from');

  const [formData, setFormData] = useState<CreateMockRuleRequest>({
    method: 'GET',
    url: '',
    statusCode: 200,
    response: { status: 'success', message: 'Mock response', data: {} },
    headers: { 'Content-Type': 'application/json' },
    delay: 0,
    description: '',
    enabled: true
  });

  const [urlInput, setUrlInput] = useState('');
  const [fetchInput, setFetchInput] = useState('');
  const [activeTab, setActiveTab] = useState<'manual' | 'url' | 'fetch'>(
    fromType === 'url' ? 'url' : fromType === 'fetch' ? 'fetch' : 'manual'
  );

  // 編輯模式：載入現有規則
  const { data: existingRule } = useQuery({
    queryKey: ['mock-rule', id],
    queryFn: () => mockRulesApi.get(id!),
    enabled: !!id
  });

  useEffect(() => {
    if (existingRule) {
      setFormData({
        method: existingRule.method,
        url: existingRule.url,
        statusCode: existingRule.statusCode,
        response: existingRule.response,
        headers: existingRule.headers,
        delay: existingRule.delay,
        description: existingRule.description,
        enabled: existingRule.enabled
      });
    }
  }, [existingRule]);

  // 創建/更新 mutation
  const createMutation = useMutation({
    mutationFn: mockRulesApi.create,
    onSuccess: () => {
      navigate('/mock');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, rule }: { id: string; rule: Partial<CreateMockRuleRequest> }) =>
      mockRulesApi.update(id, rule),
    onSuccess: () => {
      navigate('/mock');
    }
  });

  // 從 URL 生成
  const generateFromURLMutation = useMutation({
    mutationFn: mockRulesApi.generateFromURL,
    onSuccess: (data) => {
      setFormData({
        method: data.method,
        url: data.url,
        statusCode: data.statusCode,
        response: data.response,
        headers: data.headers,
        delay: data.delay,
        description: data.description,
        enabled: data.enabled
      });
      setActiveTab('manual');
    }
  });

  // 從 Fetch 生成
  const generateFromFetchMutation = useMutation({
    mutationFn: mockRulesApi.generateFromFetch,
    onSuccess: (data) => {
      setFormData({
        method: data.method,
        url: data.url,
        statusCode: data.statusCode,
        response: data.response,
        headers: data.headers,
        delay: data.delay,
        description: data.description,
        enabled: data.enabled
      });
      setActiveTab('manual');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (id) {
      updateMutation.mutate({ id, rule: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleGenerateFromURL = () => {
    if (!urlInput) return;
    generateFromURLMutation.mutate({
      url: urlInput,
      method: formData.method
    });
  };

  const handleGenerateFromFetch = () => {
    if (!fetchInput) return;
    generateFromFetchMutation.mutate({
      code: fetchInput
    });
  };

  return (
    <div className="p-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">
          {id ? '編輯 Mock 規則' : '新增 Mock 規則'}
        </h1>
      </header>

      {/* Tabs */}
      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setActiveTab('manual')}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'manual'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-600 hover:bg-gray-50'
          }`}
        >
          手動設定
        </button>
        <button
          onClick={() => setActiveTab('url')}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'url'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-600 hover:bg-gray-50'
          }`}
        >
          從 URL 生成 🔗
        </button>
        <button
          onClick={() => setActiveTab('fetch')}
          className={`px-4 py-2 rounded-lg ${
            activeTab === 'fetch'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-600 hover:bg-gray-50'
          }`}
        >
          從 Fetch 生成 📝
        </button>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Left Panel */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          {activeTab === 'url' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">從 HTTP URL 生成 Mock</h3>
              <p className="text-sm text-gray-600 mb-4">
                輸入完整的 HTTP URL，系統會自動解析參數並生成 Mock 規則。
              </p>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  HTTP URL
                </label>
                <textarea
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://example.com/api?param1=value1&amp;param2=value2"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  rows={5}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  HTTP 方法
                </label>
                <select
                  value={formData.method}
                  onChange={(e) => setFormData({ ...formData, method: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-lg"
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="DELETE">DELETE</option>
                  <option value="PATCH">PATCH</option>
                </select>
              </div>

              <button
                onClick={handleGenerateFromURL}
                disabled={generateFromURLMutation.isPending}
                className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
              >
                {generateFromURLMutation.isPending ? '生成中...' : '生成 Mock 規則'}
              </button>

              {generateFromURLMutation.data && (
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-green-700 text-sm">✓ 已成功生成 Mock 規則</p>
                  <p className="text-xs text-green-600 mt-1">
                    解析到 {Object.keys(generateFromURLMutation.data.metadata.queryParams || {}).length} 個查詢參數
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'fetch' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">從 Fetch 指令生成 Mock</h3>
              <p className="text-sm text-gray-600 mb-4">
                貼上您的 fetch 指令，系統會自動解析 URL、headers 和 body。
              </p>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fetch 指令
                </label>
                <textarea
                  value={fetchInput}
                  onChange={(e) => setFetchInput(e.target.value)}
                  placeholder="fetch(url, { method: 'POST', headers: {...}, body: JSON.stringify({...}) })"
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
                  rows={10}
                />
              </div>

              <button
                onClick={handleGenerateFromFetch}
                disabled={generateFromFetchMutation.isPending}
                className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
              >
                {generateFromFetchMutation.isPending ? '解析中...' : '解析並生成 Mock'}
              </button>

              {generateFromFetchMutation.data && (
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-green-700 text-sm">✓ 已成功生成 Mock 規則</p>
                  <p className="text-xs text-green-600 mt-1">
                    URL: {generateFromFetchMutation.data.url}
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'manual' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    HTTP 方法 *
                  </label>
                  <select
                    value={formData.method}
                    onChange={(e) => setFormData({ ...formData, method: e.target.value })}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                    required
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="DELETE">DELETE</option>
                    <option value="PATCH">PATCH</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    狀態碼
                  </label>
                  <input
                    type="number"
                    value={formData.statusCode}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      setFormData({ ...formData, statusCode: Number.isFinite(v) ? v : 200 });
                    }}
                    className="w-full p-2 border border-gray-300 rounded-lg"
                    min="100"
                    max="599"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  URL *
                </label>
                <input
                  type="text"
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  placeholder="https://api.example.com/endpoint"
                  className="w-full p-2 border border-gray-300 rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  描述
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Mock 規則描述"
                  className="w-full p-2 border border-gray-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  延遲 (毫秒)
                </label>
                <input
                  type="number"
                  value={formData.delay}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    setFormData({ ...formData, delay: Number.isFinite(v) ? v : 0 });
                  }}
                  className="w-full p-2 border border-gray-300 rounded-lg"
                  min="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  響應頭
                </label>
                <textarea
                  value={JSON.stringify(formData.headers, null, 2)}
                  onChange={(e) => {
                    try {
                      setFormData({ ...formData, headers: JSON.parse(e.target.value) });
                    } catch {}
                  }}
                  className="w-full p-2 border border-gray-300 rounded-lg font-mono text-sm"
                  rows={3}
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
                >
                  {createMutation.isPending || updateMutation.isPending ? '儲存中...' : '儲存'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/mock')}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  取消
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right Panel - Response */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold mb-4">響應內容</h3>

          <textarea
            value={JSON.stringify(formData.response, null, 2)}
            onChange={(e) => {
              try {
                setFormData({ ...formData, response: JSON.parse(e.target.value) });
              } catch {}
            }}
            className="w-full h-96 p-3 border border-gray-300 rounded-lg font-mono text-sm"
            placeholder='{"status": "success", "data": {}}'
          />

          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">預覽</h4>
            <pre className="text-xs text-blue-800 overflow-auto max-h-40">
              {JSON.stringify(formData.response, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MockEditor;
