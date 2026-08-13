import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { schemaApi } from '../services/api';

const DEFAULT_SCHEMA = JSON.stringify(
  {
    type: 'object',
    properties: {
      id: { type: 'number' },
      name: { type: 'string' }
    },
    required: ['id', 'name']
  },
  null,
  2
);

const SchemaList = () => {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<'json' | 'xml'>('json');
  const [schemaText, setSchemaText] = useState(DEFAULT_SCHEMA);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: schemas, isLoading } = useQuery({
    queryKey: ['schemas'],
    queryFn: schemaApi.list
  });

  const createMutation = useMutation({
    mutationFn: schemaApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schemas'] });
      setShowForm(false);
      setName('');
      setSchemaText(DEFAULT_SCHEMA);
      setFormError(null);
    },
    onError: (err: unknown) => {
      const message = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || '建立失敗';
      setFormError(message);
    }
  });

  const inferMutation = useMutation({
    mutationFn: (sample: unknown) => schemaApi.inferSchema(sample),
    onSuccess: (inferred) => {
      setSchemaText(JSON.stringify(inferred, null, 2));
      setFormError(null);
    },
    onError: () => setFormError('無法推斷 Schema，請檢查 JSON 資料格式')
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(schemaText);
    } catch {
      setFormError('Schema 不是有效的 JSON');
      return;
    }
    if (!name.trim()) {
      setFormError('請輸入 Schema 名稱');
      return;
    }
    createMutation.mutate({ name: name.trim(), type, schema: parsed });
  };

  const handleInfer = () => {
    const sample = prompt('貼上範例 JSON 資料以推斷 Schema：');
    if (!sample) return;
    try {
      inferMutation.mutate(JSON.parse(sample));
    } catch {
      setFormError('範例資料不是有效的 JSON');
    }
  };

  return (
    <div className="p-8">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Schema 管理</h1>
          <p className="text-gray-600 mt-2">管理用於驗證請求和響應的 Schema 定義</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          {showForm ? '取消' : '新增 Schema'}
        </button>
      </header>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm p-6 mb-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Schema 名稱 *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：UserResponse"
                className="w-full p-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">類型</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'json' | 'xml')}
                className="w-full p-2 border border-gray-300 rounded-lg"
              >
                <option value="json">JSON Schema</option>
                <option value="xml">XML</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-gray-700">Schema 定義（JSON）</label>
              <button
                type="button"
                onClick={handleInfer}
                disabled={inferMutation.isPending}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                {inferMutation.isPending ? '推斷中…' : '從範例資料推斷 ✨'}
              </button>
            </div>
            <textarea
              value={schemaText}
              onChange={(e) => setSchemaText(e.target.value)}
              className="w-full h-64 p-3 border border-gray-300 rounded-lg font-mono text-sm"
            />
          </div>

          {formError && <p className="text-sm text-red-600">{formError}</p>}

          <button
            type="submit"
            disabled={createMutation.isPending}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
          >
            {createMutation.isPending ? '儲存中…' : '儲存 Schema'}
          </button>
        </form>
      )}

      {isLoading ? (
        <div className="text-gray-600">載入中...</div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm p-6">
          {!schemas || schemas.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">尚無 Schema 定義</p>
              <p className="text-sm text-gray-400 mt-2">
                Schema 可用於驗證 API 請求和響應的格式正確性
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {schemas.map((schema) => (
                <div
                  key={schema.id || schema.$id}
                  className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {schema.name || schema.$id || schema.id}
                      </h3>
                      <p className="text-sm text-gray-500 mt-1">
                        類型：{schema.type === 'xml' ? 'XML' : 'JSON Schema'}
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs ${
                      schema.type === 'xml'
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-blue-100 text-blue-700'
                    }`}>
                      {schema.type === 'xml' ? 'XML' : 'JSON'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SchemaList;
