const BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  tests: {
    list: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<{ tests: any[]; total: number }>(`/tests${qs}`);
    },
    stats: () => request<any>('/tests/stats'),
    tags: () => request<string[]>('/tests/tags'),
    files: () => request<string[]>('/tests/files'),
    blocks: () => request<any[]>('/tests/blocks'),
    duplicates: () => request<Record<string, any[]>>('/tests/duplicates'),
    get: (id: string) => request<any>(`/tests/${encodeURIComponent(id)}`),
  },

  fields: {
    all: () => request<any>('/fields'),
    meta: () => request<any>('/fields/meta'),
    stats: () => request<any>('/fields/stats'),
    types: () => request<Record<string, any>>('/fields/types'),
    typeById: (id: string) => request<any>(`/fields/types/${id}`),
    updateType: (id: string, data: any) =>
      request<any>(`/fields/types/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    list: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<{ fields: any[]; total: number }>(`/fields/list${qs}`);
    },
    get: (id: string) => request<any>(`/fields/list/${id}`),
    update: (id: string, data: any) =>
      request<any>(`/fields/list/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    create: (data: any) =>
      request<any>('/fields/list', { method: 'POST', body: JSON.stringify(data) }),
    remove: (id: string) =>
      request<any>(`/fields/list/${id}`, { method: 'DELETE' }),
    testCases: (params?: Record<string, string>) => {
      const qs = params ? '?' + new URLSearchParams(params).toString() : '';
      return request<{
        cases: any[];
        total: number;
        totalUnfiltered: number;
        byType: Record<string, number>;
        byCategory: Record<string, number>;
      }>(`/fields/test-cases${qs}`);
    },
  },

  runs: {
    list: (limit = 50, offset = 0) =>
      request<{ runs: any[]; total: number }>(`/runs?limit=${limit}&offset=${offset}`),
    stats: () => request<any>('/runs/stats'),
    active: () => request<{ running: boolean; runId: number | null }>('/runs/active'),
    get: (id: number) => request<any>(`/runs/${id}`),
    getDetailed: (id: number) => request<any>(`/runs/${id}?detail=full`),
    start: (config: any) =>
      request<{ runId: number }>('/runs', { method: 'POST', body: JSON.stringify(config) }),
    cancel: (id: number) =>
      request<any>(`/runs/${id}`, { method: 'DELETE' }),
  },

  coverage: {
    get: () => request<any[]>('/coverage'),
  },

  agents: {
    config: () => request<{ configured: boolean; stats: any }>('/agents/config'),
    list: () => request<{ agents: any[] }>('/agents'),
    launch: (data: {
      type: string;
      runId?: number;
      testResultId?: number;
      fieldIds?: string[];
      pageObjectPath?: string;
      customPrompt?: string;
    }) => request<any>('/agents', { method: 'POST', body: JSON.stringify(data) }),
    get: (cursorId: string) => request<any>(`/agents/${encodeURIComponent(cursorId)}`),
    followUp: (cursorId: string, message: string) =>
      request<any>(`/agents/${encodeURIComponent(cursorId)}/followup`, {
        method: 'POST',
        body: JSON.stringify({ message }),
      }),
  },

  health: () => request<any>('/health'),
};
