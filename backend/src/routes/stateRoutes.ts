import { Router } from 'express';
import type { KconService } from '../services/kconService.js';

export function createStateRoutes(service: KconService, port: number): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'kcon-backend',
      port,
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/state', (_req, res) => {
    res.json(service.getState());
  });

  return router;
}
