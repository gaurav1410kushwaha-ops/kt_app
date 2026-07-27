import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Overview from './pages/Overview.jsx';
import Visibility from './pages/Visibility.jsx';
import Optimization from './pages/Optimization.jsx';
import Routing from './pages/Routing.jsx';
import Governance from './pages/Governance.jsx';
import Chargeback from './pages/Chargeback.jsx';
import Ingest from './pages/Ingest.jsx';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/visibility" element={<Visibility />} />
        <Route path="/optimization" element={<Optimization />} />
        <Route path="/routing" element={<Routing />} />
        <Route path="/governance" element={<Governance />} />
        <Route path="/chargeback" element={<Chargeback />} />
        <Route path="/ingest" element={<Ingest />} />
        <Route path="*" element={<div className="text-slate-500">Not found.</div>} />
      </Routes>
    </Layout>
  );
}
