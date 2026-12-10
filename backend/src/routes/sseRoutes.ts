import { Router } from 'express';
import type { SseBroker } from '../sse/sseBroker.js';

export function createSseRoutes(sseBroker: SseBroker): Router {
  const router = Router();

  router.get('/stream', (req, res) => {
    sseBroker.addClient(req, res);
  });

  return router;
}
