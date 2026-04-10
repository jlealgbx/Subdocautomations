import fs from 'fs';
import path from 'path';

export class FieldRulesService {
  private filePath: string;
  private cache: any = null;
  private lastModified = 0;

  constructor(projectRoot: string) {
    this.filePath = path.join(projectRoot, 'fieldRules.json');
  }

  private loadIfStale(): any {
    try {
      const stat = fs.statSync(this.filePath);
      if (this.cache && stat.mtimeMs <= this.lastModified) {
        return this.cache;
      }
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      this.cache = JSON.parse(raw);
      this.lastModified = stat.mtimeMs;
      return this.cache;
    } catch {
      return null;
    }
  }

  getAll(): any {
    return this.loadIfStale();
  }

  getMeta(): any {
    const data = this.loadIfStale();
    return data?._meta || null;
  }

  getFieldTypes(): Record<string, any> {
    const data = this.loadIfStale();
    return data?.fieldTypes || {};
  }

  getFields(): any[] {
    const data = this.loadIfStale();
    return data?.fields || [];
  }

  getFieldById(id: string): any | null {
    const fields = this.getFields();
    return fields.find((f: any) => f.id === id) || null;
  }

  getFieldTypeById(id: string): any | null {
    const types = this.getFieldTypes();
    return types[id] || null;
  }

  updateField(id: string, updates: any): boolean {
    const data = this.loadIfStale();
    if (!data?.fields) return false;

    const index = data.fields.findIndex((f: any) => f.id === id);
    if (index === -1) return false;

    data.fields[index] = { ...data.fields[index], ...updates };
    this.bumpVersion(data, `Updated field: ${id}`);
    this.save(data);
    return true;
  }

  addField(field: any): boolean {
    const data = this.loadIfStale();
    if (!data) return false;

    if (!data.fields) data.fields = [];
    const exists = data.fields.some((f: any) => f.id === field.id);
    if (exists) return false;

    data.fields.push(field);
    this.bumpVersion(data, `Added field: ${field.id}`);
    this.save(data);
    return true;
  }

  removeField(id: string): boolean {
    const data = this.loadIfStale();
    if (!data?.fields) return false;

    const field = data.fields.find((f: any) => f.id === id);
    if (!field) return false;

    field.status = 'removed';
    this.bumpVersion(data, `Removed field: ${id}`);
    this.save(data);
    return true;
  }

  updateFieldType(id: string, updates: any): boolean {
    const data = this.loadIfStale();
    if (!data?.fieldTypes) return false;

    if (!data.fieldTypes[id]) return false;
    data.fieldTypes[id] = { ...data.fieldTypes[id], ...updates };
    this.bumpVersion(data, `Updated field type: ${id}`);
    this.save(data);
    return true;
  }

  private bumpVersion(data: any, changeDescription: string): void {
    if (!data._meta) return;
    const parts = (data._meta.version || '1.0.0').split('.').map(Number);
    parts[2] = (parts[2] || 0) + 1;
    data._meta.version = parts.join('.');
    data._meta.lastUpdated = new Date().toISOString().split('T')[0];

    if (!data._meta.changeLog) data._meta.changeLog = [];
    const today = new Date().toISOString().split('T')[0];
    const latestEntry = data._meta.changeLog[0];

    if (latestEntry?.date === today) {
      latestEntry.changes.push(changeDescription);
    } else {
      data._meta.changeLog.unshift({
        version: data._meta.version,
        date: today,
        changes: [changeDescription],
      });
    }
  }

  private save(data: any): void {
    const json = JSON.stringify(data, null, 2);
    fs.writeFileSync(this.filePath, json, 'utf-8');
    this.cache = data;
    this.lastModified = Date.now();
  }

  getStats(): {
    totalFields: number;
    activeFields: number;
    removedFields: number;
    fieldTypeCount: number;
    byPage: Record<string, number>;
    byPathway: Record<string, number>;
  } {
    const fields = this.getFields();
    const types = this.getFieldTypes();
    const byPage: Record<string, number> = {};
    const byPathway: Record<string, number> = {};
    let active = 0;
    let removed = 0;

    for (const f of fields) {
      if (f.status === 'removed') {
        removed++;
      } else {
        active++;
      }
      const page = f.page || 'unknown';
      byPage[page] = (byPage[page] || 0) + 1;
      const pw = f.pathway || 'unknown';
      byPathway[pw] = (byPathway[pw] || 0) + 1;
    }

    return {
      totalFields: fields.length,
      activeFields: active,
      removedFields: removed,
      fieldTypeCount: Object.keys(types).length,
      byPage,
      byPathway,
    };
  }
}
