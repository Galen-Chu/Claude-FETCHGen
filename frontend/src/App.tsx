import { Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import MockList from './pages/MockList';
import MockEditor from './pages/MockEditor';
import SchemaList from './pages/SchemaList';
import TestRunner from './pages/TestRunner';
import Requests from './pages/Requests';
import Layout from './components/Layout';

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/mock" element={<MockList />} />
        <Route path="/mock/new" element={<MockEditor />} />
        <Route path="/mock/:id" element={<MockEditor />} />
        <Route path="/schema" element={<SchemaList />} />
        <Route path="/test" element={<TestRunner />} />
        <Route path="/requests" element={<Requests />} />
      </Routes>
    </Layout>
  );
}

export default App;
