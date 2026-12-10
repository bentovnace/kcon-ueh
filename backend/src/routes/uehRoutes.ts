import { Router } from 'express';
import type { KconService } from '../services/kconService.js';

export function createUehRoutes(service: KconService): Router {
  const router = Router();

  router.get('/provider', (_req, res) => {
    res.json(service.getUehProviderStatus());
  });

  router.post('/timetable/import-ics', async (req, res, next) => {
    try {
      const result = await service.importUehIcsTimetable(
        req.body === undefined ? {} : req.body,
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
