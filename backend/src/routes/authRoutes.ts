import { Router } from 'express';
import type { KconService } from '../services/kconService.js';

export function createAuthRoutes(service: KconService): Router {
  const router = Router();

  router.post('/ueh', async (req, res, next) => {
    try {
      const result = await service.loginUeh(req.body === undefined ? {} : req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/btc', (req, res) => {
    res.json(service.loginBtc(req.body === undefined ? {} : req.body));
  });

  router.post('/logout', (_req, res) => {
    res.json(service.logout());
  });

  router.get('/me', (_req, res) => {
    res.json({ auth: service.getAuth() });
  });

  return router;
}
