import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { testApi } from '../services/api';

const TestRunner = () => {
  const queryClient = useQueryClient();

  const { data: suites, isLoading } = useQuery({
    queryKey: ['test-suites'],
    queryFn: testApi.listSuites
  });

  const { data: reports } = useQuery({
    queryKey: ['test-reports'],
    queryFn: testApi.listReports
  });

  const runMutation = useMutation({
    mutationFn: testApi.runSuite,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['test-reports'] });
    }
  });

  return (
    <div className="p-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">測試執行</h1>
        <p className="text-gray-600 mt-2">
          執行測試套件並查看測試報告
        </p>
      </header>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <p className="text-sm text-gray-500">測試套件</p>
          <p className="text-3xl font-bold text-gray-800 mt-2">
            {suites?.length || 0}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-6">
          <p className="text-sm text-gray-500">測試報告</p>
          <p className="text-3xl font-bold text-gray-800 mt-2">
            {reports?.length || 0}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-6">
          <p className="text-sm text-gray-500">最近執行</p>
          <p className="text-lg font-semibold text-gray-800 mt-2">
            {reports && reports.length > 0
              ? new Date(reports[0].executedAt).toLocaleString('zh-TW')
              : '無'}
          </p>
        </div>
      </div>

      {/* Test Suites */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">測試套件</h2>

        {isLoading ? (
          <div className="text-gray-600">載入中...</div>
        ) : !suites || suites.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            尚無測試套件
          </div>
        ) : (
          <div className="space-y-3">
            {suites.map((suite) => (
              <div
                key={suite.id}
                className="p-4 border border-gray-200 rounded-lg flex justify-between items-center"
              >
                <div>
                  <h3 className="font-medium text-gray-900">{suite.name}</h3>
                  <p className="text-sm text-gray-500">{suite.tests.length} 個測試</p>
                </div>
                <button
                  onClick={() => runMutation.mutate(suite.id)}
                  disabled={runMutation.isPending}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
                >
                  {runMutation.isPending && runMutation.variables === suite.id ? '執行中...' : '執行'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Reports */}
      {reports && reports.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold mb-4">最近報告</h2>
          <div className="space-y-3">
            {reports.slice(0, 5).map((report) => (
              <div
                key={report.id}
                className="p-4 border border-gray-200 rounded-lg"
              >
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-medium text-gray-900">{report.suiteName}</h3>
                  <span className={`px-2 py-1 rounded text-xs ${
                    report.summary.failed === 0
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {report.summary.passed}/{report.summary.total} 通過
                  </span>
                </div>
                <p className="text-sm text-gray-500">
                  {new Date(report.executedAt).toLocaleString('zh-TW')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default TestRunner;
