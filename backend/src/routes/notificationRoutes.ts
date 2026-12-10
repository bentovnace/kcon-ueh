import { Router } from 'express';
import type { KconService } from '../services/kconService.js';

export function createNotificationRoutes(service: KconService): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({ notifications: service.listNotifications() });
  });

  router.post('/:id/action', (req, res) => {
    res.json(
      service.handleNotificationAction(
        req.params.id,
        req.body === undefined ? {} : req.body,
      ),
    );
  });

  return router;
}
