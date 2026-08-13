import { useQuery } from '@tanstack/react-query';
import { mockRulesApi, schemaApi, testApi, healthApi } from '../services/api';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { data: mockRules } = useQuery({
    queryKey: ['mock-rules'],
    queryFn: mockRulesApi.list
  });

  const { data: schemas } = useQuery({
    queryKey: ['schemas'],
    queryFn: schemaApi.list
  });

  const { data: testSuites } = useQuery({
    queryKey: ['test-suites'],
    queryFn: testApi.listSuites
  });

  const { data: reports } = useQuery({
    queryKey: ['test-reports'],
    queryFn: testApi.listReports
  });

  const { data: health, isError: healthError } = useQuery({
    queryKey: ['health'],
    queryFn: healthApi.check,
    refetchInterval: 10000,
    retry: 0
  });

  const backendOk = Boolean(health?.status === 'ok');

  const stats = [
    {
      label: 'Mock 規則',
      value: mockRules?.length || 0,
      icon: '🎭',
      link: '/mock',
      color: 'bg-blue-500'
    },
    {
      label: 'Schema 定義',
      value: schemas?.length || 0,
      icon: '📋',
      link: '/schema',
      color: 'bg-green-500'
    },
    {
      label: '測試套件',
      value: testSuites?.length || 0,
      icon: '📦',
      link: '/test',
      color: 'bg-purple-500'
    },
    {
      label: '測試報告',
      value: reports?.length || 0,
      icon: '📄',
      link: '/test',
      color: 'bg-orange-500'
    }
  ];

  const enabledRules = mockRules?.filter(r => r.enabled).length || 0;

  return (
    <div className="p-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">儀表板</h1>
        <p className="text-gray-600 mt-2">
          API 串接測試工具概覽
        </p>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            to={stat.link}
            className="bg-white rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{stat.label}</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">{stat.value}</p>
              </div>
              <div className={`${stat.color} w-12 h-12 rounded-lg flex items-center justify-center text-2xl`}>
                {stat.icon}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">快速操作</h2>
        <div className="grid grid-cols-3 gap-4">
          <Link
            to="/mock/new"
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center"
          >
            <span className="text-2xl">➕</span>
            <p className="mt-2 text-gray-700">新增 Mock 規則</p>
          </Link>
          <Link
            to="/mock/new?from=url"
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center"
          >
            <span className="text-2xl">🔗</span>
            <p className="mt-2 text-gray-700">從 URL 生成 Mock</p>
          </Link>
          <Link
            to="/mock/new?from=fetch"
            className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-center"
          >
            <span className="text-2xl">📝</span>
            <p className="mt-2 text-gray-700">從 Fetch 生成 Mock</p>
          </Link>
        </div>
      </div>

      {/* Status Info */}
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Mock 規則狀態</h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">啟用中</span>
              <span className="font-semibold text-green-600">{enabledRules}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">已停用</span>
              <span className="font-semibold text-gray-400">{mockRules ? mockRules.length - enabledRules : 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">系統狀態</h2>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${backendOk ? 'bg-green-500' : 'bg-red-500'}`}></span>
              <span className="text-gray-600">
                後端 API 服務{backendOk ? '正常' : healthError ? '無法連線' : '檢查中…'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${backendOk ? 'bg-green-500' : 'bg-red-500'}`}></span>
              <span className="text-gray-600">
                {backendOk ? '代理服務運行中' : '代理服務未就緒'}
              </span>
            </div>
            {health?.timestamp && (
              <p className="text-xs text-gray-400 mt-2">
                最後回應：{new Date(health.timestamp).toLocaleTimeString('zh-TW')}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
