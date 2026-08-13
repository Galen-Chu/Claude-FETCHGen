import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { requestsApi } from '../services/api';
import type { RequestRecord } from '../types/api';

const Requests = () => {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<RequestRecord | null>(null);

  const { data: requests, isLoading } = useQuery({
    queryKey: ['requests'],
    queryFn: () => requestsApi.list(200)
  });

  const clearMutation = useMutation({
    mutationFn: requestsApi.clearAll,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      setSelected(null);
    }
  });

  const methodColor = (method: string) =>
    method === 'GET' ? 'bg-blue-100 text-blue-700' :
    method === 'POST' ? 'bg-green-100 text-green-700' :
    method === 'PUT' ? 'bg-yellow-100 text-yellow-700' :
    method === 'DELETE' ? 'bg-red-100 text-red-700' :
    'bg-gray-100 text-gray-700';

  return (
    <div className="p-8">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">請求歷史</h1>
          <p className="text-gray-600 mt-2">已攔截並記錄的 API 請求</p>
        </div>
        <button
          onClick={() => clearMutation.mutate()}
          className="px-4 py-2 text-red-600 border border-red-600 rounded-lg hover:bg-red-50"
        >
          清除紀錄
        </button>
      </header>

      <div className="grid grid-cols-2 gap-6">
        {/* List */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="p-6 text-gray-600">載入中...</div>
          ) : (!requests || requests.length === 0) ? (
            <div className="p-12 text-center text-gray-500">
              尚無請求紀錄。透過代理或 Mock 發送請求後，將自動記錄於此。
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">方法</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">URL</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">狀態</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">耗時</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {requests.map((req) => (
                  <tr
                    key={req.id}
                    onClick={() => setSelected(req)}
                    className={`cursor-pointer hover:bg-gray-50 ${selected?.id === req.id ? 'bg-blue-50' : ''}`}
                  >
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${methodColor(req.method)}`}>
                        {req.method}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 max-w-xs truncate">{req.url}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {req.response?.statusCode ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {req.response?.duration != null ? `${req.response.duration}ms` : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Detail */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          {!selected ? (
            <div className="text-center text-gray-500 py-12">選擇左側的請求以查看詳情</div>
          ) : (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-800 break-all">{selected.url}</h3>
                <p className="text-sm text-gray-500">{new Date(selected.timestamp).toLocaleString('zh-TW')}</p>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-1">請求標頭</h4>
                <pre className="bg-gray-50 p-3 rounded text-xs overflow-auto max-h-40">
                  {JSON.stringify(selected.headers || {}, null, 2)}
                </pre>
              </div>

              {selected.body != null && (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-1">請求內容</h4>
                  <pre className="bg-gray-50 p-3 rounded text-xs overflow-auto max-h-40">
                    {typeof selected.body === 'string' ? selected.body : JSON.stringify(selected.body, null, 2)}
                  </pre>
                </div>
              )}

              {selected.response && (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 mb-1">
                    回應（{selected.response.statusCode}）
                  </h4>
                  <pre className="bg-gray-50 p-3 rounded text-xs overflow-auto max-h-60">
                    {typeof selected.response.body === 'string'
                      ? selected.response.body
                      : JSON.stringify(selected.response.body, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Requests;
