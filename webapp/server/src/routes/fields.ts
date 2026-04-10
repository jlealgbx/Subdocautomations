import { Router, Request, Response } from 'express';
import { FieldRulesService } from '../services/FieldRulesService';

export function createFieldRoutes(service: FieldRulesService): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response) => {
    const data = service.getAll();
    if (!data) {
      res.status(404).json({ error: 'fieldRules.json not found' });
      return;
    }
    res.json(data);
  });

  router.get('/meta', (_req: Request, res: Response) => {
    const meta = service.getMeta();
    res.json(meta);
  });

  router.get('/stats', (_req: Request, res: Response) => {
    res.json(service.getStats());
  });

  router.get('/types', (_req: Request, res: Response) => {
    res.json(service.getFieldTypes());
  });

  router.get('/types/:id', (req: Request, res: Response) => {
    const type = service.getFieldTypeById(req.params.id);
    if (!type) {
      res.status(404).json({ error: 'Field type not found' });
      return;
    }
    res.json({ id: req.params.id, ...type });
  });

  router.put('/types/:id', (req: Request, res: Response) => {
    const success = service.updateFieldType(req.params.id, req.body);
    if (!success) {
      res.status(404).json({ error: 'Field type not found' });
      return;
    }
    res.json({ success: true });
  });

  router.get('/list', (_req: Request, res: Response) => {
    const fields = service.getFields();
    const { page, pathway, status } = _req.query;

    let filtered = fields;
    if (page) filtered = filtered.filter((f: any) => f.page === String(page));
    if (pathway) filtered = filtered.filter((f: any) => f.pathway === String(pathway));
    if (status) filtered = filtered.filter((f: any) => f.status === String(status));

    res.json({ fields: filtered, total: filtered.length });
  });

  router.get('/list/:id', (req: Request, res: Response) => {
    const field = service.getFieldById(req.params.id);
    if (!field) {
      res.status(404).json({ error: 'Field not found' });
      return;
    }
    res.json(field);
  });

  router.put('/list/:id', (req: Request, res: Response) => {
    const success = service.updateField(req.params.id, req.body);
    if (!success) {
      res.status(404).json({ error: 'Field not found' });
      return;
    }
    res.json({ success: true });
  });

  router.post('/list', (req: Request, res: Response) => {
    const success = service.addField(req.body);
    if (!success) {
      res.status(400).json({ error: 'Field already exists or invalid data' });
      return;
    }
    res.status(201).json({ success: true });
  });

  router.delete('/list/:id', (req: Request, res: Response) => {
    const success = service.removeField(req.params.id);
    if (!success) {
      res.status(404).json({ error: 'Field not found' });
      return;
    }
    res.json({ success: true });
  });

  router.get('/test-cases', (req: Request, res: Response) => {
    const types = service.getFieldTypes();
    const fields = service.getFields();
    const { fieldType, category, search } = req.query;

    interface FlatCase {
      id: string;
      label: string;
      value?: string;
      expectError?: boolean;
      note?: string;
      category: 'valid' | 'invalid' | 'boundary';
      fieldType: string;
      fieldTypeDescription: string;
      usedByFields: Array<{ id: string; label: string; page: string; pathway: string[] }>;
    }

    const cases: FlatCase[] = [];

    for (const [typeId, type] of Object.entries(types) as [string, any][]) {
      if (fieldType && typeId !== String(fieldType)) continue;

      const usedBy = fields
        .filter((f: any) => f.fieldType === typeId && f.status !== 'removed')
        .map((f: any) => ({ id: f.id, label: f.label, page: f.page, pathway: f.pathway }));

      const addCases = (arr: any[] | undefined, cat: 'valid' | 'invalid' | 'boundary') => {
        if (!arr) return;
        for (const c of arr) {
          cases.push({
            ...c,
            category: cat,
            fieldType: typeId,
            fieldTypeDescription: type.description || '',
            usedByFields: usedBy,
          });
        }
      };

      addCases(type.validCases, 'valid');
      addCases(type.invalidCases, 'invalid');
      addCases(type.boundaryCases, 'boundary');
    }

    let filtered = cases;
    if (category) filtered = filtered.filter((c) => c.category === String(category));
    if (search) {
      const q = String(search).toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.id.toLowerCase().includes(q) ||
          c.label.toLowerCase().includes(q) ||
          (c.value ?? '').toLowerCase().includes(q) ||
          c.fieldType.toLowerCase().includes(q)
      );
    }

    const byType: Record<string, number> = {};
    const byCategory: Record<string, number> = {};
    for (const c of cases) {
      byType[c.fieldType] = (byType[c.fieldType] || 0) + 1;
      byCategory[c.category] = (byCategory[c.category] || 0) + 1;
    }

    res.json({ cases: filtered, total: filtered.length, totalUnfiltered: cases.length, byType, byCategory });
  });

  return router;
}
