import { Routes, Route } from 'react-router-dom';
import { Shell } from './components/layout/Shell';
import { Dashboard } from './components/dashboard/Dashboard';
import { TestCatalog } from './components/catalog/TestCatalog';
import { FieldEditor } from './components/field-editor/FieldEditor';
import { TestRunner } from './components/runner/TestRunner';
import { CoverageMap } from './components/coverage/CoverageMap';
import { RunDetails } from './components/runs/RunDetails';
import { RunLatest } from './components/runs/RunLatest';
import { AgentPanel } from './components/agent/AgentPanel';

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/catalog" element={<TestCatalog />} />
        <Route path="/fields" element={<FieldEditor />} />
        <Route path="/runner" element={<TestRunner />} />
        <Route path="/runs/latest" element={<RunLatest />} />
        <Route path="/runs/:id" element={<RunDetails />} />
        <Route path="/coverage" element={<CoverageMap />} />
        <Route path="/agents" element={<AgentPanel />} />
      </Routes>
    </Shell>
  );
}
