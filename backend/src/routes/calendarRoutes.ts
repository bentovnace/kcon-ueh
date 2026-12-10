import { Router } from 'express';
import type { KconService } from '../services/kconService.js';

export function createCalendarRoutes(service: KconService): Router {
  const router = Router();

  router.post('/sync', (req, res) => {
    res.json(service.syncCalendar(req.body === undefined ? {} : req.body));
  });

  router.delete('/events/:id', (req, res) => {
    res.json(service.deleteCalendarEvent(req.params.id));
  });

  return router;
}
