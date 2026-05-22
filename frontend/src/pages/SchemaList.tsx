import { useQuery } from '@tanstack/react-query';
import { schemaApi } from '../services/api';

const SchemaList = () => {
  const { data: schemas, isLoading } = useQuery({
    queryKey: ['schemas'],
    queryFn: schemaApi.list
  });

  return (
    <div className="p-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Schema 管理</h1>
        <p className="text-gray-600 mt-2">
          管理用於驗證請求和響應的 Schema 定義
        </p>
      </header>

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
                  key={schema.$id || schema.id}
                  className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {schema.name || schema.$id}
                      </h3>
                      <p className="text-sm text-gray-500 mt-1">
                        類型: {schema.type === 'xml' ? 'XML' : 'JSON'}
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
