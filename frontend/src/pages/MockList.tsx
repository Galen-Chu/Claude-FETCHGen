import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mockRulesApi } from '../services/api';
import { Link } from 'react-router-dom';
import type { MockRule } from '../types/api';

const MockList = () => {
  const queryClient = useQueryClient();

  const { data: rules, isLoading } = useQuery({
    queryKey: ['mock-rules'],
    queryFn: mockRulesApi.list
  });

  const toggleMutation = useMutation({
    mutationFn: mockRulesApi.toggle,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mock-rules'] });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: mockRulesApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mock-rules'] });
    }
  });

  const clearAllMutation = useMutation({
    mutationFn: mockRulesApi.clearAll,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mock-rules'] });
    }
  });

  if (isLoading) {
    return <div className="p-8">載入中...</div>;
  }

  return (
    <div className="p-8">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Mock 規則</h1>
          <p className="text-gray-600 mt-2">
            共 {rules?.length || 0} 條規則
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => clearAllMutation.mutate()}
            className="px-4 py-2 text-red-600 border border-red-600 rounded-lg hover:bg-red-50"
          >
            清除全部
          </button>
          <Link
            to="/mock/new"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            新增規則
          </Link>
        </div>
      </header>

      {/* Generate Options */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">快速生成 Mock</h2>
        <div className="grid grid-cols-2 gap-4">
          <Link
            to="/mock/new?from=url"
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <span className="text-xl">🔗</span>
            <span className="ml-2">從 HTTP URL 生成</span>
          </Link>
          <Link
            to="/mock/new?from=fetch"
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <span className="text-xl">📝</span>
            <span className="ml-2">從 Fetch 指令生成</span>
          </Link>
        </div>
      </div>

      {/* Rules List */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                狀態
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                方法
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                URL
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                描述
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {rules?.map((rule: MockRule) => (
              <tr key={rule.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <button
                    onClick={() => toggleMutation.mutate(rule.id)}
                    className={`px-2 py-1 rounded text-xs ${
                      rule.enabled
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {rule.enabled ? '啟用' : '停用'}
                  </button>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded text-xs font-semibold ${
                    rule.method === 'GET' ? 'bg-blue-100 text-blue-700' :
                    rule.method === 'POST' ? 'bg-green-100 text-green-700' :
                    rule.method === 'PUT' ? 'bg-yellow-100 text-yellow-700' :
                    rule.method === 'DELETE' ? 'bg-red-100 text-red-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>
                    {rule.method}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-900 max-w-md truncate">
                  {rule.url}
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {rule.description}
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-2">
                    <Link
                      to={`/mock/${rule.id}`}
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      編輯
                    </Link>
                    <button
                      onClick={() => deleteMutation.mutate(rule.id)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      刪除
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {(!rules || rules.length === 0) && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                  尚無 Mock 規則，請新增一條規則或從 URL/Fetch 快速生成
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MockList;
