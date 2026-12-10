import { Router } from 'express';
import type { KconService } from '../services/kconService.js';

export function createDrlRoutes(service: KconService): Router {
  const router = Router();

  router.patch('/:groupId', (req, res) => {
    res.json(
      service.updateDrlGroup(req.params.groupId, req.body === undefined ? {} : req.body),
    );
  });

  return router;
}
