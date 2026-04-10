import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { PageHeader } from '../layout/PageHeader';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronRight,
  Save,
  X,
  Eye,
  EyeOff,
} from 'lucide-react';
import { clsx } from 'clsx';

const STATUS_COLORS: Record<string, string> = {
  active: 'badge-green',
  deprecated: 'badge-yellow',
  removed: 'badge-red',
};

export function FieldEditor() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [filterPage, setFilterPage] = useState('');
  const [filterPathway, setFilterPathway] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [editingField, setEditingField] = useState<any | null>(null);
  const [expandedType, setExpandedType] = useState<string | null>(null);

  const params: Record<string, string> = {};
  if (filterPage) params.page = filterPage;
  if (filterPathway) params.pathway = filterPathway;
  if (filterStatus) params.status = filterStatus;

  const { data: fieldsData } = useQuery({
    queryKey: ['fields', params],
    queryFn: () => api.fields.list(params),
  });

  const { data: fieldTypes } = useQuery({
    queryKey: ['fieldTypes'],
    queryFn: api.fields.types,
  });

  const { data: meta } = useQuery({
    queryKey: ['fieldMeta'],
    queryFn: api.fields.meta,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => api.fields.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fields'] });
      queryClient.invalidateQueries({ queryKey: ['fieldMeta'] });
      setEditingField(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.fields.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fields'] });
    },
  });

  const fields = (fieldsData?.fields || []).filter((f: any) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      f.id?.toLowerCase().includes(q) ||
      f.label?.toLowerCase().includes(q) ||
      f.fieldType?.toLowerCase().includes(q)
    );
  });

  const pages = [...new Set((fieldsData?.fields || []).map((f: any) => f.page))].sort();

  return (
    <div>
      <PageHeader
        title="Field Rules Editor"
        description={`${meta?.version || '...'} — ${fieldsData?.total ?? '...'} fields, ${Object.keys(fieldTypes || {}).length} types`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="card mb-4 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search fields..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="input pl-10"
                />
              </div>
              <select value={filterPage} onChange={(e) => setFilterPage(e.target.value)} className="select w-48">
                <option value="">All Pages</option>
                {pages.map((p: string) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <select value={filterPathway} onChange={(e) => setFilterPathway(e.target.value)} className="select w-36">
                <option value="">All Pathways</option>
                <option value="individual">Individual</option>
                <option value="entity">Entity</option>
                <option value="both">Both</option>
              </select>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="select w-32">
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="deprecated">Deprecated</option>
                <option value="removed">Removed</option>
              </select>
            </div>
          </div>

          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">ID</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Label</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Type</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Page</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {fields.map((field: any) => (
                  <tr key={field.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-bold text-brand-600">{field.id}</span>
                      {field.conditional && (
                        <span className="ml-1.5 text-xs text-amber-600" title="Conditional field">
                          (cond)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-800">{field.label}</td>
                    <td className="px-4 py-3">
                      <span className="badge-blue font-mono text-xs">{field.fieldType}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{field.page}</td>
                    <td className="px-4 py-3">
                      <span className={STATUS_COLORS[field.status] || 'badge-gray'}>{field.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                        onClick={() => setEditingField(field)}
                        title="Edit"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        className="ml-1 rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                        onClick={() => {
                          if (confirm(`Remove field "${field.id}"?`)) {
                            deleteMutation.mutate(field.id);
                          }
                        }}
                        title="Remove"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {fields.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-gray-400">
                      No fields found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div className="card p-5">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Field Types</h2>
            <div className="space-y-2">
              {Object.entries(fieldTypes || {}).map(([id, type]: [string, any]) => (
                <div key={id} className="rounded-lg border border-gray-100">
                  <button
                    className="flex w-full items-center justify-between px-3 py-2 hover:bg-gray-50"
                    onClick={() => setExpandedType(expandedType === id ? null : id)}
                  >
                    <span className="font-mono text-xs font-bold text-gray-700">{id}</span>
                    {expandedType === id ? (
                      <ChevronDown className="h-4 w-4 text-gray-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-gray-400" />
                    )}
                  </button>
                  {expandedType === id && (
                    <div className="border-t border-gray-100 px-3 py-2 text-xs text-gray-600">
                      <p className="mb-2">{type.description}</p>
                      {type.format && (
                        <p className="mb-2">
                          <span className="font-medium">Format:</span> {type.format}
                        </p>
                      )}
                      <CaseSection label="Valid" cases={type.validCases} color="emerald" />
                      <CaseSection label="Invalid" cases={type.invalidCases} color="red" />
                      <CaseSection label="Boundary" cases={type.boundaryCases} color="amber" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {meta?.changeLog && (
            <div className="card mt-6 p-5">
              <h2 className="mb-4 text-lg font-semibold text-gray-900">Changelog</h2>
              <div className="space-y-4 text-sm">
                {meta.changeLog.slice(0, 5).map((entry: any, i: number) => (
                  <div key={i}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-brand-600">
                        v{entry.version}
                      </span>
                      <span className="text-xs text-gray-400">{entry.date}</span>
                    </div>
                    <ul className="mt-1 list-inside list-disc text-xs text-gray-600">
                      {entry.changes.map((c: string, j: number) => (
                        <li key={j}>{c}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {editingField && (
        <EditFieldModal
          field={editingField}
          fieldTypes={fieldTypes || {}}
          onSave={(data) => updateMutation.mutate({ id: editingField.id, data })}
          onClose={() => setEditingField(null)}
          isSaving={updateMutation.isPending}
        />
      )}
    </div>
  );
}

function EditFieldModal({
  field,
  fieldTypes,
  onSave,
  onClose,
  isSaving,
}: {
  field: any;
  fieldTypes: Record<string, any>;
  onSave: (data: any) => void;
  onClose: () => void;
  isSaving: boolean;
}) {
  const [formData, setFormData] = useState({ ...field });

  const handleChange = (key: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="card w-full max-w-lg max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900">Edit Field: {field.id}</h2>
          <button onClick={onClose} className="rounded p-1 hover:bg-gray-100">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Label</label>
            <input
              className="input"
              value={formData.label || ''}
              onChange={(e) => handleChange('label', e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Field Type</label>
            <select
              className="select"
              value={formData.fieldType || ''}
              onChange={(e) => handleChange('fieldType', e.target.value)}
            >
              {Object.keys(fieldTypes).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Page</label>
              <input
                className="input"
                value={formData.page || ''}
                onChange={(e) => handleChange('page', e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Pathway</label>
              <select
                className="select"
                value={formData.pathway || ''}
                onChange={(e) => handleChange('pathway', e.target.value)}
              >
                <option value="individual">Individual</option>
                <option value="entity">Entity</option>
                <option value="both">Both</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Status</label>
            <select
              className="select"
              value={formData.status || 'active'}
              onChange={(e) => handleChange('status', e.target.value)}
            >
              <option value="active">Active</option>
              <option value="deprecated">Deprecated</option>
              <option value="removed">Removed</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.conditional || false}
              onChange={(e) => handleChange('conditional', e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-brand-600"
            />
            <label className="text-sm text-gray-700">Conditional Field</label>
          </div>
          {formData.conditional && (
            <div className="grid grid-cols-2 gap-4 rounded-lg bg-gray-50 p-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Conditional Parent
                </label>
                <input
                  className="input"
                  value={formData.conditionalParent || ''}
                  onChange={(e) => handleChange('conditionalParent', e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Conditional Value
                </label>
                <input
                  className="input"
                  value={formData.conditionalValue || ''}
                  onChange={(e) => handleChange('conditionalValue', e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4">
          <button className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn-primary"
            onClick={() => onSave(formData)}
            disabled={isSaving}
          >
            <Save className="h-4 w-4" />
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

const CASE_COLORS: Record<string, { badge: string; dot: string }> = {
  emerald: { badge: 'bg-emerald-100 text-emerald-800', dot: 'bg-emerald-400' },
  red: { badge: 'bg-red-100 text-red-800', dot: 'bg-red-400' },
  amber: { badge: 'bg-amber-100 text-amber-800', dot: 'bg-amber-400' },
};

function CaseSection({
  label,
  cases,
  color,
}: {
  label: string;
  cases?: Array<{ id: string; label: string; value?: string; expectError?: boolean; note?: string }>;
  color: 'emerald' | 'red' | 'amber';
}) {
  const [open, setOpen] = useState(false);
  const count = cases?.length || 0;
  if (count === 0) return null;

  const { badge, dot } = CASE_COLORS[color];

  return (
    <div className="mb-2">
      <button
        className="flex w-full items-center justify-between py-1 hover:text-gray-900"
        onClick={() => setOpen(!open)}
      >
        <span className="flex items-center gap-1.5 font-medium">
          <span className={clsx('inline-block h-2 w-2 rounded-full', dot)} />
          {label}
        </span>
        <span className={clsx('badge text-[10px]', badge)}>{count}</span>
      </button>
      {open && (
        <div className="ml-3.5 mt-1 space-y-1 border-l border-gray-200 pl-3">
          {cases!.map((c) => (
            <div key={c.id} className="flex flex-col gap-0.5 py-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-gray-400">{c.id}</span>
                <span className="text-gray-700">{c.label}</span>
                {c.expectError !== undefined && (
                  <span
                    className={clsx(
                      'badge text-[10px]',
                      c.expectError ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'
                    )}
                  >
                    {c.expectError ? 'expect error' : 'expect pass'}
                  </span>
                )}
              </div>
              {c.value !== undefined && (
                <code className="block rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] text-gray-600 break-all">
                  {c.value === '' ? '(empty string)' : c.value}
                </code>
              )}
              {c.note && (
                <span className="text-[10px] italic text-gray-400">{c.note}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
