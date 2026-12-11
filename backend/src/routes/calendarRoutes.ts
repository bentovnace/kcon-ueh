import { Router } from 'express';
import type { KconService } from '../services/kconService.js';

export function createCalendarRoutes(service: KconService): Router {
  const router = Router();

  router.post('/sync', async (req, res, next) => {
    try {
      const result = await service.syncCalendar(req.body === undefined ? {} : req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/events/:id', (req, res) => {
    res.json(service.deleteCalendarEvent(req.params.id));
  });

  return router;
}
